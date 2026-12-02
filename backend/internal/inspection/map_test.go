package inspection

import (
	"bytes"
	"encoding/json"
	"image"
	"image/png"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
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
)

func TestCoordinateParsingAndMapValidation(t *testing.T) {
	lat, lng, code, _ := parseOptionalCoordinates(map[string][]string{"plant": {"tomato"}})
	if code != "" || lat != nil || lng != nil {
		t.Fatalf("expected nil coords, got %v %v %s", lat, lng, code)
	}
	lat, lng, code, _ = parseOptionalCoordinates(map[string][]string{
		"plant":     {"tomato"},
		"latitude":  {"-7.771234"},
		"longitude": {"110.377891"},
	})
	if code != "" || lat == nil || lng == nil || *lat != -7.771234 || *lng != 110.377891 {
		t.Fatalf("expected valid coords, got %v %v %s", lat, lng, code)
	}
	for _, invalid := range []map[string][]string{
		{"plant": {"tomato"}, "latitude": {"-7.7"}},
		{"plant": {"tomato"}, "longitude": {"110.3"}},
		{"plant": {"tomato"}, "latitude": {"91"}, "longitude": {"110"}},
		{"plant": {"tomato"}, "latitude": {"0"}, "longitude": {"181"}},
		{"plant": {"tomato"}, "latitude": {"NaN"}, "longitude": {"110"}},
		{"plant": {"tomato"}, "extra": {"x"}},
	} {
		if _, _, code, _ := parseOptionalCoordinates(invalid); code == "" {
			t.Fatalf("expected error for %v", invalid)
		}
	}

	if got := roundCoord(-7.7716); got != -7.772 {
		t.Fatalf("roundCoord(-7.7716) = %v, want -7.772", got)
	}

	gin.SetMode(gin.TestMode)
	secret := strings.Repeat("m", 32)
	token, err := utils.GenerateAccessToken(uuid.New(), "u@example.com", "User", secret, time.Hour)
	if err != nil {
		t.Fatal(err)
	}
	h := NewHandler(nil, nil, nil, nil, secret)
	r := gin.New()
	r.GET("/api/v1/inspections/map", middleware.AuthMiddleware(secret), h.Map)

	// Unauthenticated must be rejected (401).
	unauthW := httptest.NewRecorder()
	r.ServeHTTP(unauthW, httptest.NewRequest(http.MethodGet, "/api/v1/inspections/map", nil))
	if unauthW.Code != 401 {
		t.Fatalf("unauthenticated map: got %d want 401", unauthW.Code)
	}

	for _, path := range []string{
		"/api/v1/inspections/map?days=0",
		"/api/v1/inspections/map?days=366",
		"/api/v1/inspections/map?limit=501",
		"/api/v1/inspections/map?class_name=healthy",
		"/api/v1/inspections/map?class_name=unknown",
		"/api/v1/inspections/map?min_lat=-8&max_lat=-7",
		"/api/v1/inspections/map?min_lat=-7&max_lat=-8&min_lng=110&max_lng=111",
	} {
		req := httptest.NewRequest(http.MethodGet, path, nil)
		req.Header.Set("Authorization", "Bearer "+token)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != 400 {
			t.Fatalf("%s: got %d want 400 body=%s", path, w.Code, w.Body.String())
		}
	}
}

func TestDiseaseMapAndCoordinatesIntegration(t *testing.T) {
	gin.SetMode(gin.TestMode)
	db := isolatedDB(t)

	user := domain.User{Name: "Petani", Email: "petani@example.com", PasswordHash: "x"}
	otherUser := domain.User{Name: "Petani Lain", Email: "petani-lain@example.com", PasswordHash: "x"}
	plant := domain.Plant{Name: "tomato", DisplayName: "Tomat"}
	for _, item := range []any{&user, &otherUser, &plant} {
		if err := db.Create(item).Error; err != nil {
			t.Fatal(err)
		}
	}
	disease := domain.Disease{
		PlantID: plant.ID, ClassName: "early_blight", DisplayName: "Hawar daun awal",
		Cause: "Alternaria solani", Description: "Desc", Recommendation: "Rec",
	}
	if err := db.Create(&disease).Error; err != nil {
		t.Fatal(err)
	}

	mlServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"plant":"tomato","status":"SUCCESS","detections":[{"class_name":"early_blight","confidence":0.94,"bbox":[10,10,100,100]}],"diseases_summary":[{"class_name":"early_blight","count":1,"max_confidence":0.94}]}`))
	}))
	t.Cleanup(mlServer.Close)
	ml, err := NewMLClient(mlServer.URL)
	if err != nil {
		t.Fatal(err)
	}
	storage, err := NewStorage(filepath.Join(t.TempDir(), "photos"), "")
	if err != nil {
		t.Fatal(err)
	}

	fixedNow := time.Date(2026, 11, 29, 10, 0, 0, 0, time.UTC)
	secret := strings.Repeat("m", 32)
	h := NewHandler(db, ml, storage, service.NewDiseaseService(repository.NewDiseaseRepository(db)), secret)
	h.now = func() time.Time { return fixedNow }

	token, err := utils.GenerateAccessToken(user.ID, user.Email, user.Name, secret, time.Hour)
	if err != nil {
		t.Fatal(err)
	}

	r := gin.New()
	r.POST("/api/v1/inspections", middleware.AuthMiddleware(secret), h.Create)
	r.GET("/api/v1/inspections/map", middleware.AuthMiddleware(secret), h.Map)

	var img bytes.Buffer
	if err := png.Encode(&img, image.NewRGBA(image.Rect(0, 0, 2, 2))); err != nil {
		t.Fatal(err)
	}

	var body bytes.Buffer
	mw := multipart.NewWriter(&body)
	_ = mw.WriteField("plant", "tomato")
	_ = mw.WriteField("latitude", "-7.771623")
	_ = mw.WriteField("longitude", "110.377412")
	f, _ := mw.CreateFormFile("file", "leaf.png")
	_, _ = f.Write(img.Bytes())
	_ = mw.Close()

	createReq := httptest.NewRequest(http.MethodPost, "/api/v1/inspections", &body)
	createReq.Header.Set("Content-Type", mw.FormDataContentType())
	createReq.Header.Set("Authorization", "Bearer "+token)
	createW := httptest.NewRecorder()
	r.ServeHTTP(createW, createReq)
	if createW.Code != 201 {
		t.Fatalf("create with coords: %d %s", createW.Code, createW.Body.String())
	}
	var createdInspection InspectionItem
	if err := json.Unmarshal(createW.Body.Bytes(), &createdInspection); err != nil {
		t.Fatal(err)
	}

	// Add healthy & old records that must NOT appear in default map query.
	conf := 0.88
	latHealthy, lngHealthy := -7.78, 110.38
	latOld, lngOld := -7.79, 110.39
	latOtherUser, lngOtherUser := -7.75, 110.35
	otherUsersInspectionID := uuid.New()
	for _, extra := range []domain.Inspection{
		{
			UserID: user.ID, PlantID: plant.ID, ImageURL: uuid.NewString() + ".png", Status: "SUCCESS",
			Latitude: &latHealthy, Longitude: &lngHealthy, CreatedAt: fixedNow,
			Detections: []domain.InspectionDetection{{ClassName: "healthy", Confidence: conf, BBoxX1: 1, BBoxY1: 1, BBoxX2: 10, BBoxY2: 10}},
		},
		{
			UserID: user.ID, PlantID: plant.ID, ImageURL: uuid.NewString() + ".png", Status: "SUCCESS",
			Latitude: &latOld, Longitude: &lngOld, CreatedAt: fixedNow.AddDate(0, 0, -45),
			Detections: []domain.InspectionDetection{{DiseaseID: &disease.ID, ClassName: "early_blight", Confidence: conf, BBoxX1: 1, BBoxY1: 1, BBoxX2: 10, BBoxY2: 10}},
		},
		{
			ID: otherUsersInspectionID, UserID: otherUser.ID, PlantID: plant.ID, ImageURL: uuid.NewString() + ".png", Status: "SUCCESS",
			Latitude: &latOtherUser, Longitude: &lngOtherUser, CreatedAt: fixedNow,
			Detections: []domain.InspectionDetection{{DiseaseID: &disease.ID, ClassName: "early_blight", Confidence: conf, BBoxX1: 1, BBoxY1: 1, BBoxX2: 10, BBoxY2: 10}},
		},
	} {
		if err := db.Create(&extra).Error; err != nil {
			t.Fatal(err)
		}
	}

	mapReq := httptest.NewRequest(http.MethodGet, "/api/v1/inspections/map?plant=tomato&days=30&min_lat=-7.8&max_lat=-7.7&min_lng=110.3&max_lng=110.4", nil)
	mapReq.Header.Set("Authorization", "Bearer "+token)
	mapW := httptest.NewRecorder()
	r.ServeHTTP(mapW, mapReq)
	if mapW.Code != 200 {
		t.Fatalf("map: %d %s", mapW.Code, mapW.Body.String())
	}
	if strings.Contains(mapW.Body.String(), "user_id") || strings.Contains(mapW.Body.String(), "image_url") {
		t.Fatalf("map leaked private fields: %s", mapW.Body.String())
	}
	var mapResp struct {
		Points []MapPointDTO `json:"points"`
	}
	if err := json.Unmarshal(mapW.Body.Bytes(), &mapResp); err != nil {
		t.Fatal(err)
	}
	if len(mapResp.Points) != 1 ||
		mapResp.Points[0].ID != createdInspection.InspectionID ||
		mapResp.Points[0].ID == otherUsersInspectionID ||
		mapResp.Points[0].Latitude != -7.772 ||
		mapResp.Points[0].Longitude != 110.377 {
		t.Fatalf("unexpected map points: %+v", mapResp.Points)
	}
}
