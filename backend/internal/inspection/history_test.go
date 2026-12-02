package inspection

import (
	"bytes"
	"encoding/json"
	"image"
	"image/png"
	"net/http"
	"net/http/httptest"
	"net/url"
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
)

func TestSignedImageURLVerification(t *testing.T) {
	secret := strings.Repeat("s", 32)
	now := time.Date(2026, 11, 29, 10, 0, 0, 0, time.UTC)
	inspectionID := uuid.New()
	userID := uuid.New()
	otherUserID := uuid.New()

	signed := signImageURL(inspectionID, userID, secret, now)
	parsed, err := url.Parse(signed)
	if err != nil {
		t.Fatal(err)
	}
	expiresRaw := parsed.Query().Get("expires")
	sigHex := parsed.Query().Get("sig")

	exp, sig, ok := parseImageExpiry(expiresRaw, sigHex, now.Add(5*time.Minute))
	if !ok || !verifyImageSignature(inspectionID, userID, exp, sig, secret) {
		t.Fatal("valid signed image URL rejected")
	}
	if verifyImageSignature(inspectionID, otherUserID, exp, sig, secret) {
		t.Fatal("signature accepted for wrong user")
	}
	if verifyImageSignature(uuid.New(), userID, exp, sig, secret) {
		t.Fatal("signature accepted for wrong inspection")
	}
	if _, _, ok := parseImageExpiry(expiresRaw, sigHex, now.Add(imageTokenTTL+time.Second)); ok {
		t.Fatal("expired signature accepted")
	}
	if _, _, ok := parseImageExpiry(expiresRaw, "bad", now); ok {
		t.Fatal("malformed signature accepted")
	}
}

func TestInspectionValidationWithoutDB(t *testing.T) {
	gin.SetMode(gin.TestMode)
	h := NewHandler(nil, nil, nil, nil, strings.Repeat("k", 32))
	secret := strings.Repeat("k", 32)
	userID := uuid.New()
	token, err := utils.GenerateAccessToken(userID, "u@example.com", "User", secret, time.Hour)
	if err != nil {
		t.Fatal(err)
	}

	r := gin.New()
	r.GET("/api/v1/inspections", middleware.AuthMiddleware(secret), h.List)
	r.GET("/api/v1/inspections/summary", middleware.AuthMiddleware(secret), h.Summary)
	r.GET("/api/v1/inspections/:id", middleware.AuthMiddleware(secret), h.Get)
	r.DELETE("/api/v1/inspections/:id", middleware.AuthMiddleware(secret), h.Delete)
	r.GET("/api/v1/inspections/:id/image", h.Image)

	cases := []struct {
		method, path string
		withAuth     bool
		want         int
	}{
		{"GET", "/api/v1/inspections?limit=0", true, 400},
		{"GET", "/api/v1/inspections?limit=51", true, 400},
		{"GET", "/api/v1/inspections?offset=-1", true, 400},
		{"GET", "/api/v1/inspections?plant=BadPlant", true, 400},
		{"GET", "/api/v1/inspections?status=REJECTED", true, 400},
		{"GET", "/api/v1/inspections/summary?tz=Invalid/Zone", true, 400},
		{"GET", "/api/v1/inspections/not-a-uuid", true, 400},
		{"DELETE", "/api/v1/inspections/00000000-0000-0000-0000-000000000000", true, 400},
		{"GET", "/api/v1/inspections/" + uuid.NewString() + "/image", false, 401},
		{"GET", "/api/v1/inspections/" + uuid.NewString() + "/image?expires=1&sig=deadbeef", false, 401},
	}

	for _, tc := range cases {
		req := httptest.NewRequest(tc.method, tc.path, nil)
		if tc.withAuth {
			req.Header.Set("Authorization", "Bearer "+token)
		}
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != tc.want {
			t.Fatalf("%s %s: got %d want %d body=%s", tc.method, tc.path, w.Code, tc.want, w.Body.String())
		}
	}
}

func TestInspectionHistorySummaryAndDelete(t *testing.T) {
	gin.SetMode(gin.TestMode)
	db := isolatedDB(t)

	user := domain.User{Name: "Petani", Email: "petani@example.com", PasswordHash: "x"}
	other := domain.User{Name: "Lain", Email: "lain@example.com", PasswordHash: "x"}
	plant := domain.Plant{Name: "tomato", DisplayName: "Tomat"}
	for _, item := range []any{&user, &other, &plant} {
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

	dir := filepath.Join(t.TempDir(), "photos")
	storage, err := NewStorage(dir, "")
	if err != nil {
		t.Fatal(err)
	}
	var img bytes.Buffer
	if err := png.Encode(&img, image.NewRGBA(image.Rect(0, 0, 2, 2))); err != nil {
		t.Fatal(err)
	}
	imgKey := uuid.NewString() + ".png"
	if err := storage.Put(t.Context(), imgKey, "image/png", img.Bytes()); err != nil {
		t.Fatal(err)
	}

	fixedNow := time.Date(2026, 11, 29, 12, 0, 0, 0, time.FixedZone("WIB", 7*3600))
	secret := strings.Repeat("z", 32)
	h := NewHandler(db, nil, storage, service.NewDiseaseService(repository.NewDiseaseRepository(db)), secret)
	h.now = func() time.Time { return fixedNow }

	conf := 0.91

	records := []domain.Inspection{
		{
			UserID: user.ID, PlantID: plant.ID,
			ImageURL: imgKey, Status: "SUCCESS", CreatedAt: fixedNow.Add(-2 * time.Hour),
			Detections: []domain.InspectionDetection{
				{DiseaseID: &disease.ID, ClassName: "early_blight", Confidence: conf, BBoxX1: 10, BBoxY1: 20, BBoxX2: 110, BBoxY2: 120},
			},
		},
		{
			UserID: user.ID, PlantID: plant.ID,
			ImageURL: uuid.NewString() + ".png", Status: "SUCCESS", CreatedAt: fixedNow.AddDate(0, 0, -2),
			Detections: []domain.InspectionDetection{
				{ClassName: "healthy", Confidence: conf, BBoxX1: 5, BBoxY1: 5, BBoxX2: 100, BBoxY2: 100},
			},
		},
		{
			UserID: user.ID, PlantID: plant.ID,
			ImageURL: uuid.NewString() + ".png", Status: "UNCERTAIN", CreatedAt: fixedNow.AddDate(0, 0, -10),
		},
		{
			UserID: other.ID, PlantID: plant.ID,
			ImageURL: uuid.NewString() + ".png", Status: "SUCCESS", CreatedAt: fixedNow,
			Detections: []domain.InspectionDetection{
				{ClassName: "healthy", Confidence: conf, BBoxX1: 5, BBoxY1: 5, BBoxX2: 100, BBoxY2: 100},
			},
		},
	}
	for i := range records {
		if err := db.Create(&records[i]).Error; err != nil {
			t.Fatal(err)
		}
	}

	token, err := utils.GenerateAccessToken(user.ID, user.Email, user.Name, secret, time.Hour)
	if err != nil {
		t.Fatal(err)
	}
	otherToken, err := utils.GenerateAccessToken(other.ID, other.Email, other.Name, secret, time.Hour)
	if err != nil {
		t.Fatal(err)
	}

	r := gin.New()
	r.GET("/api/v1/inspections", middleware.AuthMiddleware(secret), h.List)
	r.GET("/api/v1/inspections/summary", middleware.AuthMiddleware(secret), h.Summary)
	r.GET("/api/v1/inspections/:id", middleware.AuthMiddleware(secret), h.Get)
	r.DELETE("/api/v1/inspections/:id", middleware.AuthMiddleware(secret), h.Delete)
	r.GET("/api/v1/inspections/:id/image", h.Image)

	// 1. List with pagination & isolation.
	req := httptest.NewRequest(http.MethodGet, "/api/v1/inspections?limit=2&offset=0", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != 200 {
		t.Fatalf("list: %d %s", w.Code, w.Body.String())
	}
	var listResp struct {
		Inspections []InspectionItem `json:"inspections"`
		Total       int64            `json:"total"`
		Limit       int              `json:"limit"`
		Offset      int              `json:"offset"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &listResp); err != nil {
		t.Fatal(err)
	}
	if listResp.Total != 3 || len(listResp.Inspections) != 2 || listResp.Inspections[0].InspectionID != records[0].ID {
		t.Fatalf("unexpected list response: %+v", listResp)
	}
	if listResp.Inspections[0].PlantDisplayName != "Tomat" || len(listResp.Inspections[0].DetectedDiseases) != 1 || listResp.Inspections[0].DetectedDiseases[0].DiseaseInfo == nil {
		t.Fatalf("missing preloaded relations: %+v", listResp.Inspections[0])
	}

	// 2. Signed image URL works without Authorization header.
	imgReq := httptest.NewRequest(http.MethodGet, listResp.Inspections[0].ImageURL, nil)
	imgW := httptest.NewRecorder()
	r.ServeHTTP(imgW, imgReq)
	if imgW.Code != 200 || !bytes.Equal(imgW.Body.Bytes(), img.Bytes()) {
		t.Fatalf("signed image failed: %d", imgW.Code)
	}

	// 3. Summary counts and 7-day window.
	sumReq := httptest.NewRequest(http.MethodGet, "/api/v1/inspections/summary?tz=Asia/Jakarta", nil)
	sumReq.Header.Set("Authorization", "Bearer "+token)
	sumW := httptest.NewRecorder()
	r.ServeHTTP(sumW, sumReq)
	if sumW.Code != 200 {
		t.Fatalf("summary: %d %s", sumW.Code, sumW.Body.String())
	}
	var sumResp struct {
		Summary SummaryDTO `json:"summary"`
	}
	if err := json.Unmarshal(sumW.Body.Bytes(), &sumResp); err != nil {
		t.Fatal(err)
	}
	if sumResp.Summary.TotalInspections != 3 || sumResp.Summary.HealthyCount != 1 || sumResp.Summary.NeedsActionCount != 1 || sumResp.Summary.UncertainCount != 1 {
		t.Fatalf("unexpected summary counts: %+v", sumResp.Summary)
	}
	if len(sumResp.Summary.WeeklyActivity) != 7 || sumResp.Summary.WeeklyActivity[6].Count != 1 || sumResp.Summary.WeeklyActivity[4].Count != 1 {
		t.Fatalf("unexpected weekly activity: %+v", sumResp.Summary.WeeklyActivity)
	}

	// 4. Isolation: other user cannot read or delete user's inspection.
	otherGet := httptest.NewRequest(http.MethodGet, "/api/v1/inspections/"+records[0].ID.String(), nil)
	otherGet.Header.Set("Authorization", "Bearer "+otherToken)
	otherW := httptest.NewRecorder()
	r.ServeHTTP(otherW, otherGet)
	if otherW.Code != 404 {
		t.Fatalf("other user read: %d", otherW.Code)
	}

	// 5. Owner can read and delete (removes DB row and storage file).
	delReq := httptest.NewRequest(http.MethodDelete, "/api/v1/inspections/"+records[0].ID.String(), nil)
	delReq.Header.Set("Authorization", "Bearer "+token)
	delW := httptest.NewRecorder()
	r.ServeHTTP(delW, delReq)
	if delW.Code != 204 {
		t.Fatalf("delete: %d %s", delW.Code, delW.Body.String())
	}
	if _, err := os.Stat(filepath.Join(dir, imgKey)); !os.IsNotExist(err) {
		t.Fatalf("expected stored image file to be deleted, stat err=%v", err)
	}
}
