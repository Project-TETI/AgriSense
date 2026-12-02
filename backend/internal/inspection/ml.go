package inspection

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"mime/multipart"
	"net/http"
	"net/textproto"
	"net/url"
	"regexp"
	"strings"
	"time"
)

var codePattern = regexp.MustCompile(`^[a-z0-9]+(_[a-z0-9]+)*$`)

type DetectionItem struct {
	ClassName  string  `json:"class_name"`
	Confidence float64 `json:"confidence"`
	BBox       [4]int  `json:"bbox"`
}

type DiseaseSummaryItem struct {
	ClassName     string  `json:"class_name"`
	MaxConfidence float64 `json:"max_confidence"`
	Count         int     `json:"count"`
}

type Prediction struct {
	Plant           string               `json:"plant"`
	Status          string               `json:"status"`
	Detections      []DetectionItem      `json:"detections"`
	DiseasesSummary []DiseaseSummaryItem `json:"diseases_summary"`
	Metadata        map[string]any       `json:"metadata,omitempty"`
}

type LeafDetection struct {
	Detected   bool     `json:"detected"`
	BBox       []int    `json:"bbox,omitempty"`
	Confidence *float64 `json:"confidence,omitempty"`
}

type MLError struct {
	Status int
	Code   string
}

func (e *MLError) Error() string { return e.Code }

type MLClient struct {
	baseURL string
	client  *http.Client
}

func NewMLClient(base string) (*MLClient, error) {
	u, err := url.Parse(base)
	if err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Hostname() == "" || u.User != nil || u.RawQuery != "" || u.Fragment != "" || (u.Path != "" && u.Path != "/") {
		return nil, errors.New("invalid ML service URL")
	}
	return &MLClient{
		baseURL: strings.TrimRight(base, "/"),
		client:  &http.Client{Timeout: 15 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }},
	}, nil
}

func (m *MLClient) postMultipart(ctx context.Context, path string, fields map[string]string, contentType string, image []byte) ([]byte, error) {
	var body bytes.Buffer
	w := multipart.NewWriter(&body)
	header := make(textproto.MIMEHeader)
	header.Set("Content-Disposition", `form-data; name="file"; filename="leaf"`)
	header.Set("Content-Type", contentType)
	part, err := w.CreatePart(header)
	if err != nil {
		return nil, err
	}
	if _, err := part.Write(image); err != nil {
		return nil, err
	}
	for k, v := range fields {
		if err := w.WriteField(k, v); err != nil {
			return nil, err
		}
	}
	if err := w.Close(); err != nil {
		return nil, err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, m.baseURL+path, &body)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", w.FormDataContentType())
	resp, err := m.client.Do(req)
	if err != nil {
		if errors.Is(err, context.DeadlineExceeded) {
			return nil, &MLError{http.StatusGatewayTimeout, "ML_TIMEOUT"}
		}
		return nil, &MLError{http.StatusServiceUnavailable, "ML_UNAVAILABLE"}
	}
	defer resp.Body.Close()
	data, err := io.ReadAll(io.LimitReader(resp.Body, 131073))
	if err != nil || len(data) > 131072 {
		return nil, &MLError{http.StatusBadGateway, "ML_INVALID_RESPONSE"}
	}
	if resp.StatusCode != http.StatusOK {
		var failure struct {
			Detail struct {
				Code string `json:"error_code"`
			} `json:"detail"`
		}
		if resp.StatusCode == http.StatusUnprocessableEntity && json.Unmarshal(data, &failure) == nil {
			switch failure.Detail.Code {
			case "BLURRY_IMAGE", "NOT_LEAF":
				return nil, &MLError{http.StatusUnprocessableEntity, failure.Detail.Code}
			}
		}
		if resp.StatusCode == http.StatusRequestEntityTooLarge {
			return nil, &MLError{http.StatusRequestEntityTooLarge, "FILE_TOO_LARGE"}
		}
		if resp.StatusCode == http.StatusBadRequest {
			return nil, &MLError{http.StatusBadRequest, "ML_INPUT_REJECTED"}
		}
		return nil, &MLError{http.StatusServiceUnavailable, "ML_UNAVAILABLE"}
	}
	return data, nil
}

func (m *MLClient) Predict(ctx context.Context, plant, contentType string, image []byte) (Prediction, error) {
	data, err := m.postMultipart(ctx, "/api/v1/ml/predict", map[string]string{"plant": plant}, contentType, image)
	if err != nil {
		return Prediction{}, err
	}
	var prediction Prediction
	if err := json.Unmarshal(data, &prediction); err != nil || prediction.Plant != plant ||
		(prediction.Status != "SUCCESS" && prediction.Status != "UNCERTAIN") {
		return Prediction{}, &MLError{http.StatusBadGateway, "ML_INVALID_RESPONSE"}
	}
	if prediction.Status == "UNCERTAIN" && len(prediction.Detections) > 0 {
		return Prediction{}, &MLError{http.StatusBadGateway, "ML_INVALID_RESPONSE"}
	}
	for _, det := range prediction.Detections {
		if len(det.ClassName) > 150 || !codePattern.MatchString(det.ClassName) || det.Confidence < 0 || det.Confidence > 1 {
			return Prediction{}, &MLError{http.StatusBadGateway, "ML_INVALID_RESPONSE"}
		}
	}
	for _, sum := range prediction.DiseasesSummary {
		if len(sum.ClassName) > 150 || !codePattern.MatchString(sum.ClassName) || sum.ClassName == "healthy" || sum.Count < 1 || sum.MaxConfidence < 0 || sum.MaxConfidence > 1 {
			return Prediction{}, &MLError{http.StatusBadGateway, "ML_INVALID_RESPONSE"}
		}
	}
	return prediction, nil
}

func (m *MLClient) DetectLeaf(ctx context.Context, contentType string, image []byte) (LeafDetection, error) {
	data, err := m.postMultipart(ctx, "/api/v1/ml/detect-leaf", nil, contentType, image)
	if err != nil {
		return LeafDetection{}, err
	}
	var det LeafDetection
	if err := json.Unmarshal(data, &det); err != nil {
		return LeafDetection{}, &MLError{http.StatusBadGateway, "ML_INVALID_RESPONSE"}
	}
	return det, nil
}
