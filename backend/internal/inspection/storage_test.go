package inspection

import (
	"context"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func TestAzurePrivateStorage(t *testing.T) {
	var saved string
	server := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/container/image.png" || r.URL.Query().Get("sig") != "secret" {
			t.Errorf("incorrect storage request")
		}
		switch r.Method {
		case http.MethodPut:
			if r.Header.Get("If-None-Match") != "*" || r.Header.Get("x-ms-blob-type") != "BlockBlob" {
				t.Error("missing protected upload headers")
			}
			data, err := io.ReadAll(r.Body)
			if err != nil {
				t.Error(err)
			}
			saved = string(data)
			w.WriteHeader(http.StatusCreated)
		case http.MethodGet:
			_, _ = io.WriteString(w, saved)
		case http.MethodDelete:
			saved = ""
			w.WriteHeader(http.StatusAccepted)
		default:
			w.WriteHeader(http.StatusMethodNotAllowed)
		}
	}))
	t.Cleanup(server.Close)
	storage, err := NewAzureStorage(server.URL + "/container?sig=secret")
	if err != nil {
		t.Fatal(err)
	}
	storage.client = server.Client()
	if err := storage.Put(context.Background(), "image.png", "image/png", []byte("image")); err != nil {
		t.Fatal(err)
	}
	data, err := storage.Get(context.Background(), "image.png")
	if err != nil || string(data) != "image" {
		t.Fatalf("get: %q %v", data, err)
	}
	if err := storage.Delete(context.Background(), "image.png"); err != nil || saved != "" {
		t.Fatalf("delete: %v", err)
	}
	if _, err := NewStorage("", "http://localhost/container?sig=secret"); err == nil {
		t.Fatal("insecure storage URL accepted")
	}
}

func TestNewStorageFromEnv(t *testing.T) {
	t.Setenv("GIN_MODE", "release")
	t.Setenv("STORAGE_PROVIDER", "")
	t.Setenv("AZURE_BLOB_CONTAINER_SAS_URL", "")
	if _, err := NewStorageFromEnv(); err == nil {
		t.Fatal("expected error in release mode without storage config")
	}

	t.Setenv("STORAGE_PROVIDER", "local")
	t.Setenv("INSPECTION_STORAGE_DIR", t.TempDir()+"/photos")
	if _, err := NewStorageFromEnv(); err != nil {
		t.Fatalf("expected local storage override to succeed: %v", err)
	}

	t.Setenv("STORAGE_PROVIDER", "gcs")
	t.Setenv("GCS_BUCKET_NAME", "agrisense-photos")
	if _, err := NewStorageFromEnv(); err != nil {
		t.Fatalf("expected gcs storage to succeed: %v", err)
	}

	t.Setenv("STORAGE_PROVIDER", "s3")
	if _, err := NewStorageFromEnv(); err == nil {
		t.Fatal("expected error for unsupported provider")
	}
}

func TestGCSStorage(t *testing.T) {
	var saved string
	server := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/token" {
			if r.Header.Get("Metadata-Flavor") != "Google" {
				t.Error("missing Metadata-Flavor header")
			}
			_, _ = io.WriteString(w, `{"access_token":"gce-tok","expires_in":3600}`)
			return
		}
		if r.Header.Get("Authorization") != "Bearer gce-tok" {
			t.Errorf("missing bearer token: %s", r.Header.Get("Authorization"))
		}
		switch r.Method {
		case http.MethodPost:
			data, _ := io.ReadAll(r.Body)
			saved = string(data)
			w.WriteHeader(http.StatusOK)
		case http.MethodGet:
			_, _ = io.WriteString(w, saved)
		case http.MethodDelete:
			saved = ""
			w.WriteHeader(http.StatusNoContent)
		default:
			w.WriteHeader(http.StatusMethodNotAllowed)
		}
	}))
	t.Cleanup(server.Close)

	gcs, err := NewGCSStorage("agrisense-photos")
	if err != nil {
		t.Fatal(err)
	}
	gcs.apiBase = server.URL
	gcs.uploadBase = server.URL
	gcs.metadataURL = server.URL + "/token"
	gcs.client = server.Client()

	if err := gcs.Put(context.Background(), "leaf.png", "image/png", []byte("leaf")); err != nil {
		t.Fatal(err)
	}
	data, err := gcs.Get(context.Background(), "leaf.png")
	if err != nil || string(data) != "leaf" {
		t.Fatalf("get: %q %v", data, err)
	}
	if err := gcs.Delete(context.Background(), "leaf.png"); err != nil || saved != "" {
		t.Fatalf("delete: %v", err)
	}
}

func TestMLUnavailableAndTimeout(t *testing.T) {
	client, err := NewMLClient("http://127.0.0.1:1")
	if err != nil {
		t.Fatal(err)
	}
	_, err = client.Predict(context.Background(), "tomato", "image/png", []byte("image"))
	var mlErr *MLError
	if !errors.As(err, &mlErr) || mlErr.Code != "ML_UNAVAILABLE" {
		t.Fatalf("unavailable: %v", err)
	}
	ctx, cancel := context.WithDeadline(context.Background(), time.Now().Add(-time.Second))
	cancel()
	_, err = client.Predict(ctx, "tomato", "image/png", []byte("image"))
	if !errors.As(err, &mlErr) || mlErr.Code != "ML_TIMEOUT" || strings.Contains(err.Error(), "127.0.0.1") {
		t.Fatalf("context error: %v", err)
	}
}
