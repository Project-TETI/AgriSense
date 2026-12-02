package inspection

import (
	"sort"
	"strings"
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

type DetectedDiseaseDTO struct {
	ClassName        string          `json:"class_name"`
	DisplayName      string          `json:"display_name"`
	Count            int             `json:"count"`
	MaxConfidence    float64         `json:"max_confidence"`
	CatalogAvailable bool            `json:"catalog_available"`
	DiseaseInfo      *DiseaseInfoDTO `json:"disease_info"`
}

type DetectionBoxDTO struct {
	ClassName   string  `json:"class_name"`
	DisplayName string  `json:"display_name"`
	Confidence  float64 `json:"confidence"`
	BBox        [4]int  `json:"bbox"`
}

type InspectionItem struct {
	InspectionID     uuid.UUID            `json:"inspection_id"`
	Plant            string               `json:"plant"`
	PlantDisplayName string               `json:"plant_display_name"`
	Status           string               `json:"status"`
	Condition        string               `json:"condition"`
	DetectedDiseases []DetectedDiseaseDTO `json:"detected_diseases"`
	Detections       []DetectionBoxDTO    `json:"detections"`
	IsBlurry         bool                 `json:"is_blurry"`
	BlurScore        *float64             `json:"blur_score,omitempty"`
	ImageURL         string               `json:"image_url"`
	LocationID       *uuid.UUID           `json:"location_id"`
	Latitude         *float64             `json:"latitude"`
	Longitude        *float64             `json:"longitude"`
	CreatedAt        time.Time            `json:"created_at"`
	Message          string               `json:"message,omitempty"`
	Metadata         map[string]any       `json:"metadata,omitempty"`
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

func formatFallbackClassName(className string) string {
	parts := strings.Split(strings.TrimSpace(className), "_")
	for i, p := range parts {
		if len(p) > 0 {
			parts[i] = strings.ToUpper(p[:1]) + p[1:]
		}
	}
	return strings.Join(parts, " ")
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
	boxes := make([]DetectionBoxDTO, 0, len(row.Detections))
	diseaseMap := make(map[string]*DetectedDiseaseDTO)

	for _, det := range row.Detections {
		displayName := formatFallbackClassName(det.ClassName)
		if det.ClassName == "healthy" {
			displayName = "Daun sehat"
		} else if det.Disease != nil && det.Disease.DisplayName != "" {
			displayName = det.Disease.DisplayName
		}

		boxes = append(boxes, DetectionBoxDTO{
			ClassName:   det.ClassName,
			DisplayName: displayName,
			Confidence:  det.Confidence,
			BBox:        [4]int{det.BBoxX1, det.BBoxY1, det.BBoxX2, det.BBoxY2},
		})

		if det.ClassName == "healthy" {
			continue
		}
		entry, exists := diseaseMap[det.ClassName]
		if !exists {
			catalogAvail := det.Disease != nil
			diseaseMap[det.ClassName] = &DetectedDiseaseDTO{
				ClassName:        det.ClassName,
				DisplayName:      displayName,
				Count:            1,
				MaxConfidence:    det.Confidence,
				CatalogAvailable: catalogAvail,
				DiseaseInfo:      toDiseaseInfoDTO(det.Disease),
			}
		} else {
			entry.Count++
			if det.Confidence > entry.MaxConfidence {
				entry.MaxConfidence = det.Confidence
			}
		}
	}

	sort.Slice(boxes, func(i, j int) bool {
		return boxes[i].Confidence > boxes[j].Confidence
	})

	detectedDiseases := make([]DetectedDiseaseDTO, 0, len(diseaseMap))
	for _, entry := range diseaseMap {
		detectedDiseases = append(detectedDiseases, *entry)
	}
	sort.Slice(detectedDiseases, func(i, j int) bool {
		if detectedDiseases[i].MaxConfidence == detectedDiseases[j].MaxConfidence {
			return detectedDiseases[i].ClassName < detectedDiseases[j].ClassName
		}
		return detectedDiseases[i].MaxConfidence > detectedDiseases[j].MaxConfidence
	})

	condition := "uncertain"
	if row.Status == "SUCCESS" {
		if len(detectedDiseases) > 0 {
			condition = "sick"
		} else {
			condition = "healthy"
		}
	}

	item := InspectionItem{
		InspectionID:     row.ID,
		Plant:            row.Plant.Name,
		PlantDisplayName: row.Plant.DisplayName,
		Status:           row.Status,
		Condition:        condition,
		DetectedDiseases: detectedDiseases,
		Detections:       boxes,
		IsBlurry:         row.IsBlurry,
		BlurScore:        row.BlurScore,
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
