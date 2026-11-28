package main

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/pquerna/otp/totp"
)

func TestHealthHandler(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/health", nil)
	rr := httptest.NewRecorder()

	handler := setupRoutes()
	handler.ServeHTTP(rr, req)

	if rr.Code != http.StatusOK {
		t.Fatalf("expected 200 OK, got %d", rr.Code)
	}

	var res map[string]interface{}
	if err := json.Unmarshal(rr.Body.Bytes(), &res); err != nil {
		t.Fatalf("failed to decode response: %v", err)
	}

	if res["status"] != "ok" {
		t.Fatalf("expected status 'ok', got %v", res["status"])
	}
}

func TestSetupHandler(t *testing.T) {
	body := map[string]string{
		"account_name": "pranshu@sukham.local",
		"issuer":       "Sukham",
	}
	bodyBytes, _ := json.Marshal(body)

	req := httptest.NewRequest(http.MethodPost, "/setup", bytes.NewReader(bodyBytes))
	req.Header.Set("Content-Type", "application/json")
	rr := httptest.NewRecorder()

	handler := setupRoutes()
	handler.ServeHTTP(rr, req)

	if rr.Code != http.StatusOK {
		t.Fatalf("expected 200 OK, got %d: %s", rr.Code, rr.Body.String())
	}

	var res SetupResponse
	if err := json.Unmarshal(rr.Body.Bytes(), &res); err != nil {
		t.Fatalf("failed to decode response: %v", err)
	}

	if res.Secret == "" {
		t.Fatal("expected secret to be non-empty")
	}

	if !strings.HasPrefix(res.QRCodeDataURI, "data:image/png;base64,") {
		t.Fatalf("expected QR code data URI, got %s", res.QRCodeDataURI[:30])
	}

	if !strings.Contains(res.URL, "otpauth://totp/") {
		t.Fatalf("expected otpauth URL, got %s", res.URL)
	}
}

func TestVerifyHandler(t *testing.T) {
	// 1. Generate a real key
	key, err := totp.Generate(totp.GenerateOpts{
		Issuer:      "Sukham",
		AccountName: "test@sukham.local",
	})
	if err != nil {
		t.Fatalf("failed to generate key: %v", err)
	}

	secret := key.Secret()
	validCode, err := totp.GenerateCode(secret, time.Now())
	if err != nil {
		t.Fatalf("failed to generate code: %v", err)
	}

	handler := setupRoutes()

	// 2. Test valid code
	{
		body, _ := json.Marshal(VerifyRequest{
			Secret: secret,
			Code:   validCode,
		})
		req := httptest.NewRequest(http.MethodPost, "/verify", bytes.NewReader(body))
		req.Header.Set("Content-Type", "application/json")
		rr := httptest.NewRecorder()

		handler.ServeHTTP(rr, req)

		if rr.Code != http.StatusOK {
			t.Fatalf("expected 200 OK, got %d", rr.Code)
		}

		var res VerifyResponse
		json.Unmarshal(rr.Body.Bytes(), &res)
		if !res.Valid {
			t.Fatal("expected valid to be true for correct OTP")
		}
	}

	// 3. Test invalid code
	{
		body, _ := json.Marshal(VerifyRequest{
			Secret: secret,
			Code:   "000000",
		})
		req := httptest.NewRequest(http.MethodPost, "/verify", bytes.NewReader(body))
		req.Header.Set("Content-Type", "application/json")
		rr := httptest.NewRecorder()

		handler.ServeHTTP(rr, req)

		if rr.Code != http.StatusOK {
			t.Fatalf("expected 200 OK, got %d", rr.Code)
		}

		var res VerifyResponse
		json.Unmarshal(rr.Body.Bytes(), &res)
		if res.Valid {
			t.Fatal("expected valid to be false for incorrect OTP")
		}
	}

	// 4. Test missing fields
	{
		body, _ := json.Marshal(VerifyRequest{
			Secret: "",
			Code:   "",
		})
		req := httptest.NewRequest(http.MethodPost, "/verify", bytes.NewReader(body))
		req.Header.Set("Content-Type", "application/json")
		rr := httptest.NewRecorder()

		handler.ServeHTTP(rr, req)

		if rr.Code != http.StatusBadRequest {
			t.Fatalf("expected 400 Bad Request, got %d", rr.Code)
		}
	}
}

func TestServiceTokenAuthentication(t *testing.T) {
	os.Setenv("OTP_SERVICE_TOKEN", "secure-sukham-token-123")
	defer os.Unsetenv("OTP_SERVICE_TOKEN")

	handler := setupRoutes()

	// 1. Unauthenticated request should be rejected with 401
	{
		req := httptest.NewRequest(http.MethodPost, "/setup", nil)
		rr := httptest.NewRecorder()
		handler.ServeHTTP(rr, req)

		if rr.Code != http.StatusUnauthorized {
			t.Fatalf("expected 401 Unauthorized, got %d", rr.Code)
		}
	}

	// 2. Request with X-Service-Token header should be accepted
	{
		req := httptest.NewRequest(http.MethodPost, "/setup", nil)
		req.Header.Set("X-Service-Token", "secure-sukham-token-123")
		rr := httptest.NewRecorder()
		handler.ServeHTTP(rr, req)

		if rr.Code != http.StatusOK {
			t.Fatalf("expected 200 OK with X-Service-Token, got %d", rr.Code)
		}
	}

	// 3. Request with Authorization: Bearer <token> should be accepted
	{
		req := httptest.NewRequest(http.MethodPost, "/setup", nil)
		req.Header.Set("Authorization", "Bearer secure-sukham-token-123")
		rr := httptest.NewRecorder()
		handler.ServeHTTP(rr, req)

		if rr.Code != http.StatusOK {
			t.Fatalf("expected 200 OK with Bearer token, got %d", rr.Code)
		}
	}
}
