package inspection

import (
	"net/http"
	"time"

	"github.com/Project-TETI/AgriSense/backend/internal/middleware"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type LocationMapPointDTO struct {
	ID                 uuid.UUID `json:"id"`
	LatestInspectionID uuid.UUID `json:"latest_inspection_id"`
	Name               string    `json:"name"`
	Plant              string    `json:"plant"`
	Latitude           float64   `json:"latitude"`
	Longitude          float64   `json:"longitude"`
	Status             string    `json:"status"`
	PredictedClass     *string   `json:"predicted_class"`
	Confidence         *float64  `json:"confidence"`
	CreatedAt          time.Time `json:"created_at"`
	Condition          *string   `json:"condition"`
}

func deriveLocationCondition(status string, predictedClass *string) *string {
	if predictedClass == nil || !codePattern.MatchString(*predictedClass) {
		return nil
	}

	var condition string
	switch {
	case status == "SUCCESS" && *predictedClass == "healthy":
		condition = "healthy"
	case status == "SUCCESS" && *predictedClass != "unknown":
		condition = "sick"
	case status == "UNCERTAIN" && *predictedClass == "unknown":
		condition = "uncertain"
	default:
		return nil
	}
	return &condition
}

func (h *Handler) LocationMap(c *gin.Context) {
	userID, err := middleware.GetCurrentUserID(c)
	if err != nil {
		fail(c, http.StatusUnauthorized, "INVALID_ACCESS_TOKEN", "Token akses tidak valid")
		return
	}

	plantFilter, ok := singleQuery(c, "plant")
	if !ok || (plantFilter != "" && (len(plantFilter) > 100 || !codePattern.MatchString(plantFilter))) {
		fail(c, http.StatusBadRequest, "INVALID_INPUT", "Filter tanaman tidak valid")
		return
	}
	limitRaw, ok := singleQuery(c, "limit")
	if !ok {
		fail(c, http.StatusBadRequest, "INVALID_INPUT", "Parameter limit tidak valid")
		return
	}
	limit, ok := parseBoundedInt(limitRaw, 200, 1, 500)
	if !ok {
		fail(c, http.StatusBadRequest, "INVALID_INPUT", "Parameter limit tidak valid")
		return
	}
	bbox, ok := parseBoundingBox(c)
	if !ok {
		fail(c, http.StatusBadRequest, "INVALID_INPUT", "Parameter koordinat peta tidak valid")
		return
	}

	query := `
WITH ranked_inspections AS (
	SELECT
		locations.id AS id,
		inspections.id AS latest_inspection_id,
		locations.name AS name,
		plants.name AS plant,
		locations.latitude AS latitude,
		locations.longitude AS longitude,
		inspections.status AS status,
		inspections.predicted_class AS predicted_class,
		inspections.confidence_score AS confidence,
		inspections.created_at AS created_at,
		ROW_NUMBER() OVER (
			PARTITION BY locations.id
			ORDER BY inspections.created_at DESC, inspections.id DESC
		) AS latest_rank
	FROM locations
	JOIN plants ON plants.id = locations.plant_id
	JOIN inspections ON inspections.location_id = locations.id
		AND inspections.user_id = locations.user_id
	WHERE locations.user_id = ?
)
SELECT id, latest_inspection_id, name, plant, latitude, longitude,
	status, predicted_class, confidence, created_at
FROM ranked_inspections
WHERE latest_rank = 1`
	args := []interface{}{userID}

	if plantFilter != "" {
		query += " AND plant = ?"
		args = append(args, plantFilter)
	}
	if bbox.active {
		query += " AND latitude BETWEEN ? AND ? AND longitude BETWEEN ? AND ?"
		args = append(args, bbox.minLat, bbox.maxLat, bbox.minLng, bbox.maxLng)
	}
	query += " ORDER BY name ASC, id ASC LIMIT ?"
	args = append(args, limit)

	points := make([]LocationMapPointDTO, 0)
	if err := h.db.WithContext(c.Request.Context()).Raw(query, args...).Scan(&points).Error; err != nil {
		fail(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Data peta lokasi tidak dapat diambil")
		return
	}
	if points == nil {
		points = make([]LocationMapPointDTO, 0)
	}
	for i := range points {
		points[i].Condition = deriveLocationCondition(points[i].Status, points[i].PredictedClass)
	}

	c.JSON(http.StatusOK, gin.H{"points": points})
}
