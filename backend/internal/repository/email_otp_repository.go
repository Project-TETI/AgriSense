package repository

import (
	"context"
	"errors"
	"time"

	"github.com/Project-TETI/AgriSense/backend/internal/domain"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

const (
	OTPPurposeEmailVerification = "email_verification"
	OTPPurposePasswordReset     = "password_reset"
)

type EmailOTPRepository interface {
	Create(ctx context.Context, token *domain.EmailOTPToken) error
	InvalidateActiveByUserAndPurpose(ctx context.Context, userID uuid.UUID, purpose string) error
	FindLatestActive(ctx context.Context, userID uuid.UUID, purpose string) (*domain.EmailOTPToken, error)
	IncrementAttempts(ctx context.Context, id uuid.UUID) error
	MarkUsed(ctx context.Context, id uuid.UUID, usedAt time.Time) error
}

type emailOTPRepository struct {
	db *gorm.DB
}

func NewEmailOTPRepository(db *gorm.DB) EmailOTPRepository {
	return &emailOTPRepository{db: db}
}

func (r *emailOTPRepository) Create(ctx context.Context, token *domain.EmailOTPToken) error {
	return authDBError(r.db.WithContext(ctx).Create(token).Error)
}

func (r *emailOTPRepository) InvalidateActiveByUserAndPurpose(ctx context.Context, userID uuid.UUID, purpose string) error {
	now := time.Now().UTC()
	return authDBError(r.db.WithContext(ctx).Model(&domain.EmailOTPToken{}).
		Where("user_id = ? AND purpose = ? AND used_at IS NULL", userID, purpose).
		Update("used_at", &now).Error)
}

func (r *emailOTPRepository) FindLatestActive(ctx context.Context, userID uuid.UUID, purpose string) (*domain.EmailOTPToken, error) {
	var token domain.EmailOTPToken
	err := r.db.WithContext(ctx).
		Where("user_id = ? AND purpose = ? AND used_at IS NULL", userID, purpose).
		Order("created_at DESC").
		First(&token).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, authDBError(err)
	}
	return &token, nil
}

func (r *emailOTPRepository) IncrementAttempts(ctx context.Context, id uuid.UUID) error {
	return authDBError(r.db.WithContext(ctx).Model(&domain.EmailOTPToken{}).
		Where("id = ?", id).
		UpdateColumn("attempts", gorm.Expr("attempts + 1")).Error)
}

func (r *emailOTPRepository) MarkUsed(ctx context.Context, id uuid.UUID, usedAt time.Time) error {
	return authDBError(r.db.WithContext(ctx).Model(&domain.EmailOTPToken{}).
		Where("id = ? AND used_at IS NULL", id).
		Update("used_at", &usedAt).Error)
}
