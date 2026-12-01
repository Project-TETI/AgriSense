package inspection

import (
	"context"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"runtime"
	"strings"
)

const MaxImageSize = 5 << 20

// ObjectStorage abstracts inspection photo persistence across local disk and cloud object stores.
type ObjectStorage interface {
	Put(ctx context.Context, key, contentType string, data []byte) error
	Get(ctx context.Context, key string) ([]byte, error)
	Delete(ctx context.Context, key string) error
}

// Storage stores inspection images on the local filesystem.
type Storage struct {
	dir string
}

// NewStorageFromEnv selects the storage backend from STORAGE_PROVIDER ("local", "azure", or "gcs").
// When unset: dev defaults to local, while release auto-detects Azure Blob, then GCS.
func NewStorageFromEnv() (ObjectStorage, error) {
	provider := strings.ToLower(strings.TrimSpace(os.Getenv("STORAGE_PROVIDER")))
	dir := os.Getenv("INSPECTION_STORAGE_DIR")
	if dir == "" {
		dir = "data/inspections"
	}
	containerURL := os.Getenv("AZURE_BLOB_CONTAINER_SAS_URL")

	switch provider {
	case "local":
		return NewStorage(dir, "")
	case "azure":
		if containerURL == "" {
			return nil, errors.New("AZURE_BLOB_CONTAINER_SAS_URL is required when STORAGE_PROVIDER=azure")
		}
		return NewAzureStorage(containerURL)
	case "gcs":
		return NewGCSStorage(os.Getenv("GCS_BUCKET_NAME"))
	case "":
		if containerURL != "" {
			return NewAzureStorage(containerURL)
		}
		if gcsBucket := strings.TrimSpace(os.Getenv("GCS_BUCKET_NAME")); gcsBucket != "" {
			return NewGCSStorage(gcsBucket)
		}
		if os.Getenv("GIN_MODE") == "release" {
			return nil, errors.New("cloud storage is required in release mode (set AZURE_BLOB_CONTAINER_SAS_URL, GCS_BUCKET_NAME, or STORAGE_PROVIDER=local)")
		}
		return NewStorage(dir, "")
	default:
		return nil, fmt.Errorf("unsupported STORAGE_PROVIDER: %s", provider)
	}
}

func NewStorage(dir, _ string) (*Storage, error) {
	if dir == "" {
		return nil, errors.New("inspection storage directory is required")
	}
	if err := os.MkdirAll(dir, 0700); err != nil {
		return nil, err
	}
	info, err := os.Stat(dir)
	if err != nil || !info.IsDir() {
		return nil, errors.New("inspection storage path must be a directory")
	}
	// Windows tidak punya izin Unix (selalu 0777), jadi cek ini hanya berlaku di Linux/Mac.
	if runtime.GOOS != "windows" && info.Mode().Perm()&0077 != 0 {
		return nil, errors.New("inspection storage directory must be private")
	}
	return &Storage{dir: dir}, nil
}

func (s *Storage) Put(_ context.Context, key, _ string, data []byte) error {
	f, err := os.OpenFile(filepath.Join(s.dir, key), os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0600)
	if err != nil {
		return err
	}
	_, writeErr := f.Write(data)
	closeErr := f.Close()
	if writeErr != nil || closeErr != nil {
		_ = os.Remove(filepath.Join(s.dir, key))
		return errors.Join(writeErr, closeErr)
	}
	return nil
}

func (s *Storage) Delete(_ context.Context, key string) error {
	return os.Remove(filepath.Join(s.dir, key))
}

func (s *Storage) Get(_ context.Context, key string) ([]byte, error) {
	file, err := os.Open(filepath.Join(s.dir, key))
	if err != nil {
		return nil, err
	}
	defer file.Close()
	data, err := io.ReadAll(io.LimitReader(file, MaxImageSize+1))
	if err != nil || len(data) > MaxImageSize {
		return nil, errors.New("storage response invalid")
	}
	return data, nil
}