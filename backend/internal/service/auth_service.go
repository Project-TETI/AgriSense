package service

import (
	"context"
	"crypto/rand"
	"crypto/subtle"
	"encoding/hex"
	"fmt"
	"math/big"
	"strings"
	"time"

	"github.com/Project-TETI/AgriSense/backend/internal/domain"
	"github.com/Project-TETI/AgriSense/backend/internal/repository"
	"github.com/Project-TETI/AgriSense/backend/internal/utils"
	"github.com/google/uuid"
)

const (
	otpTTL         = 15 * time.Minute
	otpMaxAttempts = 5
)

type AuthService interface {
	Register(context.Context, domain.RegisterRequest) (*domain.AuthSession, error)
	VerifyEmail(context.Context, domain.VerifyEmailRequest) (*domain.AuthSession, error)
	ResendVerification(context.Context, domain.ResendVerificationRequest) error
	ForgotPassword(context.Context, domain.ForgotPasswordRequest) error
	ResetPassword(context.Context, domain.ResetPasswordRequest) error
	Login(context.Context, domain.LoginRequest) (*domain.AuthSession, error)
	RefreshToken(context.Context, string) (*domain.AuthSession, error)
	Logout(context.Context, string) error
	GetProfile(context.Context, uuid.UUID) (*domain.UserResponse, error)
}

type authService struct {
	userRepo         repository.UserRepository
	refreshTokenRepo repository.RefreshTokenRepository
	otpRepo          repository.EmailOTPRepository
	transaction      repository.AuthTransaction
	mailer           utils.EmailSender
	jwtSecret        string
	accessDuration   time.Duration
	refreshDuration  time.Duration
}

func NewAuthService(
	userRepo repository.UserRepository,
	refreshTokenRepo repository.RefreshTokenRepository,
	transaction repository.AuthTransaction,
	jwtSecret string,
	accessDuration time.Duration,
	refreshDuration time.Duration,
) AuthService {
	return &authService{
		userRepo: userRepo, refreshTokenRepo: refreshTokenRepo, transaction: transaction,
		jwtSecret: jwtSecret, accessDuration: accessDuration, refreshDuration: refreshDuration,
	}
}

func NewAuthServiceWithOTP(
	userRepo repository.UserRepository,
	refreshTokenRepo repository.RefreshTokenRepository,
	otpRepo repository.EmailOTPRepository,
	transaction repository.AuthTransaction,
	mailer utils.EmailSender,
	jwtSecret string,
	accessDuration time.Duration,
	refreshDuration time.Duration,
) AuthService {
	return &authService{
		userRepo: userRepo, refreshTokenRepo: refreshTokenRepo, otpRepo: otpRepo,
		transaction: transaction, mailer: mailer,
		jwtSecret: jwtSecret, accessDuration: accessDuration, refreshDuration: refreshDuration,
	}
}

func (s *authService) Register(ctx context.Context, req domain.RegisterRequest) (*domain.AuthSession, error) {
	if len(req.Password) > 72 {
		return nil, domain.ErrInvalidInput
	}
	existingUser, err := s.userRepo.FindByEmail(ctx, req.Email)
	if err != nil {
		return nil, fmt.Errorf("find registration email: %w", err)
	}
	if existingUser != nil {
		return nil, domain.ErrEmailAlreadyRegistered
	}
	// Hashing is deliberately outside the transaction to avoid holding locks during bcrypt.
	passwordHash, err := utils.HashPassword(req.Password)
	if err != nil {
		return nil, fmt.Errorf("hash registration password: %w", err)
	}
	now := time.Now().UTC()
	user := domain.User{Name: req.Name, Email: req.Email, PasswordHash: passwordHash}
	if s.otpRepo == nil {
		user.EmailVerifiedAt = &now
		var session *domain.AuthSession
		err = s.transaction.Run(ctx, func(users repository.UserRepository, tokens repository.RefreshTokenRepository) error {
			if err := users.Create(ctx, &user); err != nil {
				return err
			}
			var err error
			session, err = s.generateAuthSession(ctx, tokens, &user, now.Add(s.refreshDuration))
			return err
		})
		if err != nil {
			return nil, fmt.Errorf("register session: %w", err)
		}
		return session, nil
	}

	if err := s.userRepo.Create(ctx, &user); err != nil {
		return nil, fmt.Errorf("create user: %w", err)
	}
	if err := s.issueAndSendOTP(ctx, &user, repository.OTPPurposeEmailVerification,
		"Kode Verifikasi Email AgriSense",
		"Gunakan kode berikut untuk memverifikasi alamat email akun AgriSense Anda:"); err != nil {
		return nil, err
	}
	return &domain.AuthSession{
		VerificationRequired: true,
		Response: domain.AuthResponse{
			User: domain.UserResponse{ID: user.ID, Name: user.Name, Email: user.Email, CreatedAt: user.CreatedAt},
		},
	}, nil
}

func (s *authService) VerifyEmail(ctx context.Context, req domain.VerifyEmailRequest) (*domain.AuthSession, error) {
	if s.otpRepo == nil {
		return nil, domain.ErrAuthUnavailable
	}
	user, err := s.userRepo.FindByEmail(ctx, req.Email)
	if err != nil {
		return nil, fmt.Errorf("find verify user: %w", err)
	}
	if user == nil {
		return nil, domain.ErrInvalidOTP
	}
	if err := s.verifyOTPCode(ctx, user.ID, repository.OTPPurposeEmailVerification, req.Code); err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	if err := s.userRepo.MarkEmailVerified(ctx, user.ID, now); err != nil {
		return nil, fmt.Errorf("mark email verified: %w", err)
	}
	user.EmailVerifiedAt = &now
	return s.generateAuthSession(ctx, s.refreshTokenRepo, user, now.Add(s.refreshDuration))
}

func (s *authService) ResendVerification(ctx context.Context, req domain.ResendVerificationRequest) error {
	if s.otpRepo == nil {
		return nil
	}
	user, err := s.userRepo.FindByEmail(ctx, req.Email)
	if err != nil {
		return fmt.Errorf("find resend user: %w", err)
	}
	if user == nil || user.EmailVerifiedAt != nil {
		return nil
	}
	return s.issueAndSendOTP(ctx, user, repository.OTPPurposeEmailVerification,
		"Kode Verifikasi Email AgriSense",
		"Gunakan kode berikut untuk memverifikasi alamat email akun AgriSense Anda:")
}

func (s *authService) ForgotPassword(ctx context.Context, req domain.ForgotPasswordRequest) error {
	if s.otpRepo == nil {
		return nil
	}
	user, err := s.userRepo.FindByEmail(ctx, req.Email)
	if err != nil {
		return fmt.Errorf("find forgot-password user: %w", err)
	}
	if user == nil {
		return nil
	}
	return s.issueAndSendOTP(ctx, user, repository.OTPPurposePasswordReset,
		"Kode Reset Kata Sandi AgriSense",
		"Gunakan kode berikut untuk mengatur ulang kata sandi akun AgriSense Anda:")
}

func (s *authService) ResetPassword(ctx context.Context, req domain.ResetPasswordRequest) error {
	if s.otpRepo == nil {
		return domain.ErrAuthUnavailable
	}
	if len(req.NewPassword) > 72 {
		return domain.ErrInvalidInput
	}
	user, err := s.userRepo.FindByEmail(ctx, req.Email)
	if err != nil {
		return fmt.Errorf("find reset-password user: %w", err)
	}
	if user == nil {
		return domain.ErrInvalidOTP
	}
	if err := s.verifyOTPCode(ctx, user.ID, repository.OTPPurposePasswordReset, req.Code); err != nil {
		return err
	}
	passwordHash, err := utils.HashPassword(req.NewPassword)
	if err != nil {
		return fmt.Errorf("hash reset password: %w", err)
	}
	if err := s.userRepo.UpdatePasswordHash(ctx, user.ID, passwordHash); err != nil {
		return fmt.Errorf("update password hash: %w", err)
	}
	if user.EmailVerifiedAt == nil {
		_ = s.userRepo.MarkEmailVerified(ctx, user.ID, time.Now().UTC())
	}
	if err := s.refreshTokenRepo.RevokeAllByUserID(ctx, user.ID); err != nil {
		return fmt.Errorf("revoke user sessions: %w", err)
	}
	return nil
}

func (s *authService) issueAndSendOTP(ctx context.Context, user *domain.User, purpose, subject, intro string) error {
	n, err := rand.Int(rand.Reader, big.NewInt(1000000))
	if err != nil {
		return fmt.Errorf("generate otp: %w", err)
	}
	code := fmt.Sprintf("%06d", n.Int64())
	if err := s.otpRepo.InvalidateActiveByUserAndPurpose(ctx, user.ID, purpose); err != nil {
		return fmt.Errorf("invalidate old otp: %w", err)
	}
	now := time.Now().UTC()
	otp := domain.EmailOTPToken{
		UserID:    user.ID,
		Purpose:   purpose,
		CodeHash:  utils.HashToken(code),
		ExpiresAt: now.Add(otpTTL),
		CreatedAt: now,
	}
	if err := s.otpRepo.Create(ctx, &otp); err != nil {
		return fmt.Errorf("save otp: %w", err)
	}
	if s.mailer != nil {
		body := fmt.Sprintf("Halo %s,\n\n%s\n\n%s\n\nKode ini berlaku selama 15 menit. Abaikan email ini jika Anda tidak merasa meminta kode ini.\n", user.Name, intro, code)
		if err := s.mailer.Send(ctx, user.Email, subject, body); err != nil {
			return fmt.Errorf("send otp email: %w", err)
		}
	}
	return nil
}

func (s *authService) verifyOTPCode(ctx context.Context, userID uuid.UUID, purpose, rawCode string) error {
	code := strings.TrimSpace(rawCode)
	if len(code) != 6 {
		return domain.ErrInvalidOTP
	}
	token, err := s.otpRepo.FindLatestActive(ctx, userID, purpose)
	if err != nil {
		return fmt.Errorf("find otp: %w", err)
	}
	now := time.Now().UTC()
	if token == nil || token.UsedAt != nil || !token.ExpiresAt.After(now) || token.Attempts >= otpMaxAttempts {
		return domain.ErrInvalidOTP
	}
	if subtle.ConstantTimeCompare([]byte(utils.HashToken(code)), []byte(token.CodeHash)) != 1 {
		_ = s.otpRepo.IncrementAttempts(ctx, token.ID)
		return domain.ErrInvalidOTP
	}
	if err := s.otpRepo.MarkUsed(ctx, token.ID, now); err != nil {
		return fmt.Errorf("mark otp used: %w", err)
	}
	return nil
}

func (s *authService) Login(ctx context.Context, req domain.LoginRequest) (*domain.AuthSession, error) {
	user, err := s.userRepo.FindByEmail(ctx, req.Email)
	if err != nil {
		return nil, fmt.Errorf("find login user: %w", err)
	}
	if user == nil || !utils.CheckPasswordHash(req.Password, user.PasswordHash) {
		return nil, domain.ErrInvalidCredentials
	}
	if s.otpRepo != nil && user.EmailVerifiedAt == nil {
		return nil, domain.ErrEmailNotVerified
	}
	return s.generateAuthSession(ctx, s.refreshTokenRepo, user, time.Now().UTC().Add(s.refreshDuration))
}

func validRefreshToken(raw string) bool {
	if len(raw) != 64 {
		return false
	}
	_, err := hex.DecodeString(raw)
	return err == nil
}

func (s *authService) RefreshToken(ctx context.Context, rawRefreshToken string) (*domain.AuthSession, error) {
	if !validRefreshToken(rawRefreshToken) {
		return nil, domain.ErrInvalidRefreshToken
	}
	var session *domain.AuthSession
	err := s.transaction.Run(ctx, func(users repository.UserRepository, tokens repository.RefreshTokenRepository) error {
		storedToken, err := tokens.FindByTokenHashForUpdate(ctx, utils.HashToken(rawRefreshToken))
		if err != nil {
			return err
		}
		// Check time after acquiring the row lock, not before waiting for it.
		if storedToken == nil || storedToken.RevokedAt != nil || !storedToken.ExpiresAt.After(time.Now().UTC()) {
			return domain.ErrInvalidRefreshToken
		}
		user, err := users.FindByID(ctx, storedToken.UserID)
		if err != nil {
			return err
		}
		if user == nil {
			return domain.ErrInvalidRefreshToken
		}
		revoked, err := tokens.Revoke(ctx, storedToken.ID)
		if err != nil {
			return err
		}
		if !revoked {
			return domain.ErrInvalidRefreshToken
		}
		session, err = s.generateAuthSession(ctx, tokens, user, storedToken.ExpiresAt)
		return err
	})
	if err != nil {
		return nil, fmt.Errorf("rotate refresh token: %w", err)
	}
	return session, nil
}

func (s *authService) Logout(ctx context.Context, rawRefreshToken string) error {
	if !validRefreshToken(rawRefreshToken) {
		return nil
	}
	storedToken, err := s.refreshTokenRepo.FindByTokenHash(ctx, utils.HashToken(rawRefreshToken))
	if err != nil {
		return fmt.Errorf("find logout token: %w", err)
	}
	if storedToken == nil || storedToken.RevokedAt != nil {
		return nil
	}
	_, err = s.refreshTokenRepo.Revoke(ctx, storedToken.ID)
	if err != nil {
		return fmt.Errorf("revoke logout token: %w", err)
	}
	return nil
}

func (s *authService) GetProfile(ctx context.Context, userID uuid.UUID) (*domain.UserResponse, error) {
	user, err := s.userRepo.FindByID(ctx, userID)
	if err != nil {
		return nil, fmt.Errorf("find profile: %w", err)
	}
	if user == nil {
		return nil, domain.ErrUserNotFound
	}
	return &domain.UserResponse{ID: user.ID, Name: user.Name, Email: user.Email, CreatedAt: user.CreatedAt}, nil
}

func (s *authService) generateAuthSession(ctx context.Context, tokens repository.RefreshTokenRepository, user *domain.User, refreshExpiresAt time.Time) (*domain.AuthSession, error) {
	now := time.Now().UTC().Truncate(time.Second)
	accessExpiresAt := now.Add(s.accessDuration).Truncate(time.Second)
	if refreshExpiresAt.Before(accessExpiresAt) {
		accessExpiresAt = refreshExpiresAt.Truncate(time.Second)
	}
	if !accessExpiresAt.After(now) {
		return nil, domain.ErrInvalidRefreshToken
	}
	accessToken, err := utils.GenerateAccessTokenWithExpiry(user.ID, user.Email, user.Name, s.jwtSecret, now, accessExpiresAt)
	if err != nil {
		return nil, fmt.Errorf("generate access token: %w", err)
	}
	rawRefreshToken, tokenHash, err := utils.GenerateRefreshToken()
	if err != nil {
		return nil, fmt.Errorf("generate refresh token: %w", err)
	}
	refreshToken := domain.RefreshToken{UserID: user.ID, TokenHash: tokenHash, ExpiresAt: refreshExpiresAt}
	if err := tokens.Create(ctx, &refreshToken); err != nil {
		return nil, fmt.Errorf("save refresh token: %w", err)
	}
	return &domain.AuthSession{
		Response: domain.AuthResponse{
			AccessToken: accessToken, TokenType: "Bearer", ExpiresIn: int64(accessExpiresAt.Sub(now).Seconds()),
			User: domain.UserResponse{ID: user.ID, Name: user.Name, Email: user.Email, CreatedAt: user.CreatedAt},
		},
		RefreshToken: rawRefreshToken, RefreshExpiresAt: refreshExpiresAt,
	}, nil
}
