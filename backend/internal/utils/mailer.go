package utils

import (
	"context"
	"crypto/tls"
	"fmt"
	"log"
	"net"
	"net/smtp"
	"os"
	"strings"
	"time"
)

// EmailSender sends transactional emails such as OTP codes.
type EmailSender interface {
	Send(ctx context.Context, to, subject, body string) error
}

type smtpMailer struct {
	host     string
	port     string
	user     string
	password string
	from     string
}

type noopMailer struct{}

func (noopMailer) Send(_ context.Context, _, _, _ string) error {
	log.Println("SMTP not configured; skipping email delivery")
	return nil
}

// NewSMTPMailerFromEnv configures a STARTTLS SMTP mailer from SMTP_* env vars,
// falling back to a no-op logger when SMTP_HOST is unset (for local dev/tests).
func NewSMTPMailerFromEnv() EmailSender {
	host := strings.TrimSpace(os.Getenv("SMTP_HOST"))
	if host == "" {
		return noopMailer{}
	}
	port := strings.TrimSpace(os.Getenv("SMTP_PORT"))
	if port == "" {
		port = "587"
	}
	user := strings.TrimSpace(os.Getenv("SMTP_USER"))
	password := os.Getenv("SMTP_PASSWORD")
	from := strings.TrimSpace(os.Getenv("SMTP_FROM"))
	if from == "" {
		from = user
	}
	return &smtpMailer{host: host, port: port, user: user, password: password, from: from}
}

func sanitizeHeader(v string) string {
	return strings.NewReplacer("\r", "", "\n", "").Replace(strings.TrimSpace(v))
}

func (m *smtpMailer) Send(ctx context.Context, to, subject, body string) error {
	cleanTo := sanitizeHeader(to)
	cleanSubject := sanitizeHeader(subject)
	cleanFrom := sanitizeHeader(m.from)

	addr := net.JoinHostPort(m.host, m.port)
	dialer := &net.Dialer{Timeout: 10 * time.Second}
	conn, err := dialer.DialContext(ctx, "tcp", addr)
	if err != nil {
		return fmt.Errorf("smtp dial: %w", err)
	}
	client, err := smtp.NewClient(conn, m.host)
	if err != nil {
		_ = conn.Close()
		return fmt.Errorf("smtp client: %w", err)
	}
	defer client.Close()

	if ok, _ := client.Extension("STARTTLS"); ok {
		if err := client.StartTLS(&tls.Config{ServerName: m.host, MinVersion: tls.VersionTLS12}); err != nil {
			return fmt.Errorf("smtp starttls: %w", err)
		}
	}
	if m.user != "" && m.password != "" {
		auth := smtp.PlainAuth("", m.user, m.password, m.host)
		if err := client.Auth(auth); err != nil {
			return fmt.Errorf("smtp auth: %w", err)
		}
	}

	envelopeFrom := m.user
	if envelopeFrom == "" {
		envelopeFrom = cleanFrom
	}
	if err := client.Mail(envelopeFrom); err != nil {
		return fmt.Errorf("smtp mail from: %w", err)
	}
	if err := client.Rcpt(cleanTo); err != nil {
		return fmt.Errorf("smtp rcpt to: %w", err)
	}
	w, err := client.Data()
	if err != nil {
		return fmt.Errorf("smtp data: %w", err)
	}
	msg := fmt.Sprintf("From: %s\r\nTo: %s\r\nSubject: %s\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n%s\r\n",
		cleanFrom, cleanTo, cleanSubject, body)
	if _, err := w.Write([]byte(msg)); err != nil {
		_ = w.Close()
		return fmt.Errorf("smtp write: %w", err)
	}
	if err := w.Close(); err != nil {
		return fmt.Errorf("smtp close data: %w", err)
	}
	return client.Quit()
}
