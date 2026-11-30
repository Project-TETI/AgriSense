package repository

import (
	"context"
	"errors"

	"github.com/Project-TETI/AgriSense/backend/internal/domain"
	"gorm.io/gorm"
)

type DiseaseFilter struct {
	PlantID   string
	PlantName string
	Limit     int
}

type DiseaseRepository interface {
	FindAll(ctx context.Context, plantID string) ([]domain.Disease, error)
	FindFiltered(ctx context.Context, filter DiseaseFilter) ([]domain.Disease, error)
	FindByPlantAndClass(ctx context.Context, plantName, className string) (*domain.Disease, error)
}

type diseaseRepository struct {
	db *gorm.DB
}

func NewDiseaseRepository(db *gorm.DB) DiseaseRepository {
	return &diseaseRepository{db: db}
}

func (r *diseaseRepository) FindAll(ctx context.Context, plantID string) ([]domain.Disease, error) {
	return r.FindFiltered(ctx, DiseaseFilter{PlantID: plantID})
}

func (r *diseaseRepository) FindFiltered(ctx context.Context, filter DiseaseFilter) ([]domain.Disease, error) {
	var diseases []domain.Disease
	query := r.db.WithContext(ctx).Preload("Plant")
	if filter.PlantID != "" {
		query = query.Where("diseases.plant_id = ?", filter.PlantID)
	}
	if filter.PlantName != "" {
		query = query.Joins("JOIN plants ON plants.id = diseases.plant_id").Where("plants.name = ?", filter.PlantName)
	}
	query = query.Order("diseases.class_name").Order("diseases.id")
	if filter.Limit > 0 {
		query = query.Limit(filter.Limit)
	}
	err := query.Find(&diseases).Error
	return diseases, err
}

func (r *diseaseRepository) FindByPlantAndClass(ctx context.Context, plantName, className string) (*domain.Disease, error) {
	var disease domain.Disease
	err := r.db.WithContext(ctx).Preload("Plant").Joins("JOIN plants ON plants.id = diseases.plant_id").
		Where("plants.name = ? AND diseases.class_name = ?", plantName, className).First(&disease).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &disease, nil
}
