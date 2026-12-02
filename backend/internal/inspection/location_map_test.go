package inspection

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/Project-TETI/AgriSense/backend/internal/domain"
	"github.com/Project-TETI/AgriSense/backend/internal/middleware"
	"github.com/Project-TETI/AgriSense/backend/internal/utils"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

func TestDeriveLocationCondition(t *testing.T) {
	for _, tc := range []struct {
		name       string
		status     string
		hasDisease bool
		want       string
	}{
		{name: "healthy", status: "SUCCESS", hasDisease: false, want: "healthy"},
		{name: "disease", status: "SUCCESS", hasDisease: true, want: "sick"},
		{name: "uncertain", status: "UNCERTAIN", hasDisease: false, want: "uncertain"},
		{name: "uncertain ignores hasDisease", status: "UNCERTAIN", hasDisease: true, want: "uncertain"},
		{name: "invalid status", status: "FAILED", hasDisease: true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			got := deriveLocationCondition(tc.status, tc.hasDisease)
			if tc.want == "" {
				if got != nil {
					t.Fatalf("condition: got %q want null", *got)
				}
				return
			}
			if got == nil || *got != tc.want {
				t.Fatalf("condition: got %v want %q", got, tc.want)
			}
		})
	}
}

func TestLocationMapLatestPerLocation(t *testing.T) {
	gin.SetMode(gin.TestMode)
	db := isolatedDB(t)

	user := domain.User{Name: "Pemilik", Email: "map-pemilik@example.com", PasswordHash: "x"}
	otherUser := domain.User{Name: "Pengguna lain", Email: "map-lain@example.com", PasswordHash: "x"}
	plant := domain.Plant{Name: "tomato", DisplayName: "Tomat"}
	for _, item := range []interface{}{&user, &otherUser, &plant} {
		if err := db.Create(item).Error; err != nil {
			t.Fatal(err)
		}
	}

	locations := []domain.Location{
		{UserID: user.ID, PlantID: plant.ID, Name: "Lokasi sehat", Latitude: -7.71, Longitude: 110.31},
		{UserID: user.ID, PlantID: plant.ID, Name: "Lokasi sakit", Latitude: -7.72, Longitude: 110.32},
		{UserID: user.ID, PlantID: plant.ID, Name: "Lokasi belum pasti", Latitude: -7.73, Longitude: 110.33},
		{UserID: user.ID, PlantID: plant.ID, Name: "Lokasi kosong", Latitude: -7.74, Longitude: 110.34},
		{UserID: otherUser.ID, PlantID: plant.ID, Name: "Lokasi pengguna lain", Latitude: -7.75, Longitude: 110.35},
		{UserID: user.ID, PlantID: plant.ID, Name: "Kelas null", Latitude: -7.76, Longitude: 110.36},
		{UserID: user.ID, PlantID: plant.ID, Name: "SUCCESS unknown", Latitude: -7.77, Longitude: 110.37},
		{UserID: user.ID, PlantID: plant.ID, Name: "UNCERTAIN class salah", Latitude: -7.78, Longitude: 110.38},
		{UserID: user.ID, PlantID: plant.ID, Name: "Status salah", Latitude: -7.79, Longitude: 110.39},
	}
	for i := range locations {
		if err := db.Create(&locations[i]).Error; err != nil {
			t.Fatal(err)
		}
	}

	now := time.Date(2026, 12, 1, 12, 0, 0, 0, time.UTC)
	sickClass, healthyClass, unknownClass := "early_blight", "healthy", "unknown"
	lowerTieID := uuid.MustParse("11111111-1111-4111-8111-111111111111")
	higherTieID := uuid.MustParse("11111111-1111-4111-8111-111111111112")
	records := []domain.Inspection{
		newLocationMapInspection(user.ID, plant.ID, locations[0], "SUCCESS", &sickClass, now.Add(-2*time.Hour)),
		newLocationMapInspection(user.ID, plant.ID, locations[0], "SUCCESS", &healthyClass, now),
		newLocationMapInspection(user.ID, plant.ID, locations[0], "SUCCESS", &healthyClass, now),
		newLocationMapInspection(user.ID, plant.ID, locations[1], "SUCCESS", &sickClass, now),
		newLocationMapInspection(user.ID, plant.ID, locations[2], "UNCERTAIN", &unknownClass, now),
		newLocationMapInspection(otherUser.ID, plant.ID, locations[4], "SUCCESS", &sickClass, now),
		newLocationMapInspection(user.ID, plant.ID, locations[5], "SUCCESS", nil, now),
		newLocationMapInspection(user.ID, plant.ID, locations[6], "SUCCESS", &unknownClass, now),
		newLocationMapInspection(user.ID, plant.ID, locations[7], "UNCERTAIN", &sickClass, now),
		newLocationMapInspection(user.ID, plant.ID, locations[8], "FAILED", &sickClass, now),
	}
	records[1].ID = lowerTieID
	records[2].ID = higherTieID
	for i := range records {
		if err := db.Create(&records[i]).Error; err != nil {
			t.Fatal(err)
		}
	}

	secret := strings.Repeat("m", 32)
	token, err := utils.GenerateAccessToken(user.ID, user.Email, user.Name, secret, time.Hour)
	if err != nil {
		t.Fatal(err)
	}
	handler := NewHandler(db, nil, nil, nil, secret)
	router := gin.New()
	router.GET("/api/v1/locations/map", middleware.AuthMiddleware(secret), handler.LocationMap)

	req := httptest.NewRequest(http.MethodGet, "/api/v1/locations/map", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	recorder := httptest.NewRecorder()
	router.ServeHTTP(recorder, req)
	if recorder.Code != http.StatusOK {
		t.Fatalf("location map: %d %s", recorder.Code, recorder.Body.String())
	}

	var response struct {
		Points []LocationMapPointDTO `json:"points"`
	}
	if err := json.Unmarshal(recorder.Body.Bytes(), &response); err != nil {
		t.Fatal(err)
	}
	var rawResponse struct {
		Points []json.RawMessage `json:"points"`
	}
	if err := json.Unmarshal(recorder.Body.Bytes(), &rawResponse); err != nil {
		t.Fatal(err)
	}
	if len(response.Points) != 7 {
		t.Fatalf("got %d markers, want 7: %+v", len(response.Points), response.Points)
	}
	pointsByLocation := make(map[uuid.UUID]LocationMapPointDTO, len(response.Points))
	rawPointsByLocation := make(map[uuid.UUID]json.RawMessage, len(rawResponse.Points))
	for _, point := range response.Points {
		if _, exists := pointsByLocation[point.ID]; exists {
			t.Fatalf("duplicate marker for location %s", point.ID)
		}
		pointsByLocation[point.ID] = point
	}
	for _, rawPoint := range rawResponse.Points {
		var identity struct {
			ID uuid.UUID `json:"id"`
		}
		if err := json.Unmarshal(rawPoint, &identity); err != nil {
			t.Fatal(err)
		}
		rawPointsByLocation[identity.ID] = rawPoint
	}

	healthyPoint := pointsByLocation[locations[0].ID]
	if healthyPoint.LatestInspectionID != higherTieID ||
		healthyPoint.Condition == nil || *healthyPoint.Condition != "healthy" ||
		healthyPoint.Latitude != locations[0].Latitude || healthyPoint.Longitude != locations[0].Longitude {
		t.Fatalf("healthy latest marker is incorrect: %+v", healthyPoint)
	}
	if _, exists := pointsByLocation[locations[3].ID]; exists {
		t.Fatal("location without inspections returned a marker")
	}
	if _, exists := pointsByLocation[locations[4].ID]; exists {
		t.Fatal("another user's location returned a marker")
	}
	if point := pointsByLocation[locations[1].ID]; point.Condition == nil || *point.Condition != "sick" {
		t.Fatalf("sick condition: %+v", point)
	}
	if point := pointsByLocation[locations[2].ID]; point.Condition == nil || *point.Condition != "uncertain" {
		t.Fatalf("uncertain condition: %+v", point)
	}
	if point := pointsByLocation[locations[5].ID]; point.Condition == nil || *point.Condition != "healthy" {
		t.Fatalf("empty-detection success condition: %+v", point)
	}
	if point := pointsByLocation[locations[6].ID]; point.Condition == nil || *point.Condition != "sick" {
		t.Fatalf("non-healthy detection condition: %+v", point)
	}
	if point := pointsByLocation[locations[7].ID]; point.Condition == nil || *point.Condition != "uncertain" {
		t.Fatalf("uncertain condition: %+v", point)
	}
	{
		point, exists := pointsByLocation[locations[8].ID]
		if !exists {
			t.Fatalf("latest inspection marker missing for location %s", locations[8].ID)
		}
		if point.Condition != nil {
			t.Fatalf("invalid latest status was classified at %s: %+v", locations[8].ID, point)
		}
		rawPoint, exists := rawPointsByLocation[locations[8].ID]
		if !exists {
			t.Fatalf("raw response marker missing for location %s", locations[8].ID)
		}
		var conditionField struct {
			Condition json.RawMessage `json:"condition"`
		}
		if err := json.Unmarshal(rawPoint, &conditionField); err != nil {
			t.Fatal(err)
		}
		if len(conditionField.Condition) == 0 || string(conditionField.Condition) != "null" {
			t.Fatalf("condition for location %s: got %s, want JSON null", locations[8].ID, conditionField.Condition)
		}
	}
}

func TestLocationInspectionHistoryOwnershipAndPagination(t *testing.T) {
	gin.SetMode(gin.TestMode)
	db := isolatedDB(t)

	user := domain.User{Name: "Pemilik", Email: "history-pemilik@example.com", PasswordHash: "x"}
	otherUser := domain.User{Name: "Pengguna lain", Email: "history-lain@example.com", PasswordHash: "x"}
	plant := domain.Plant{Name: "tomato", DisplayName: "Tomat"}
	for _, item := range []interface{}{&user, &otherUser, &plant} {
		if err := db.Create(item).Error; err != nil {
			t.Fatal(err)
		}
	}
	locations := []domain.Location{
		{UserID: user.ID, PlantID: plant.ID, Name: "Riwayat utama", Latitude: -7.71, Longitude: 110.31},
		{UserID: user.ID, PlantID: plant.ID, Name: "Lokasi lain", Latitude: -7.72, Longitude: 110.32},
		{UserID: otherUser.ID, PlantID: plant.ID, Name: "Lokasi asing", Latitude: -7.73, Longitude: 110.33},
	}
	for i := range locations {
		if err := db.Create(&locations[i]).Error; err != nil {
			t.Fatal(err)
		}
	}

	now := time.Date(2026, 12, 1, 12, 0, 0, 0, time.UTC)
	healthyClass := "healthy"
	records := []domain.Inspection{
		newLocationMapInspection(user.ID, plant.ID, locations[0], "SUCCESS", &healthyClass, now.Add(-3*time.Hour)),
		newLocationMapInspection(user.ID, plant.ID, locations[0], "SUCCESS", &healthyClass, now.Add(-2*time.Hour)),
		newLocationMapInspection(user.ID, plant.ID, locations[0], "SUCCESS", &healthyClass, now.Add(-time.Hour)),
		newLocationMapInspection(user.ID, plant.ID, locations[1], "SUCCESS", &healthyClass, now),
		newLocationMapInspection(otherUser.ID, plant.ID, locations[2], "SUCCESS", &healthyClass, now),
	}
	for i := range records {
		if err := db.Create(&records[i]).Error; err != nil {
			t.Fatal(err)
		}
	}

	secret := strings.Repeat("h", 32)
	token, err := utils.GenerateAccessToken(user.ID, user.Email, user.Name, secret, time.Hour)
	if err != nil {
		t.Fatal(err)
	}
	handler := NewHandler(db, nil, nil, nil, secret)
	router := gin.New()
	router.GET("/api/v1/locations/:id/inspections", middleware.AuthMiddleware(secret), handler.LocationInspections)

	request := func(path string) *httptest.ResponseRecorder {
		req := httptest.NewRequest(http.MethodGet, path, nil)
		req.Header.Set("Authorization", "Bearer "+token)
		recorder := httptest.NewRecorder()
		router.ServeHTTP(recorder, req)
		return recorder
	}
	path := "/api/v1/locations/" + locations[0].ID.String() + "/inspections?limit=2&offset=0"
	firstPage := request(path)
	if firstPage.Code != http.StatusOK {
		t.Fatalf("first history page: %d %s", firstPage.Code, firstPage.Body.String())
	}
	var firstResponse struct {
		Inspections []InspectionItem `json:"inspections"`
		Total       int64            `json:"total"`
		Limit       int              `json:"limit"`
		Offset      int              `json:"offset"`
	}
	if err := json.Unmarshal(firstPage.Body.Bytes(), &firstResponse); err != nil {
		t.Fatal(err)
	}
	if firstResponse.Total != 3 || firstResponse.Limit != 2 || firstResponse.Offset != 0 ||
		len(firstResponse.Inspections) != 2 ||
		firstResponse.Inspections[0].InspectionID != records[2].ID ||
		firstResponse.Inspections[1].InspectionID != records[1].ID {
		t.Fatalf("unexpected first history page: %+v", firstResponse)
	}

	secondPage := request("/api/v1/locations/" + locations[0].ID.String() + "/inspections?limit=2&offset=2")
	var secondResponse struct {
		Inspections []InspectionItem `json:"inspections"`
		Total       int64            `json:"total"`
	}
	if secondPage.Code != http.StatusOK || json.Unmarshal(secondPage.Body.Bytes(), &secondResponse) != nil ||
		secondResponse.Total != 3 || len(secondResponse.Inspections) != 1 ||
		secondResponse.Inspections[0].InspectionID != records[0].ID {
		t.Fatalf("unexpected second history page: %d %s %+v", secondPage.Code, secondPage.Body.String(), secondResponse)
	}

	foreignLocation := request("/api/v1/locations/" + locations[2].ID.String() + "/inspections")
	if foreignLocation.Code != http.StatusNotFound ||
		!strings.Contains(foreignLocation.Body.String(), `"code":"LOCATION_NOT_FOUND"`) {
		t.Fatalf("foreign location: %d %s", foreignLocation.Code, foreignLocation.Body.String())
	}
}

func newLocationMapInspection(userID, plantID uuid.UUID, location domain.Location, status string, predictedClass *string, createdAt time.Time) domain.Inspection {
	confidence := 0.91
	locationID := location.ID
	var detections []domain.InspectionDetection
	if status != "UNCERTAIN" && predictedClass != nil {
		detections = []domain.InspectionDetection{
			{
				ClassName:  *predictedClass,
				Confidence: confidence,
				BBoxX1:     1,
				BBoxY1:     2,
				BBoxX2:     30,
				BBoxY2:     40,
			},
		}
	}
	return domain.Inspection{
		UserID:     userID,
		PlantID:    plantID,
		LocationID: &locationID,
		ImageURL:   uuid.NewString() + ".png",
		Status:     status,
		CreatedAt:  createdAt,
		Detections: detections,
	}
}
