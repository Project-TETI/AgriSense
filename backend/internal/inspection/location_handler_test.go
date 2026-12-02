package inspection

import (
	"bytes"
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

func TestLocationCreateAndListOwnership(t *testing.T) {
	gin.SetMode(gin.TestMode)
	db := isolatedDB(t)

	user := domain.User{Name: "Petani", Email: "lokasi-petani@example.com", PasswordHash: "x"}
	otherUser := domain.User{Name: "Petani Lain", Email: "lokasi-petani-lain@example.com", PasswordHash: "x"}
	plant := domain.Plant{Name: "tomato", DisplayName: "Tomat"}
	for _, item := range []any{&user, &otherUser, &plant} {
		if err := db.Create(item).Error; err != nil {
			t.Fatal(err)
		}
	}

	secret := strings.Repeat("l", 32)
	tokenFor := func(account domain.User) string {
		t.Helper()
		token, err := utils.GenerateAccessToken(account.ID, account.Email, account.Name, secret, time.Hour)
		if err != nil {
			t.Fatal(err)
		}
		return token
	}

	handler := NewLocationHandler(db)
	router := gin.New()
	router.POST("/api/v1/locations", middleware.AuthMiddleware(secret), handler.Create)
	router.GET("/api/v1/locations", middleware.AuthMiddleware(secret), handler.List)

	request := func(method, path, token, body string) *httptest.ResponseRecorder {
		recorder := httptest.NewRecorder()
		req := httptest.NewRequest(method, path, bytes.NewBufferString(body))
		if token != "" {
			req.Header.Set("Authorization", "Bearer "+token)
		}
		if method == http.MethodPost {
			req.Header.Set("Content-Type", "application/json")
		}
		router.ServeHTTP(recorder, req)
		return recorder
	}

	if got := request(http.MethodGet, "/api/v1/locations", "", ""); got.Code != http.StatusUnauthorized {
		t.Fatalf("unauthenticated list: got %d want %d", got.Code, http.StatusUnauthorized)
	}

	ownerToken := tokenFor(user)
	createBody := `{"name":"  Bedeng Utara  ","plant":"tomato","latitude":-7.77,"longitude":110.37,"user_id":"` + otherUser.ID.String() + `"}`
	created := request(http.MethodPost, "/api/v1/locations", ownerToken, createBody)
	if created.Code != http.StatusCreated {
		t.Fatalf("create location: status %d body %s", created.Code, created.Body.String())
	}
	var ownerResponse struct {
		Location LocationItem `json:"location"`
	}
	if err := json.Unmarshal(created.Body.Bytes(), &ownerResponse); err != nil {
		t.Fatal(err)
	}
	if ownerResponse.Location.ID == uuid.Nil ||
		ownerResponse.Location.Name != "Bedeng Utara" ||
		ownerResponse.Location.Plant != "tomato" ||
		ownerResponse.Location.PlantDisplayName != "Tomat" ||
		ownerResponse.Location.Latitude != -7.77 ||
		ownerResponse.Location.Longitude != 110.37 {
		t.Fatalf("unexpected created location: %+v", ownerResponse.Location)
	}

	var stored domain.Location
	if err := db.First(&stored, "id = ?", ownerResponse.Location.ID).Error; err != nil {
		t.Fatal(err)
	}
	if stored.UserID != user.ID || stored.PlantID != plant.ID {
		t.Fatalf("stored owner or plant does not match authenticated request: %+v", stored)
	}

	otherToken := tokenFor(otherUser)
	otherCreated := request(http.MethodPost, "/api/v1/locations", otherToken,
		`{"name":"Bedeng Selatan","plant":"tomato","latitude":-7.78,"longitude":110.38}`)
	if otherCreated.Code != http.StatusCreated {
		t.Fatalf("create other user's location: status %d body %s", otherCreated.Code, otherCreated.Body.String())
	}
	var otherResponse struct {
		Location LocationItem `json:"location"`
	}
	if err := json.Unmarshal(otherCreated.Body.Bytes(), &otherResponse); err != nil {
		t.Fatal(err)
	}

	for _, tc := range []struct {
		name         string
		token        string
		expectedID   uuid.UUID
		unexpectedID uuid.UUID
	}{
		{name: "owner sees own location only", token: ownerToken, expectedID: ownerResponse.Location.ID, unexpectedID: otherResponse.Location.ID},
		{name: "other user sees own location only", token: otherToken, expectedID: otherResponse.Location.ID, unexpectedID: ownerResponse.Location.ID},
	} {
		t.Run(tc.name, func(t *testing.T) {
			listed := request(http.MethodGet, "/api/v1/locations", tc.token, "")
			if listed.Code != http.StatusOK {
				t.Fatalf("list locations: status %d body %s", listed.Code, listed.Body.String())
			}
			var response struct {
				Locations []LocationItem `json:"locations"`
			}
			if err := json.Unmarshal(listed.Body.Bytes(), &response); err != nil {
				t.Fatal(err)
			}
			if len(response.Locations) != 1 || response.Locations[0].ID != tc.expectedID {
				t.Fatalf("unexpected owner-scoped locations: %+v", response.Locations)
			}
			for _, location := range response.Locations {
				if location.ID == tc.unexpectedID {
					t.Fatalf("location owned by another user was returned: %s", location.ID)
				}
			}
		})
	}
}

func TestLocationCreateValidation(t *testing.T) {
	gin.SetMode(gin.TestMode)
	db := isolatedDB(t)
	user := domain.User{Name: "Petani", Email: "validasi-lokasi@example.com", PasswordHash: "x"}
	plant := domain.Plant{Name: "tomato", DisplayName: "Tomat"}
	for _, item := range []any{&user, &plant} {
		if err := db.Create(item).Error; err != nil {
			t.Fatal(err)
		}
	}

	secret := strings.Repeat("v", 32)
	token, err := utils.GenerateAccessToken(user.ID, user.Email, user.Name, secret, time.Hour)
	if err != nil {
		t.Fatal(err)
	}
	router := gin.New()
	router.POST("/api/v1/locations", middleware.AuthMiddleware(secret), NewLocationHandler(db).Create)

	latitude, longitude := -7.77, 110.37
	validRequest := func(name, plantCode string, lat, lng *float64) string {
		body, err := json.Marshal(createLocationRequest{
			Name:      name,
			Plant:     plantCode,
			Latitude:  lat,
			Longitude: lng,
		})
		if err != nil {
			t.Fatal(err)
		}
		return string(body)
	}
	tooLongName := strings.Repeat("a", 101)
	invalidLatitude := 91.0
	invalidLongitude := 181.0

	for _, tc := range []struct {
		name string
		body string
	}{
		{name: "blank name", body: validRequest("  ", "tomato", &latitude, &longitude)},
		{name: "name too long", body: validRequest(tooLongName, "tomato", &latitude, &longitude)},
		{name: "invalid plant code", body: validRequest("Bedeng", "Tomato", &latitude, &longitude)},
		{name: "unknown plant", body: validRequest("Bedeng", "corn", &latitude, &longitude)},
		{name: "missing coordinates", body: validRequest("Bedeng", "tomato", nil, nil)},
		{name: "partial coordinates", body: validRequest("Bedeng", "tomato", &latitude, nil)},
		{name: "latitude out of range", body: validRequest("Bedeng", "tomato", &invalidLatitude, &longitude)},
		{name: "longitude out of range", body: validRequest("Bedeng", "tomato", &latitude, &invalidLongitude)},
	} {
		t.Run(tc.name, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodPost, "/api/v1/locations", strings.NewReader(tc.body))
			req.Header.Set("Authorization", "Bearer "+token)
			req.Header.Set("Content-Type", "application/json")
			recorder := httptest.NewRecorder()
			router.ServeHTTP(recorder, req)
			if recorder.Code != http.StatusBadRequest {
				t.Fatalf("invalid create: status %d body %s", recorder.Code, recorder.Body.String())
			}
		})
	}
}
