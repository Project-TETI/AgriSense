package inspection

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"strings"
	"sync"
	"time"
)

const gceMetadataTokenURL = "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token"

// GCSStorage stores inspection images in a private Google Cloud Storage bucket
// using the GCS JSON API and GCE VM metadata credentials (zero external SDKs).
type GCSStorage struct {
	bucket      string
	apiBase     string
	uploadBase  string
	metadataURL string
	staticToken string
	client      *http.Client

	mu          sync.Mutex
	cachedToken string
	tokenExpiry time.Time
}

func NewGCSStorage(bucket string) (*GCSStorage, error) {
	bucket = strings.TrimSpace(bucket)
	if bucket == "" || strings.ContainsAny(bucket, "/?#\\") {
		return nil, errors.New("valid GCS_BUCKET_NAME is required")
	}
	return &GCSStorage{
		bucket:      bucket,
		apiBase:     "https://storage.googleapis.com/storage/v1",
		uploadBase:  "https://storage.googleapis.com/upload/storage/v1",
		metadataURL: gceMetadataTokenURL,
		staticToken: strings.TrimSpace(os.Getenv("GCS_ACCESS_TOKEN")),
		client:      &http.Client{Timeout: 15 * time.Second},
	}, nil
}

func (g *GCSStorage) token(ctx context.Context) (string, error) {
	if g.staticToken != "" {
		return g.staticToken, nil
	}
	g.mu.Lock()
	defer g.mu.Unlock()
	if g.cachedToken != "" && time.Now().Before(g.tokenExpiry) {
		return g.cachedToken, nil
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, g.metadataURL, nil)
	if err != nil {
		return "", errors.New("cannot create metadata token request")
	}
	req.Header.Set("Metadata-Flavor", "Google")

	resp, err := g.client.Do(req)
	if err != nil {
		return "", errors.New("failed to fetch GCE metadata token")
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("metadata server returned status %d", resp.StatusCode)
	}

	var payload struct {
		AccessToken string `json:"access_token"`
		ExpiresIn   int    `json:"expires_in"`
	}
	if err := json.NewDecoder(io.LimitReader(resp.Body, 16<<10)).Decode(&payload); err != nil || payload.AccessToken == "" {
		return "", errors.New("invalid metadata token response")
	}
	ttl := time.Duration(payload.ExpiresIn-60) * time.Second
	if ttl < time.Minute {
		ttl = time.Minute
	}
	g.cachedToken = payload.AccessToken
	g.tokenExpiry = time.Now().Add(ttl)
	return g.cachedToken, nil
}

func (g *GCSStorage) Put(ctx context.Context, key, contentType string, data []byte) error {
	tok, err := g.token(ctx)
	if err != nil {
		return err
	}
	endpoint := fmt.Sprintf("%s/b/%s/o?uploadType=media&name=%s&ifGenerationMatch=0",
		g.uploadBase, url.PathEscape(g.bucket), url.QueryEscape(key))
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(data))
	if err != nil {
		return errors.New("cannot create GCS upload request")
	}
	req.Header.Set("Authorization", "Bearer "+tok)
	req.Header.Set("Content-Type", contentType)

	resp, err := g.client.Do(req)
	if err != nil {
		return errors.New("GCS upload request failed")
	}
	defer resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return fmt.Errorf("GCS returned status %d", resp.StatusCode)
	}
	return nil
}

func (g *GCSStorage) Get(ctx context.Context, key string) ([]byte, error) {
	tok, err := g.token(ctx)
	if err != nil {
		return nil, err
	}
	endpoint := fmt.Sprintf("%s/b/%s/o/%s?alt=media",
		g.apiBase, url.PathEscape(g.bucket), url.PathEscape(key))
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return nil, errors.New("cannot create GCS download request")
	}
	req.Header.Set("Authorization", "Bearer "+tok)

	resp, err := g.client.Do(req)
	if err != nil {
		return nil, errors.New("GCS download request failed")
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("GCS returned status %d", resp.StatusCode)
	}
	data, err := io.ReadAll(io.LimitReader(resp.Body, MaxImageSize+1))
	if err != nil || len(data) > MaxImageSize {
		return nil, errors.New("GCS response invalid")
	}
	return data, nil
}

func (g *GCSStorage) Delete(ctx context.Context, key string) error {
	tok, err := g.token(ctx)
	if err != nil {
		return err
	}
	endpoint := fmt.Sprintf("%s/b/%s/o/%s",
		g.apiBase, url.PathEscape(g.bucket), url.PathEscape(key))
	req, err := http.NewRequestWithContext(ctx, http.MethodDelete, endpoint, nil)
	if err != nil {
		return errors.New("cannot create GCS delete request")
	}
	req.Header.Set("Authorization", "Bearer "+tok)

	resp, err := g.client.Do(req)
	if err != nil {
		return errors.New("GCS delete request failed")
	}
	defer resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return fmt.Errorf("GCS returned status %d", resp.StatusCode)
	}
	return nil
}
