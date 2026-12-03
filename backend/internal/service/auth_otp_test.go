package service_test

import (
	"context"
	"errors"
	"regexp"
	"strings"
	"testing"
	"time"

	"github.com/Project-TETI/AgriSense/backend/internal/domain"
	"github.com/Project-TETI/AgriSense/backend/internal/repository"
	"github.com/Project-TETI/AgriSense/backend/internal/service"
	"github.com/google/uuid"
)

type memUserRepo struct {
	byEmail map[string]*domain.User
	byID    map[uuid.UUID]*domain.User
}

func newMemUserRepo() *memUserRepo {
	return &memUserRepo{byEmail: map[string]*domain.User{}, byID: map[uuid.UUID]*domain.User{}}
}

func (r *memUserRepo) Create(_ context.Context, u *domain.User) error {
	if _, ok := r.byEmail[u.Email]; ok {
		return domain.ErrEmailAlreadyRegistered
	}
	if u.ID == uuid.Nil {
		u.ID = uuid.New()
	}
	r.byEmail[u.Email] = u
	r.byID[u.ID] = u
	return nil
}

func (r *memUserRepo) FindByEmail(_ context.Context, email string) (*domain.User, error) {
	return r.byEmail[email], nil
}

func (r *memUserRepo) FindByID(_ context.Context, id uuid.UUID) (*domain.User, error) {
	return r.byID[id], nil
}

func (r *memUserRepo) MarkEmailVerified(_ context.Context, id uuid.UUID, t time.Time) error {
	if u := r.byID[id]; u != nil && u.EmailVerifiedAt == nil {
		u.EmailVerifiedAt = &t
	}
	return nil
}

func (r *memUserRepo) UpdatePasswordHash(_ context.Context, id uuid.UUID, h string) error {
	if u := r.byID[id]; u != nil {
		u.PasswordHash = h
	}
	return nil
}

type memRefreshRepo struct {
	revokedAll int
}

func (r *memRefreshRepo) Create(context.Context, *domain.RefreshToken) error { return nil }
func (r *memRefreshRepo) FindByTokenHash(context.Context, string) (*domain.RefreshToken, error) {
	return nil, nil
}
func (r *memRefreshRepo) FindByTokenHashForUpdate(context.Context, string) (*domain.RefreshToken, error) {
	return nil, nil
}
func (r *memRefreshRepo) Revoke(context.Context, uuid.UUID) (bool, error) { return true, nil }
func (r *memRefreshRepo) RevokeAllByUserID(context.Context, uuid.UUID) error {
	r.revokedAll++
	return nil
}

type memOTPRepo struct {
	tokens []*domain.EmailOTPToken
}

func (r *memOTPRepo) Create(_ context.Context, t *domain.EmailOTPToken) error {
	if t.ID == uuid.Nil {
		t.ID = uuid.New()
	}
	r.tokens = append(r.tokens, t)
	return nil
}

func (r *memOTPRepo) InvalidateActiveByUserAndPurpose(_ context.Context, uid uuid.UUID, purpose string) error {
	now := time.Now().UTC()
	for _, t := range r.tokens {
		if t.UserID == uid && t.Purpose == purpose && t.UsedAt == nil {
			t.UsedAt = &now
		}
	}
	return nil
}

func (r *memOTPRepo) FindLatestActive(_ context.Context, uid uuid.UUID, purpose string) (*domain.EmailOTPToken, error) {
	for i := len(r.tokens) - 1; i >= 0; i-- {
		t := r.tokens[i]
		if t.UserID == uid && t.Purpose == purpose && t.UsedAt == nil {
			return t, nil
		}
	}
	return nil, nil
}

func (r *memOTPRepo) IncrementAttempts(_ context.Context, id uuid.UUID) error {
	for _, t := range r.tokens {
		if t.ID == id {
			t.Attempts++
		}
	}
	return nil
}

func (r *memOTPRepo) MarkUsed(_ context.Context, id uuid.UUID, usedAt time.Time) error {
	for _, t := range r.tokens {
		if t.ID == id {
			t.UsedAt = &usedAt
		}
	}
	return nil
}

type fakeMailer struct {
	sent []struct{ to, subject, body string }
}

func (m *fakeMailer) Send(_ context.Context, to, subject, body string) error {
	m.sent = append(m.sent, struct{ to, subject, body string }{to, subject, body})
	return nil
}

var otpPattern = regexp.MustCompile(`\b\d{6}\b`)

func TestAuthEmailVerificationAndPasswordResetOTP(t *testing.T) {
	ctx := context.Background()
	users := newMemUserRepo()
	refresh := &memRefreshRepo{}
	otps := &memOTPRepo{}
	mailer := &fakeMailer{}
	svc := service.NewAuthServiceWithOTP(users, refresh, otps, nil, mailer, strings.Repeat("k", 32), 15*time.Minute, 24*time.Hour)

	// 1. Register sends OTP and requires verification before login.
	reg, err := svc.Register(ctx, domain.RegisterRequest{Name: "Petani", Email: "petani@example.com", Password: "password123"})
	if err != nil || !reg.VerificationRequired || len(mailer.sent) != 1 {
		t.Fatalf("register: reg=%+v err=%v sent=%d", reg, err, len(mailer.sent))
	}
	_, err = svc.Login(ctx, domain.LoginRequest{Email: "petani@example.com", Password: "password123"})
	if !errors.Is(err, domain.ErrEmailNotVerified) {
		t.Fatalf("expected ErrEmailNotVerified, got %v", err)
	}

	// 2. Wrong OTP fails; valid OTP verifies email and returns auth session.
	if _, err := svc.VerifyEmail(ctx, domain.VerifyEmailRequest{Email: "petani@example.com", Code: "000000"}); !errors.Is(err, domain.ErrInvalidOTP) {
		t.Fatalf("expected ErrInvalidOTP, got %v", err)
	}
	code := otpPattern.FindString(mailer.sent[0].body)
	session, err := svc.VerifyEmail(ctx, domain.VerifyEmailRequest{Email: "petani@example.com", Code: code})
	if err != nil || session.Response.AccessToken == "" {
		t.Fatalf("verify email: session=%+v err=%v", session, err)
	}
	if _, err := svc.Login(ctx, domain.LoginRequest{Email: "petani@example.com", Password: "password123"}); err != nil {
		t.Fatalf("login after verify: %v", err)
	}

	// 3. Forgot password ignores unknown email silently, sends OTP for existing email, and resets password + revokes sessions.
	if err := svc.ForgotPassword(ctx, domain.ForgotPasswordRequest{Email: "missing@example.com"}); err != nil {
		t.Fatalf("forgot missing: %v", err)
	}
	if len(mailer.sent) != 1 {
		t.Fatalf("expected no email for missing user, got %d", len(mailer.sent))
	}
	if err := svc.ForgotPassword(ctx, domain.ForgotPasswordRequest{Email: "petani@example.com"}); err != nil || len(mailer.sent) != 2 {
		t.Fatalf("forgot existing: err=%v sent=%d", err, len(mailer.sent))
	}
	resetCode := otpPattern.FindString(mailer.sent[1].body)
	if err := svc.ResetPassword(ctx, domain.ResetPasswordRequest{Email: "petani@example.com", Code: resetCode, NewPassword: "new-password123"}); err != nil {
		t.Fatalf("reset password: %v", err)
	}
	if refresh.revokedAll != 1 {
		t.Fatalf("expected refresh tokens revoked, got %d", refresh.revokedAll)
	}
	if _, err := svc.Login(ctx, domain.LoginRequest{Email: "petani@example.com", Password: "password123"}); !errors.Is(err, domain.ErrInvalidCredentials) {
		t.Fatalf("expected old password rejected, got %v", err)
	}
	if _, err := svc.Login(ctx, domain.LoginRequest{Email: "petani@example.com", Password: "new-password123"}); err != nil {
		t.Fatalf("expected new password accepted, got %v", err)
	}
	_ = repository.OTPPurposeEmailVerification
}
