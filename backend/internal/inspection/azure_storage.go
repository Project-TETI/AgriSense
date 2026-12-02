package inspection

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
)

// AzureStorage stores inspection images in a private Azure Blob container using a SAS URL.
type AzureStorage struct {
	container *url.URL
	client    *http.Client
}

func NewAzureStorage(containerURL string) (*AzureStorage, error) {
	u, err := url.Parse(containerURL)
	if err != nil || u.Scheme != "https" || u.Hostname() == "" || u.User != nil || u.Fragment != "" || u.Query().Get("sig") == "" {
		return nil, errors.New("invalid Azure container SAS URL")
	}
	return &AzureStorage{
		container: u,
		client:    &http.Client{Timeout: 15 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }},
	}, nil
}

func (a *AzureStorage) blobURL(key string) string {
	u := *a.container
	u.Path = strings.TrimRight(u.Path, "/") + "/" + key
	return u.String()
}

func (a *AzureStorage) Put(ctx context.Context, key, contentType string, data []byte) error {
	req, err := http.NewRequestWithContext(ctx, http.MethodPut, a.blobURL(key), bytes.NewReader(data))
	if err != nil {
		return errors.New("cannot create storage request")
	}
	req.Header.Set("x-ms-blob-type", "BlockBlob")
	req.Header.Set("x-ms-version", "2023-11-03")
	req.Header.Set("If-None-Match", "*")
	req.Header.Set("Content-Type", contentType)
	return a.do(req)
}

func (a *AzureStorage) Delete(ctx context.Context, key string) error {
	req, err := http.NewRequestWithContext(ctx, http.MethodDelete, a.blobURL(key), nil)
	if err != nil {
		return errors.New("cannot create storage request")
	}
	req.Header.Set("x-ms-version", "2023-11-03")
	return a.do(req)
}

func (a *AzureStorage) Get(ctx context.Context, key string) ([]byte, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, a.blobURL(key), nil)
	if err != nil {
		return nil, errors.New("cannot create storage request")
	}
	req.Header.Set("x-ms-version", "2023-11-03")
	resp, err := a.client.Do(req)
	if err != nil {
		return nil, errors.New("storage request failed")
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("storage returned status %d", resp.StatusCode)
	}
	data, err := io.ReadAll(io.LimitReader(resp.Body, MaxImageSize+1))
	if err != nil || len(data) > MaxImageSize {
		return nil, errors.New("storage response invalid")
	}
	return data, nil
}

func (a *AzureStorage) do(req *http.Request) error {
	resp, err := a.client.Do(req)
	if err != nil {
		return errors.New("storage request failed")
	}
	defer resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return fmt.Errorf("storage returned status %d", resp.StatusCode)
	}
	return nil
}
