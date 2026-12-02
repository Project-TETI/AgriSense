package inspection

import (
	"bytes"
	"encoding/json"
	"image"
	"image/png"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/Project-TETI/AgriSense/backend/internal/domain"
	"github.com/Project-TETI/AgriSense/backend/internal/middleware"
	"github.com/Project-TETI/AgriSense/backend/internal/repository"
	"github.com/Project-TETI/AgriSense/backend/internal/service"
	"github.com/Project-TETI/AgriSense/backend/internal/utils"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/stdlib"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

func isolatedDB(t *testing.T) *gorm.DB {
	t.Helper()
	dsn := os.Getenv("INSPECTION_TEST_DATABASE_DSN")
	if dsn == "" {
		t.Skip("set INSPECTION_TEST_DATABASE_DSN to an isolated PostgreSQL test database")
	}
	cfg, err := pgx.ParseConfig(dsn)
	if err != nil {
		t.Fatal(err)
	}
	adminSQL := stdlib.OpenDB(*cfg)
	admin, err := gorm.Open(postgres.New(postgres.Config{Conn: adminSQL}), &gorm.Config{Logger: logger.Default.LogMode(logger.Silent)})
	if err != nil {
		_ = adminSQL.Close()
		t.Fatal(err)
	}
	schema := "inspection_test_" + strings.ReplaceAll(uuid.NewString(), "-", "")
	if err := admin.Exec("CREATE SCHEMA " + schema).Error; err != nil {
		_ = adminSQL.Close()
		t.Fatal(err)
	}
	testCfg := cfg.Copy()
	testCfg.RuntimeParams["search_path"] = schema
	sqlDB := stdlib.OpenDB(*testCfg)
	t.Cleanup(func() {
		_ = sqlDB.Close()
		if err := admin.Exec("DROP SCHEMA " + schema + " CASCADE").Error; err != nil {
			t.Error(err)
		}
		_ = adminSQL.Close()
	})
	db, err := gorm.Open(postgres.New(postgres.Config{Conn: sqlDB}), &gorm.Config{Logger: logger.Default.LogMode(logger.Silent)})
	if err != nil {
		t.Fatal(err)
	}
	if err := db.AutoMigrate(&domain.User{}, &domain.RefreshToken{}, &domain.Plant{}, &domain.Disease{}, &domain.Location{}, &domain.Inspection{}, &domain.InspectionDetection{}); err != nil {
		t.Fatal(err)
	}
	return db
}

func TestParseOptionalLocationID(t *testing.T) {
	locationID := uuid.New()
	for _, tc := range []struct {
		name   string
		values map[string][]string
		want   *uuid.UUID
		valid  bool
	}{
		{name: "omitted", values: map[string][]string{}, valid: true},
		{name: "valid UUID", values: map[string][]string{"location_id": {locationID.String()}}, want: &locationID, valid: true},
		{name: "empty", values: map[string][]string{"location_id": {""}}},
		{name: "duplicate", values: map[string][]string{"location_id": {locationID.String(), locationID.String()}}},
		{name: "malformed", values: map[string][]string{"location_id": {"not-a-uuid"}}},
	} {
		t.Run(tc.name, func(t *testing.T) {
			got, valid := parseOptionalLocationID(tc.values)
			if valid != tc.valid {
				t.Fatalf("valid: got %t want %t", valid, tc.valid)
			}
			if tc.want == nil {
				if got != nil {
					t.Fatalf("location ID: got %v want nil", got)
				}
				return
			}
			if got == nil || *got != *tc.want {
				t.Fatalf("location ID: got %v want %v", got, *tc.want)
			}
		})
	}
}

func TestInspectionFlow(t *testing.T) {
	gin.SetMode(gin.TestMode)
	db := isolatedDB(t)
	user := domain.User{Name: "Test", Email: "test@example.com", PasswordHash: "test"}
	other := domain.User{Name: "Other", Email: "other@example.com", PasswordHash: "test"}
	plant := domain.Plant{Name: "tomato", DisplayName: "Tomat"}
	otherPlant := domain.Plant{Name: "rice", DisplayName: "Padi"}
	for _, item := range []any{&user, &other, &plant, &otherPlant} {
		if err := db.Create(item).Error; err != nil {
			t.Fatal(err)
		}
	}
	ownerLocation := domain.Location{UserID: user.ID, PlantID: plant.ID, Name: "Bedeng Pemilik", Latitude: -7.77, Longitude: 110.37}
	otherLocation := domain.Location{UserID: other.ID, PlantID: plant.ID, Name: "Bedeng Pengguna Lain", Latitude: -7.78, Longitude: 110.38}
	mismatchedPlantLocation := domain.Location{UserID: user.ID, PlantID: otherPlant.ID, Name: "Bedeng Padi", Latitude: -7.79, Longitude: 110.39}
	for _, location := range []*domain.Location{&ownerLocation, &otherLocation, &mismatchedPlantLocation} {
		if err := db.Create(location).Error; err != nil {
			t.Fatal(err)
		}
	}
	disease := domain.Disease{PlantID: plant.ID, ClassName: "early_blight", DisplayName: "Early", Cause: "x", Description: "x", Recommendation: "x"}
	lateBlight := domain.Disease{PlantID: plant.ID, ClassName: "late_blight", DisplayName: "Late", Cause: "y", Description: "y", Recommendation: "y"}
	for _, d := range []*domain.Disease{&disease, &lateBlight} {
		if err := db.Create(d).Error; err != nil {
			t.Fatal(err)
		}
	}
	response := `{"plant":"tomato","status":"SUCCESS","detections":[{"class_name":"early_blight","confidence":0.9,"bbox":[10,20,110,120]}],"diseases_summary":[{"class_name":"early_blight","count":1,"max_confidence":0.9}],"metadata":{"image_width":640,"image_height":640,"inference_time_ms":12.5,"is_blurry":false,"blur_score":180.0}}`
	status := 200
	mlCalls := 0
	mlServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		mlCalls++
		if r.Method != http.MethodPost || r.URL.Path != "/api/v1/ml/predict" {
			t.Errorf("unexpected ML request")
		}
		if err := r.ParseMultipartForm(6 << 20); err != nil {
			t.Error(err)
			w.WriteHeader(500)
			return
		}
		if r.FormValue("plant") != "tomato" {
			t.Errorf("wrong plant")
		}
		file, header, err := r.FormFile("file")
		if err != nil {
			t.Error(err)
			w.WriteHeader(500)
			return
		}
		_ = file.Close()
		if header.Header.Get("Content-Type") != "image/png" {
			t.Error("wrong image type")
		}
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(status)
		_, _ = w.Write([]byte(response))
	}))
	t.Cleanup(mlServer.Close)
	ml, err := NewMLClient(mlServer.URL)
	if err != nil {
		t.Fatal(err)
	}
	dir := filepath.Join(t.TempDir(), "photos")
	storage, err := NewStorage(dir, "")
	if err != nil {
		t.Fatal(err)
	}
	h := NewHandler(db, ml, storage, service.NewDiseaseService(repository.NewDiseaseRepository(db)), strings.Repeat("x", 32))
	secret := strings.Repeat("x", 32)
	token, err := utils.GenerateAccessToken(user.ID, user.Email, user.Name, secret, time.Hour)
	if err != nil {
		t.Fatal(err)
	}
	otherToken, err := utils.GenerateAccessToken(other.ID, other.Email, other.Name, secret, time.Hour)
	if err != nil {
		t.Fatal(err)
	}
	router := gin.New()
	router.POST("/api/v1/inspections", middleware.AuthMiddleware(secret), h.Create)
	router.GET("/api/v1/inspections/:id/image", middleware.AuthMiddleware(secret), h.Image)
	var img bytes.Buffer
	if err := png.Encode(&img, image.NewRGBA(image.Rect(0, 0, 2, 2))); err != nil {
		t.Fatal(err)
	}
	request := func(token, plant string, data []byte, locationIDs ...string) *httptest.ResponseRecorder {
		var body bytes.Buffer
		w := multipart.NewWriter(&body)
		_ = w.WriteField("plant", plant)
		if len(locationIDs) > 1 {
			t.Fatal("request accepts at most one location ID")
		}
		if len(locationIDs) == 1 {
			_ = w.WriteField("location_id", locationIDs[0])
		}
		file, err := w.CreateFormFile("file", "leaf.png")
		if err != nil {
			t.Fatal(err)
		}
		_, _ = file.Write(data)
		_ = w.Close()
		req := httptest.NewRequest(http.MethodPost, "/api/v1/inspections", &body)
		req.Header.Set("Content-Type", w.FormDataContentType())
		if token != "" {
			req.Header.Set("Authorization", "Bearer "+token)
		}
		res := httptest.NewRecorder()
		router.ServeHTTP(res, req)
		return res
	}
	if got := request("", "tomato", img.Bytes()); got.Code != 401 {
		t.Fatalf("unauthenticated: %d", got.Code)
	}
	for _, tc := range []struct {
		plant  string
		data   []byte
		status int
	}{{"bad-plant", img.Bytes(), 400}, {"cassava", img.Bytes(), 400}, {"tomato", []byte("not an image"), 400}, {"tomato", make([]byte, MaxImageSize+1), 413}} {
		before := mlCalls
		if got := request(token, tc.plant, tc.data); got.Code != tc.status || mlCalls != before {
			t.Fatalf("invalid request: %d %s", got.Code, got.Body.String())
		}
	}
	for _, tc := range []struct {
		name       string
		locationID string
		status     int
	}{
		{name: "location owned by another user", locationID: otherLocation.ID.String(), status: 404},
		{name: "unknown location", locationID: uuid.NewString(), status: 404},
		{name: "plant mismatch", locationID: mismatchedPlantLocation.ID.String(), status: 400},
		{name: "invalid location UUID", locationID: "not-a-uuid", status: 400},
	} {
		t.Run(tc.name, func(t *testing.T) {
			before := mlCalls
			got := request(token, "tomato", img.Bytes(), tc.locationID)
			if got.Code != tc.status || mlCalls != before {
				t.Fatalf("invalid location: status %d body %s; ML calls %d, want unchanged at %d", got.Code, got.Body.String(), mlCalls, before)
			}
		})
	}
	got := request(token, "tomato", img.Bytes())
	if got.Code != 201 {
		t.Fatalf("success: %d %s", got.Code, got.Body.String())
	}
	var result struct {
		ID               uuid.UUID       `json:"inspection_id"`
		LocationID       json.RawMessage `json:"location_id"`
		ImageURL         string          `json:"image_url"`
		Condition        string          `json:"condition"`
		DetectedDiseases []struct {
			ClassName        string `json:"class_name"`
			CatalogAvailable bool   `json:"catalog_available"`
			DiseaseInfo      *struct {
				ClassName string `json:"class_name"`
			} `json:"disease_info"`
		} `json:"detected_diseases"`
		Detections []struct {
			ClassName string `json:"class_name"`
			BBox      [4]int `json:"bbox"`
		} `json:"detections"`
	}
	if err := json.Unmarshal(got.Body.Bytes(), &result); err != nil || result.ID == uuid.Nil || !bytes.Equal(result.LocationID, []byte("null")) || result.Condition != "sick" || len(result.DetectedDiseases) != 1 || result.DetectedDiseases[0].ClassName != "early_blight" || !result.DetectedDiseases[0].CatalogAvailable || result.DetectedDiseases[0].DiseaseInfo == nil || len(result.Detections) != 1 {
		t.Fatalf("response %s: %v", got.Body.String(), err)
	}
	var record domain.Inspection
	if err := db.Preload("Detections").First(&record, "id = ?", result.ID).Error; err != nil || record.UserID != user.ID || record.LocationID != nil || len(record.Detections) != 1 || record.Detections[0].DiseaseID == nil || *record.Detections[0].DiseaseID != disease.ID {
		t.Fatalf("record %+v %v", record, err)
	}
	linked := request(token, "tomato", img.Bytes(), ownerLocation.ID.String())
	var linkedResult struct {
		InspectionID uuid.UUID  `json:"inspection_id"`
		LocationID   *uuid.UUID `json:"location_id"`
	}
	if linked.Code != http.StatusCreated || json.Unmarshal(linked.Body.Bytes(), &linkedResult) != nil ||
		linkedResult.LocationID == nil || *linkedResult.LocationID != ownerLocation.ID {
		t.Fatalf("linked inspection response: %d %s", linked.Code, linked.Body.String())
	}
	var linkedRecord domain.Inspection
	if err := db.First(&linkedRecord, "id = ?", linkedResult.InspectionID).Error; err != nil ||
		linkedRecord.LocationID == nil || *linkedRecord.LocationID != ownerLocation.ID {
		t.Fatalf("linked inspection record: %+v %v", linkedRecord, err)
	}
	for _, tc := range []struct {
		token  string
		status int
	}{{token, 200}, {otherToken, 404}, {"", 401}} {
		req := httptest.NewRequest(http.MethodGet, result.ImageURL, nil)
		if tc.token != "" {
			req.Header.Set("Authorization", "Bearer "+tc.token)
		}
		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)
		if w.Code != tc.status || (tc.status == 200 && !bytes.Equal(w.Body.Bytes(), img.Bytes())) {
			t.Fatalf("image status %d", w.Code)
		}
	}
	response = `{"plant":"tomato","status":"UNCERTAIN","detections":[],"diseases_summary":[]}`
	got = request(token, "tomato", img.Bytes())
	if got.Code != 201 || !strings.Contains(got.Body.String(), `"status":"UNCERTAIN"`) || !strings.Contains(got.Body.String(), `"condition":"uncertain"`) || !strings.Contains(got.Body.String(), `"detected_diseases":[]`) || !strings.Contains(got.Body.String(), `"message":`) {
		t.Fatalf("uncertain: %d %s", got.Code, got.Body.String())
	}
	var uncertain domain.Inspection
	if err := db.Preload("Detections").Where("status = ? AND user_id = ?", "UNCERTAIN", user.ID).First(&uncertain).Error; err != nil || len(uncertain.Detections) != 0 {
		t.Fatalf("uncertain not persisted: %+v %v", uncertain, err)
	}
	response = `{"plant":"tomato","status":"SUCCESS","detections":[{"class_name":"healthy","confidence":0.9,"bbox":[5,5,100,100]}],"diseases_summary":[]}`
	got = request(token, "tomato", img.Bytes())
	if got.Code != 201 || !strings.Contains(got.Body.String(), `"condition":"healthy"`) || !strings.Contains(got.Body.String(), `"detected_diseases":[]`) {
		t.Fatalf("healthy: %d %s", got.Code, got.Body.String())
	}
	response = `{"plant":"tomato","status":"SUCCESS","detections":[{"class_name":"missing_class","confidence":0.9,"bbox":[1,2,30,40]}],"diseases_summary":[{"class_name":"missing_class","count":1,"max_confidence":0.9}]}`
	got = request(token, "tomato", img.Bytes())
	if got.Code != 201 || !strings.Contains(got.Body.String(), `"catalog_available":false`) {
		t.Fatalf("missing_class: %d %s", got.Code, got.Body.String())
	}
	response = `{"plant":"tomato","status":"SUCCESS","detections":[{"class_name":"late_blight","confidence":0.85,"bbox":[10,10,80,80]},{"class_name":"early_blight","confidence":0.78,"bbox":[90,90,150,150]},{"class_name":"healthy","confidence":0.92,"bbox":[200,200,300,300]}],"diseases_summary":[{"class_name":"late_blight","count":1,"max_confidence":0.85},{"class_name":"early_blight","count":1,"max_confidence":0.78}]}`
	got = request(token, "tomato", img.Bytes())
	if got.Code != 201 {
		t.Fatalf("multi-disease: %d %s", got.Code, got.Body.String())
	}
	var multiResult struct {
		ID               uuid.UUID `json:"inspection_id"`
		Condition        string    `json:"condition"`
		DetectedDiseases []struct {
			ClassName string `json:"class_name"`
		} `json:"detected_diseases"`
		Detections []struct {
			ClassName string `json:"class_name"`
		} `json:"detections"`
	}
	if err := json.Unmarshal(got.Body.Bytes(), &multiResult); err != nil || multiResult.Condition != "sick" || len(multiResult.DetectedDiseases) != 2 || len(multiResult.Detections) != 3 {
		t.Fatalf("multi-disease body %s: %v", got.Body.String(), err)
	}
	var multiDets []domain.InspectionDetection
	if err := db.Where("inspection_id = ?", multiResult.ID).Find(&multiDets).Error; err != nil || len(multiDets) != 3 {
		t.Fatalf("multi-disease db dets: %d %v", len(multiDets), err)
	}
	status, response = 422, `{"detail":{"error_code":"BLURRY_IMAGE"}}`
	if got := request(token, "tomato", img.Bytes()); got.Code != 422 || !strings.Contains(got.Body.String(), "BLURRY_IMAGE") {
		t.Fatalf("blur: %d %s", got.Code, got.Body.String())
	}
	status, response = 422, `{"detail":{"error_code":"NOT_LEAF"}}`
	if got := request(token, "tomato", img.Bytes()); got.Code != 422 || !strings.Contains(got.Body.String(), "NOT_LEAF") {
		t.Fatalf("not leaf: %d %s", got.Code, got.Body.String())
	}
	status, response = 200, `{"plant":"tomato","status":"SUCCESS","detections":[{"class_name":"healthy","confidence":4,"bbox":[0,0,10,10]}]}`
	if got := request(token, "tomato", img.Bytes()); got.Code != 502 {
		t.Fatalf("bad ML: %d %s", got.Code, got.Body.String())
	}
	status, response = 503, `{"detail":"secret"}`
	if got := request(token, "tomato", img.Bytes()); got.Code != 503 || strings.Contains(got.Body.String(), "secret") {
		t.Fatalf("ML unavailable: %d %s", got.Code, got.Body.String())
	}
	status, response = 200, `{"plant":"tomato","status":"SUCCESS","detections":[{"class_name":"healthy","confidence":0.9,"bbox":[5,5,100,100]}]}`
	storage.dir = filepath.Join(dir, "missing")
	if got := request(token, "tomato", img.Bytes()); got.Code != 503 {
		t.Fatalf("storage failure: %d %s", got.Code, got.Body.String())
	}
	storage.dir = dir
	if err := db.Exec("ALTER TABLE inspections ADD CONSTRAINT reject_inserts CHECK (status <> 'SUCCESS') NOT VALID").Error; err != nil {
		t.Fatal(err)
	}
	before, err := filepath.Glob(filepath.Join(dir, "*"))
	if err != nil {
		t.Fatal(err)
	}
	if got := request(token, "tomato", img.Bytes()); got.Code != 500 {
		t.Fatalf("database failure: %d %s", got.Code, got.Body.String())
	}
	after, err := filepath.Glob(filepath.Join(dir, "*"))
	if err != nil || len(after) != len(before) {
		t.Fatalf("cleanup: %v %v", after, err)
	}
}

func TestMLClientForwardsNotLeafAndFileTooLarge(t *testing.T) {
	var status int
	var body string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(status)
		_, _ = w.Write([]byte(body))
	}))
	t.Cleanup(srv.Close)

	client, err := NewMLClient(srv.URL)
	if err != nil {
		t.Fatal(err)
	}

	status, body = 422, `{"detail":{"error_code":"NOT_LEAF","message":"not a leaf"}}`
	_, err = client.Predict(t.Context(), "tomato", "image/png", []byte("png"))
	if err == nil || !strings.Contains(err.Error(), "NOT_LEAF") {
		t.Fatalf("expected NOT_LEAF error, got %v", err)
	}

	status, body = 413, `{"detail":{"error_code":"FILE_TOO_LARGE"}}`
	_, err = client.Predict(t.Context(), "tomato", "image/png", []byte("png"))
	if err == nil || !strings.Contains(err.Error(), "FILE_TOO_LARGE") {
		t.Fatalf("expected FILE_TOO_LARGE error, got %v", err)
	}
}
