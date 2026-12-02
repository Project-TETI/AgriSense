package inspection

import (
	"time"

	"github.com/Project-TETI/AgriSense/backend/internal/domain"
	"github.com/google/uuid"
)

type DiseaseInfoDTO struct {
	ClassName      string  `json:"class_name"`
	DisplayName    string  `json:"display_name"`
	Cause          string  `json:"cause"`
	Description    string  `json:"description"`
	Symptoms       *string `json:"symptoms"`
	Recommendation string  `json:"recommendation"`
}

type InspectionItem struct {
	InspectionID     uuid.UUID       `json:"inspection_id"`
	Plant            string          `json:"plant"`
	PlantDisplayName string          `json:"plant_display_name"`
	PredictedClass   string          `json:"predicted_class"`
	ConfidenceScore  float64         `json:"confidence_score"`
	Status           string          `json:"status"`
	DiseaseInfo      *DiseaseInfoDTO `json:"disease_info"`
	CatalogAvailable *bool           `json:"catalog_available"`
	ImageURL         string          `json:"image_url"`
	LocationID       *uuid.UUID      `json:"location_id"`
	Latitude         *float64        `json:"latitude"`
	Longitude        *float64        `json:"longitude"`
	CreatedAt        time.Time       `json:"created_at"`
	Message          string          `json:"message,omitempty"`
	Metadata         map[string]any  `json:"metadata,omitempty"`
}

type WeeklyActivityDTO struct {
	Date   string `json:"date"`
	DayKey string `json:"day_key"`
	Count  int64  `json:"count"`
}

type SummaryDTO struct {
	TotalInspections int64               `json:"total_inspections"`
	HealthyCount     int64               `json:"healthy_count"`
	NeedsActionCount int64               `json:"needs_action_count"`
	UncertainCount   int64               `json:"uncertain_count"`
	WeeklyActivity   []WeeklyActivityDTO `json:"weekly_activity"`
}

func toDiseaseInfoDTO(d *domain.Disease) *DiseaseInfoDTO {
	if d == nil {
		return nil
	}
	return &DiseaseInfoDTO{
		ClassName:      d.ClassName,
		DisplayName:    d.DisplayName,
		Cause:          d.Cause,
		Description:    d.Description,
		Symptoms:       d.Symptoms,
		Recommendation: d.Recommendation,
	}
}

func toInspectionItem(row domain.Inspection, jwtSecret string, now time.Time) InspectionItem {
	predictedClass := ""
	if row.PredictedClass != nil {
		predictedClass = *row.PredictedClass
	}
	confidence := 0.0
	if row.ConfidenceScore != nil {
		confidence = *row.ConfidenceScore
	}
	var catalogAvailable *bool
	if row.Status == "SUCCESS" && predictedClass != "healthy" {
		found := row.Disease != nil
		catalogAvailable = &found
	}
	item := InspectionItem{
		InspectionID:     row.ID,
		Plant:            row.Plant.Name,
		PlantDisplayName: row.Plant.DisplayName,
		PredictedClass:   predictedClass,
		ConfidenceScore:  confidence,
		Status:           row.Status,
		DiseaseInfo:      toDiseaseInfoDTO(row.Disease),
		CatalogAvailable: catalogAvailable,
		ImageURL:         signImageURL(row.ID, row.UserID, jwtSecret, now),
		LocationID:       row.LocationID,
		Latitude:         row.Latitude,
		Longitude:        row.Longitude,
		CreatedAt:        row.CreatedAt,
	}
	if row.Status == "UNCERTAIN" {
		item.Message = "Hasil kurang meyakinkan. Ambil foto ulang dengan pencahayaan dan fokus yang lebih baik."
	}
	return item
}
