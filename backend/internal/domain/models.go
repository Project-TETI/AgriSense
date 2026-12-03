package domain

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type User struct {
	ID              uuid.UUID       `gorm:"type:uuid;primaryKey" json:"id"`
	Email           string          `gorm:"type:varchar(255);uniqueIndex;not null" json:"email"`
	Name            string          `gorm:"type:varchar(255);not null" json:"name"`
	PasswordHash    string          `gorm:"type:text;not null" json:"-"`
	EmailVerifiedAt *time.Time      `gorm:"type:timestamp" json:"email_verified_at,omitempty"`
	CreatedAt       time.Time       `gorm:"not null" json:"created_at"`
	UpdatedAt       time.Time       `gorm:"not null" json:"updated_at"`
	RefreshTokens   []RefreshToken  `gorm:"foreignKey:UserID" json:"-"`
	OTPTokens       []EmailOTPToken `gorm:"foreignKey:UserID" json:"-"`
	Inspections     []Inspection    `gorm:"foreignKey:UserID" json:"-"`
	Locations       []Location      `gorm:"foreignKey:UserID" json:"-"`
}

func (u *User) BeforeCreate(tx *gorm.DB) (err error) {
	if u.ID == uuid.Nil {
		u.ID = uuid.New()
	}
	return
}

type RefreshToken struct {
	ID        uuid.UUID  `gorm:"type:uuid;primaryKey" json:"id"`
	UserID    uuid.UUID  `gorm:"type:uuid;not null;index" json:"user_id"`
	TokenHash string     `gorm:"type:text;not null;uniqueIndex" json:"-"`
	ExpiresAt time.Time  `gorm:"not null" json:"expires_at"`
	CreatedAt time.Time  `gorm:"not null" json:"created_at"`
	RevokedAt *time.Time `gorm:"type:timestamp" json:"revoked_at,omitempty"`
	User      User       `gorm:"foreignKey:UserID;constraint:OnDelete:CASCADE;" json:"-"`
}

func (rt *RefreshToken) BeforeCreate(tx *gorm.DB) (err error) {
	if rt.ID == uuid.Nil {
		rt.ID = uuid.New()
	}
	return
}

type EmailOTPToken struct {
	ID        uuid.UUID  `gorm:"type:uuid;primaryKey" json:"id"`
	UserID    uuid.UUID  `gorm:"type:uuid;not null;index" json:"user_id"`
	Purpose   string     `gorm:"type:varchar(32);not null;index" json:"purpose"`
	CodeHash  string     `gorm:"type:text;not null" json:"-"`
	Attempts  int        `gorm:"not null;default:0" json:"attempts"`
	ExpiresAt time.Time  `gorm:"not null" json:"expires_at"`
	UsedAt    *time.Time `gorm:"type:timestamp" json:"used_at,omitempty"`
	CreatedAt time.Time  `gorm:"not null" json:"created_at"`
	User      User       `gorm:"foreignKey:UserID;constraint:OnDelete:CASCADE;" json:"-"`
}

func (t *EmailOTPToken) BeforeCreate(tx *gorm.DB) (err error) {
	if t.ID == uuid.Nil {
		t.ID = uuid.New()
	}
	return
}

type Plant struct {
	ID          uuid.UUID    `gorm:"type:uuid;primaryKey" json:"id"`
	Name        string       `gorm:"type:varchar(100);uniqueIndex;not null" json:"name"`
	DisplayName string       `gorm:"type:varchar(100);not null" json:"display_name"`
	Description *string      `gorm:"type:text" json:"description,omitempty"`
	CreatedAt   time.Time    `gorm:"not null" json:"created_at"`
	Diseases    []Disease    `gorm:"foreignKey:PlantID" json:"diseases,omitempty"`
	Inspections []Inspection `gorm:"foreignKey:PlantID" json:"-"`
	Locations   []Location   `gorm:"foreignKey:PlantID" json:"-"`
}

func (p *Plant) BeforeCreate(tx *gorm.DB) (err error) {
	if p.ID == uuid.Nil {
		p.ID = uuid.New()
	}
	return
}

type Location struct {
	ID          uuid.UUID    `gorm:"type:uuid;primaryKey" json:"id"`
	UserID      uuid.UUID    `gorm:"type:uuid;not null;index:idx_locations_user_id" json:"-"`
	PlantID     uuid.UUID    `gorm:"type:uuid;not null;index:idx_locations_plant_id" json:"-"`
	Name        string       `gorm:"type:varchar(100);not null" json:"name"`
	Latitude    float64      `gorm:"not null;check:chk_locations_latitude_range,latitude >= -90 AND latitude <= 90" json:"latitude"`
	Longitude   float64      `gorm:"not null;check:chk_locations_longitude_range,longitude >= -180 AND longitude <= 180" json:"longitude"`
	CreatedAt   time.Time    `gorm:"not null" json:"created_at"`
	User        User         `gorm:"foreignKey:UserID;constraint:OnDelete:CASCADE;" json:"-"`
	Plant       Plant        `gorm:"foreignKey:PlantID;constraint:OnDelete:RESTRICT;" json:"-"`
	Inspections []Inspection `gorm:"foreignKey:LocationID" json:"-"`
}

func (l *Location) BeforeCreate(tx *gorm.DB) (err error) {
	if l.ID == uuid.Nil {
		l.ID = uuid.New()
	}
	return
}

type Disease struct {
	ID             uuid.UUID `gorm:"type:uuid;primaryKey" json:"id"`
	PlantID        uuid.UUID `gorm:"type:uuid;not null;index;uniqueIndex:idx_diseases_plant_class" json:"plant_id"`
	ClassName      string    `gorm:"type:varchar(150);not null;uniqueIndex:idx_diseases_plant_class" json:"class_name"`
	DisplayName    string    `gorm:"type:varchar(150);not null" json:"display_name"`
	Cause          string    `gorm:"type:text;not null" json:"cause"`
	Description    string    `gorm:"type:text;not null" json:"description"`
	Symptoms       *string   `gorm:"type:text" json:"symptoms"`
	Recommendation string    `gorm:"type:text;not null" json:"recommendation"`
	Plant          Plant     `gorm:"foreignKey:PlantID;constraint:OnDelete:CASCADE;" json:"plant,omitempty"`
}

func (d *Disease) BeforeCreate(tx *gorm.DB) (err error) {
	if d.ID == uuid.Nil {
		d.ID = uuid.New()
	}
	return
}

type Inspection struct {
	ID         uuid.UUID             `gorm:"type:uuid;primaryKey" json:"id"`
	UserID     uuid.UUID             `gorm:"type:uuid;not null;index" json:"user_id"`
	PlantID    uuid.UUID             `gorm:"type:uuid;not null;index" json:"plant_id"`
	LocationID *uuid.UUID            `gorm:"type:uuid;index:idx_inspections_location_id" json:"-"`
	ImageURL   string                `gorm:"type:text;not null" json:"image_url"`
	Status     string                `gorm:"type:varchar(50);not null;index" json:"status"`
	IsBlurry   bool                  `gorm:"not null;default:false" json:"is_blurry"`
	BlurScore  *float64              `gorm:"type:float" json:"blur_score,omitempty"`
	Latitude   *float64              `gorm:"type:double precision" json:"latitude,omitempty"`
	Longitude  *float64              `gorm:"type:double precision" json:"longitude,omitempty"`
	CreatedAt  time.Time             `gorm:"not null;index" json:"created_at"`
	User       User                  `gorm:"foreignKey:UserID;constraint:OnDelete:CASCADE;" json:"user,omitempty"`
	Plant      Plant                 `gorm:"foreignKey:PlantID;" json:"plant,omitempty"`
	Location   *Location             `gorm:"foreignKey:LocationID;constraint:OnDelete:SET NULL;" json:"-"`
	Detections []InspectionDetection `gorm:"foreignKey:InspectionID;constraint:OnDelete:CASCADE;" json:"detections,omitempty"`
}

type InspectionDetection struct {
	ID           uuid.UUID  `gorm:"type:uuid;primaryKey" json:"id"`
	InspectionID uuid.UUID  `gorm:"type:uuid;not null;index:idx_inspection_detections_inspection_id" json:"inspection_id"`
	DiseaseID    *uuid.UUID `gorm:"type:uuid;index" json:"disease_id,omitempty"`
	ClassName    string     `gorm:"type:varchar(150);not null;index:idx_inspection_detections_class_name" json:"class_name"`
	Confidence   float64    `gorm:"type:float;not null" json:"confidence"`
	BBoxX1       int        `gorm:"not null;default:0" json:"bbox_x1"`
	BBoxY1       int        `gorm:"not null;default:0" json:"bbox_y1"`
	BBoxX2       int        `gorm:"not null;default:0" json:"bbox_x2"`
	BBoxY2       int        `gorm:"not null;default:0" json:"bbox_y2"`
	Disease      *Disease   `gorm:"foreignKey:DiseaseID;" json:"disease,omitempty"`
}

func (d *InspectionDetection) BeforeCreate(tx *gorm.DB) (err error) {
	if d.ID == uuid.Nil {
		d.ID = uuid.New()
	}
	return
}

func (i *Inspection) BeforeCreate(tx *gorm.DB) (err error) {
	if i.ID == uuid.Nil {
		i.ID = uuid.New()
	}
	return
}
