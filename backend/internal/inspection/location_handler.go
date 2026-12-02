package inspection

import (
	"errors"
	"math"
	"net/http"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/Project-TETI/AgriSense/backend/internal/domain"
	"github.com/Project-TETI/AgriSense/backend/internal/middleware"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

type LocationHandler struct {
	db *gorm.DB
}

func NewLocationHandler(db *gorm.DB) *LocationHandler {
	return &LocationHandler{db: db}
}

type createLocationRequest struct {
	Name      string   `json:"name"`
	Plant     string   `json:"plant"`
	Latitude  *float64 `json:"latitude"`
	Longitude *float64 `json:"longitude"`
}

type LocationItem struct {
	ID               uuid.UUID `json:"id"`
	Name             string    `json:"name"`
	Plant            string    `json:"plant"`
	PlantDisplayName string    `json:"plant_display_name"`
	Latitude         float64   `json:"latitude"`
	Longitude        float64   `json:"longitude"`
	CreatedAt        time.Time `json:"created_at"`
}

func toLocationItem(location domain.Location) LocationItem {
	return LocationItem{
		ID:               location.ID,
		Name:             location.Name,
		Plant:            location.Plant.Name,
		PlantDisplayName: location.Plant.DisplayName,
		Latitude:         location.Latitude,
		Longitude:        location.Longitude,
		CreatedAt:        location.CreatedAt,
	}
}

func validLocationCoordinates(latitude, longitude *float64) bool {
	if latitude == nil || longitude == nil {
		return false
	}
	return !math.IsNaN(*latitude) && !math.IsInf(*latitude, 0) &&
		*latitude >= -90 && *latitude <= 90 &&
		!math.IsNaN(*longitude) && !math.IsInf(*longitude, 0) &&
		*longitude >= -180 && *longitude <= 180
}

func (h *LocationHandler) Create(c *gin.Context) {
	userID, err := middleware.GetCurrentUserID(c)
	if err != nil {
		fail(c, http.StatusUnauthorized, "INVALID_ACCESS_TOKEN", "Token akses tidak valid")
		return
	}

	var request createLocationRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		fail(c, http.StatusBadRequest, "INVALID_INPUT", "Data lokasi tidak valid")
		return
	}

	name := strings.TrimSpace(request.Name)
	if name == "" || utf8.RuneCountInString(name) > 100 {
		fail(c, http.StatusBadRequest, "INVALID_INPUT", "Nama lokasi tidak valid")
		return
	}
	if len(request.Plant) > 100 || !codePattern.MatchString(request.Plant) {
		fail(c, http.StatusBadRequest, "INVALID_INPUT", "Kode tanaman tidak valid")
		return
	}
	if !validLocationCoordinates(request.Latitude, request.Longitude) {
		fail(c, http.StatusBadRequest, "INVALID_COORDINATES", "Koordinat lokasi tidak valid")
		return
	}

	var plant domain.Plant
	err = h.db.WithContext(c.Request.Context()).Where("name = ?", request.Plant).First(&plant).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		fail(c, http.StatusBadRequest, "INVALID_PLANT", "Tanaman tidak ditemukan")
		return
	}
	if err != nil {
		fail(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Terjadi kesalahan internal")
		return
	}

	location := domain.Location{
		UserID:    userID,
		PlantID:   plant.ID,
		Name:      name,
		Latitude:  *request.Latitude,
		Longitude: *request.Longitude,
		Plant:     plant,
	}
	if err := h.db.WithContext(c.Request.Context()).Omit("User", "Plant", "Inspections").Create(&location).Error; err != nil {
		fail(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Lokasi tidak dapat disimpan")
		return
	}

	c.JSON(http.StatusCreated, gin.H{"location": toLocationItem(location)})
}

func (h *LocationHandler) List(c *gin.Context) {
	userID, err := middleware.GetCurrentUserID(c)
	if err != nil {
		fail(c, http.StatusUnauthorized, "INVALID_ACCESS_TOKEN", "Token akses tidak valid")
		return
	}

	var locations []domain.Location
	if err := h.db.WithContext(c.Request.Context()).
		Where("user_id = ?", userID).
		Preload("Plant").
		Order("created_at DESC").
		Order("id DESC").
		Find(&locations).Error; err != nil {
		fail(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Daftar lokasi tidak dapat diambil")
		return
	}

	items := make([]LocationItem, 0, len(locations))
	for _, location := range locations {
		items = append(items, toLocationItem(location))
	}
	c.JSON(http.StatusOK, gin.H{"locations": items})
}
