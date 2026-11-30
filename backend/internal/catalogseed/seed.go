package catalogseed

import (
	"encoding/json"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"regexp"
	"strings"

	"github.com/Project-TETI/AgriSense/backend/internal/domain"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type Disease struct {
	ClassName      string  `json:"class_name"`
	DisplayName    string  `json:"display_name"`
	Cause          string  `json:"cause"`
	Description    string  `json:"description"`
	Symptoms       *string `json:"symptoms"`
	Recommendation string  `json:"recommendation"`
}

type Plant struct {
	Name        string    `json:"name"`
	DisplayName string    `json:"display_name"`
	Description *string   `json:"description"`
	Diseases    []Disease `json:"diseases"`
}

var identifier = regexp.MustCompile(`^[a-z0-9]+(_[a-z0-9]+)*$`)

func Load(dir string) ([]Plant, error) {
	files, err := filepath.Glob(filepath.Join(dir, "*.json"))
	if err != nil || len(files) == 0 {
		return nil, fmt.Errorf("no catalog JSON files found in %s", dir)
	}
	plants := make([]Plant, 0, len(files))
	seen := make(map[string]bool)
	for _, name := range files {
		file, err := os.Open(name)
		if err != nil {
			return nil, fmt.Errorf("open %s: %w", name, err)
		}
		var plant Plant
		decoder := json.NewDecoder(file)
		decoder.DisallowUnknownFields()
		err = decoder.Decode(&plant)
		if err == nil {
			var extra any
			if err = decoder.Decode(&extra); err == io.EOF {
				err = nil
			} else if err == nil {
				err = fmt.Errorf("multiple JSON values")
			}
		}
		closeErr := file.Close()
		if err != nil {
			return nil, fmt.Errorf("decode %s: %w", name, err)
		}
		if closeErr != nil {
			return nil, fmt.Errorf("close %s: %w", name, closeErr)
		}
		if len(plant.Name) > 100 || !identifier.MatchString(plant.Name) || !required(plant.DisplayName, 100) || seen[plant.Name] {
			return nil, fmt.Errorf("invalid or duplicate plant in %s", name)
		}
		seen[plant.Name] = true
		classes := make(map[string]bool)
		for _, disease := range plant.Diseases {
			if len(disease.ClassName) > 150 || !identifier.MatchString(disease.ClassName) || classes[disease.ClassName] ||
				!required(disease.DisplayName, 150) || !required(disease.Cause, 0) || !required(disease.Description, 0) || !required(disease.Recommendation, 0) {
				return nil, fmt.Errorf("invalid or duplicate disease in %s", name)
			}
			classes[disease.ClassName] = true
		}
		plants = append(plants, plant)
	}
	return plants, nil
}

func required(value string, max int) bool {
	return strings.TrimSpace(value) != "" && (max == 0 || len([]rune(value)) <= max)
}

type Counts struct {
	PlantsCreated, PlantsUpdated, PlantsSkipped       int64
	DiseasesCreated, DiseasesUpdated, DiseasesSkipped int64
}

type Options struct {
	UpdateExisting bool
}

func Apply(db *gorm.DB, plants []Plant) (Counts, error) {
	return ApplyWithOptions(db, plants, Options{})
}

func ApplyWithOptions(db *gorm.DB, plants []Plant, opts Options) (Counts, error) {
	var counts Counts
	err := db.Transaction(func(tx *gorm.DB) error {
		for _, input := range plants {
			plant := domain.Plant{Name: input.Name, DisplayName: input.DisplayName, Description: input.Description}
			var existingPlant domain.Plant
			err := tx.Where("name = ?", input.Name).First(&existingPlant).Error
			if err != nil && err != gorm.ErrRecordNotFound {
				return err
			}
			if err == gorm.ErrRecordNotFound {
				if err := tx.Omit(clause.Associations).Create(&plant).Error; err != nil {
					return err
				}
				counts.PlantsCreated++
			} else if opts.UpdateExisting {
				if err := tx.Model(&existingPlant).Updates(map[string]any{
					"display_name": input.DisplayName,
					"description":  input.Description,
				}).Error; err != nil {
					return err
				}
				plant = existingPlant
				counts.PlantsUpdated++
			} else {
				plant = existingPlant
				counts.PlantsSkipped++
			}

			for _, item := range input.Diseases {
				var existingDisease domain.Disease
				err := tx.Where("plant_id = ? AND class_name = ?", plant.ID, item.ClassName).First(&existingDisease).Error
				if err != nil && err != gorm.ErrRecordNotFound {
					return err
				}
				if err == gorm.ErrRecordNotFound {
					disease := domain.Disease{
						PlantID:        plant.ID,
						ClassName:      item.ClassName,
						DisplayName:    item.DisplayName,
						Cause:          item.Cause,
						Description:    item.Description,
						Symptoms:       item.Symptoms,
						Recommendation: item.Recommendation,
					}
					if err := tx.Omit(clause.Associations).Create(&disease).Error; err != nil {
						return err
					}
					counts.DiseasesCreated++
				} else if opts.UpdateExisting {
					if err := tx.Model(&existingDisease).Updates(map[string]any{
						"display_name":   item.DisplayName,
						"cause":          item.Cause,
						"description":    item.Description,
						"symptoms":       item.Symptoms,
						"recommendation": item.Recommendation,
					}).Error; err != nil {
						return err
					}
					counts.DiseasesUpdated++
				} else {
					counts.DiseasesSkipped++
				}
			}
		}
		return nil
	})
	if err != nil {
		return Counts{}, err
	}
	return counts, nil
}
