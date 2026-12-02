package inspection

import (
	"math"
	"net/http"
	"strconv"
	"time"

	"github.com/Project-TETI/AgriSense/backend/internal/domain"
	"github.com/Project-TETI/AgriSense/backend/internal/middleware"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type MapPointDTO struct {
	ID                  uuid.UUID `json:"id"`
	Plant               string    `json:"plant"`
	PlantDisplayName    string    `json:"plant_display_name"`
	DetectedClasses     []string  `json:"detected_classes"`
	DiseaseDisplayNames []string  `json:"disease_display_names"`
	Latitude            float64   `json:"latitude"`
	Longitude           float64   `json:"longitude"`
	CreatedAt           time.Time `json:"created_at"`
}

func parseFiniteCoord(raw string, min, max float64) (float64, bool) {
	if raw == "" {
		return 0, false
	}
	v, err := strconv.ParseFloat(raw, 64)
	if err != nil || math.IsNaN(v) || math.IsInf(v, 0) || v < min || v > max {
		return 0, false
	}
	return v, true
}

func parseOptionalCoordinates(values map[string][]string) (lat, lng *float64, code, message string) {
	for key := range values {
		if key != "plant" && key != "latitude" && key != "longitude" && key != "location_id" {
			return nil, nil, "INVALID_INPUT", "Formulir tidak valid"
		}
	}
	latVals, hasLat := values["latitude"]
	lngVals, hasLng := values["longitude"]
	if !hasLat && !hasLng {
		return nil, nil, "", ""
	}
	if !hasLat || !hasLng || len(latVals) != 1 || len(lngVals) != 1 {
		return nil, nil, "INVALID_COORDINATES", "Koordinat lokasi tidak valid"
	}
	latVal, okLat := parseFiniteCoord(latVals[0], -90, 90)
	lngVal, okLng := parseFiniteCoord(lngVals[0], -180, 180)
	if !okLat || !okLng {
		return nil, nil, "INVALID_COORDINATES", "Koordinat lokasi tidak valid"
	}
	return &latVal, &lngVal, "", ""
}

func roundCoord(v float64) float64 {
	return math.Round(v*1000) / 1000
}

type boundingBox struct {
	active bool
	minLat float64
	maxLat float64
	minLng float64
	maxLng float64
}

func parseBoundingBox(c *gin.Context) (boundingBox, bool) {
	keys := []string{"min_lat", "max_lat", "min_lng", "max_lng"}
	raws := make([]string, len(keys))
	present := 0
	for i, key := range keys {
		val, ok := singleQuery(c, key)
		if !ok {
			return boundingBox{}, false
		}
		if val != "" {
			present++
		}
		raws[i] = val
	}
	if present == 0 {
		return boundingBox{}, true
	}
	if present != len(keys) {
		return boundingBox{}, false
	}
	minLat, ok1 := parseFiniteCoord(raws[0], -90, 90)
	maxLat, ok2 := parseFiniteCoord(raws[1], -90, 90)
	minLng, ok3 := parseFiniteCoord(raws[2], -180, 180)
	maxLng, ok4 := parseFiniteCoord(raws[3], -180, 180)
	if !ok1 || !ok2 || !ok3 || !ok4 || minLat > maxLat || minLng > maxLng {
		return boundingBox{}, false
	}
	return boundingBox{
		active: true,
		minLat: minLat,
		maxLat: maxLat,
		minLng: minLng,
		maxLng: maxLng,
	}, true
}

func (h *Handler) Map(c *gin.Context) {
	userID, err := middleware.GetCurrentUserID(c)
	if err != nil {
		fail(c, 401, "INVALID_ACCESS_TOKEN", "Token akses tidak valid")
		return
	}

	plantFilter, ok := singleQuery(c, "plant")
	if !ok || (plantFilter != "" && (len(plantFilter) > 100 || !codePattern.MatchString(plantFilter))) {
		fail(c, 400, "INVALID_INPUT", "Filter tanaman tidak valid")
		return
	}
	classFilter, ok := singleQuery(c, "class_name")
	if !ok || (classFilter != "" && (len(classFilter) > 150 || !codePattern.MatchString(classFilter) || classFilter == "healthy" || classFilter == "unknown")) {
		fail(c, 400, "INVALID_INPUT", "Filter kelas penyakit tidak valid")
		return
	}
	daysRaw, ok := singleQuery(c, "days")
	if !ok {
		fail(c, 400, "INVALID_INPUT", "Parameter days tidak valid")
		return
	}
	days, ok := parseBoundedInt(daysRaw, 30, 1, 365)
	if !ok {
		fail(c, 400, "INVALID_INPUT", "Parameter days tidak valid")
		return
	}
	limitRaw, ok := singleQuery(c, "limit")
	if !ok {
		fail(c, 400, "INVALID_INPUT", "Parameter limit tidak valid")
		return
	}
	limit, ok := parseBoundedInt(limitRaw, 200, 1, 500)
	if !ok {
		fail(c, 400, "INVALID_INPUT", "Parameter limit tidak valid")
		return
	}
	bbox, ok := parseBoundingBox(c)
	if !ok {
		fail(c, 400, "INVALID_INPUT", "Parameter koordinat peta tidak valid")
		return
	}

	since := h.now().AddDate(0, 0, -days).UTC()
	query := h.db.WithContext(c.Request.Context()).Model(&domain.Inspection{}).
		Joins("JOIN plants ON plants.id = inspections.plant_id").
		Preload("Plant").Preload("Detections.Disease").
		Where("inspections.user_id = ?", userID).
		Where("inspections.status = ? AND inspections.latitude IS NOT NULL AND inspections.longitude IS NOT NULL AND inspections.created_at >= ?", "SUCCESS", since).
		Where("EXISTS (SELECT 1 FROM inspection_detections d WHERE d.inspection_id = inspections.id AND d.class_name <> ?)", "healthy")

	if plantFilter != "" {
		query = query.Where("plants.name = ?", plantFilter)
	}
	if classFilter != "" {
		query = query.Where("EXISTS (SELECT 1 FROM inspection_detections d WHERE d.inspection_id = inspections.id AND d.class_name = ?)", classFilter)
	}
	if bbox.active {
		query = query.Where("inspections.latitude BETWEEN ? AND ? AND inspections.longitude BETWEEN ? AND ?",
			bbox.minLat, bbox.maxLat, bbox.minLng, bbox.maxLng)
	}

	var rows []domain.Inspection
	if err := query.Order("inspections.created_at DESC, inspections.id DESC").Limit(limit).Find(&rows).Error; err != nil {
		fail(c, 500, "INTERNAL_ERROR", "Terjadi kesalahan internal")
		return
	}

	points := make([]MapPointDTO, 0, len(rows))
	for _, row := range rows {
		if row.Latitude == nil || row.Longitude == nil {
			continue
		}
		item := toInspectionItem(row, h.jwtSecret, h.now())
		if len(item.DetectedDiseases) == 0 {
			continue
		}
		classes := make([]string, 0, len(item.DetectedDiseases))
		names := make([]string, 0, len(item.DetectedDiseases))
		for _, dd := range item.DetectedDiseases {
			classes = append(classes, dd.ClassName)
			names = append(names, dd.DisplayName)
		}
		points = append(points, MapPointDTO{
			ID:                  row.ID,
			Plant:               row.Plant.Name,
			PlantDisplayName:    row.Plant.DisplayName,
			DetectedClasses:     classes,
			DiseaseDisplayNames: names,
			Latitude:            roundCoord(*row.Latitude),
			Longitude:           roundCoord(*row.Longitude),
			CreatedAt:           row.CreatedAt,
		})
	}

	c.JSON(http.StatusOK, gin.H{"points": points})
}
