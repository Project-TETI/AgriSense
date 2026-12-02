package inspection

import (
	"net/http"
	"time"

	"github.com/Project-TETI/AgriSense/backend/internal/domain"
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
	CreatedAt          time.Time `json:"created_at"`
	Condition          *string   `json:"condition"`
	DetectedClasses    []string  `json:"detected_classes"`
}

func deriveLocationCondition(status string, hasDisease bool) *string {
	var condition string
	switch {
	case status == "SUCCESS" && !hasDisease:
		condition = "healthy"
	case status == "SUCCESS" && hasDisease:
		condition = "sick"
	case status == "UNCERTAIN":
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
		inspections.created_at AS created_at,
		EXISTS (
			SELECT 1 FROM inspection_detections d
			WHERE d.inspection_id = inspections.id AND d.class_name <> 'healthy'
		) AS has_disease,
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
	status, created_at, has_disease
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

	type rawPoint struct {
		ID                 uuid.UUID
		LatestInspectionID uuid.UUID
		Name               string
		Plant              string
		Latitude           float64
		Longitude          float64
		Status             string
		CreatedAt          time.Time
		HasDisease         bool
	}
	rawPoints := make([]rawPoint, 0)
	if err := h.db.WithContext(c.Request.Context()).Raw(query, args...).Scan(&rawPoints).Error; err != nil {
		fail(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Data peta lokasi tidak dapat diambil")
		return
	}

	inspectionIDs := make([]uuid.UUID, 0, len(rawPoints))
	for _, rp := range rawPoints {
		if rp.HasDisease {
			inspectionIDs = append(inspectionIDs, rp.LatestInspectionID)
		}
	}

	classesByInspection := make(map[uuid.UUID][]string)
	if len(inspectionIDs) > 0 {
		var detRows []domain.InspectionDetection
		if err := h.db.WithContext(c.Request.Context()).
			Where("inspection_id IN ? AND class_name <> ?", inspectionIDs, "healthy").
			Order("confidence DESC, class_name ASC").
			Find(&detRows).Error; err == nil {
			seen := make(map[uuid.UUID]map[string]bool)
			for _, d := range detRows {
				if seen[d.InspectionID] == nil {
					seen[d.InspectionID] = make(map[string]bool)
				}
				if !seen[d.InspectionID][d.ClassName] {
					seen[d.InspectionID][d.ClassName] = true
					classesByInspection[d.InspectionID] = append(classesByInspection[d.InspectionID], d.ClassName)
				}
			}
		}
	}

	points := make([]LocationMapPointDTO, 0, len(rawPoints))
	for _, rp := range rawPoints {
		classes := classesByInspection[rp.LatestInspectionID]
		if classes == nil {
			classes = []string{}
		}
		points = append(points, LocationMapPointDTO{
			ID:                 rp.ID,
			LatestInspectionID: rp.LatestInspectionID,
			Name:               rp.Name,
			Plant:              rp.Plant,
			Latitude:           rp.Latitude,
			Longitude:          rp.Longitude,
			Status:             rp.Status,
			CreatedAt:          rp.CreatedAt,
			Condition:          deriveLocationCondition(rp.Status, rp.HasDisease),
			DetectedClasses:    classes,
		})
	}

	c.JSON(http.StatusOK, gin.H{"points": points})
}
