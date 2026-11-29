package main

import (
	"bytes"
	"encoding/base64"
	"encoding/json"
	"image/png"
	"log"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/pquerna/otp"
	"github.com/pquerna/otp/totp"
)

type SetupRequest struct {
	AccountName string `json:"account_name"`
	Issuer      string `json:"issuer"`
}

type SetupResponse struct {
	Secret        string `json:"secret"`
	URL           string `json:"url"`
	QRCodeDataURI string `json:"qr_code_data_uri"`
	Issuer        string `json:"issuer"`
	AccountName   string `json:"account_name"`
}

type VerifyRequest struct {
	Secret string `json:"secret"`
	Code   string `json:"code"`
}

type VerifyResponse struct {
	Valid   bool   `json:"valid"`
	Message string `json:"message,omitempty"`
}

// verifyServiceToken ensures requests from Express provide the expected shared token
func verifyServiceToken(r *http.Request) bool {
	expectedToken := os.Getenv("OTP_SERVICE_TOKEN")
	if expectedToken == "" {
		// If not configured in environment, allow local communication
		return true
	}

	// Check X-Service-Token header
	if token := r.Header.Get("X-Service-Token"); token == expectedToken {
		return true
	}

	// Check Authorization: Bearer <token> header
	authHeader := r.Header.Get("Authorization")
	if strings.HasPrefix(authHeader, "Bearer ") {
		token := strings.TrimPrefix(authHeader, "Bearer ")
		if token == expectedToken {
			return true
		}
	}

	return false
}

func healthHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"status":  "ok",
		"service": "sukham-otp-service",
		"version": "1.0.0",
	})
}

func setupHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	if !verifyServiceToken(r) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusUnauthorized)
		json.NewEncoder(w).Encode(map[string]string{
			"error": "Unauthorized service request",
		})
		return
	}

	var req SetupRequest
	if r.Body != nil && r.ContentLength > 0 {
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusBadRequest)
			json.NewEncoder(w).Encode(map[string]string{
				"error": "Malformed JSON body",
			})
			return
		}
	}

	issuer := strings.TrimSpace(req.Issuer)
	if issuer == "" {
		issuer = "Sukham"
	}

	accountName := strings.TrimSpace(req.AccountName)
	if accountName == "" {
		accountName = "user@sukham.local"
	}

	// Generate key using standard 6-digit, 30-second interval TOTP
	key, err := totp.Generate(totp.GenerateOpts{
		Issuer:      issuer,
		AccountName: accountName,
		Period:      30,
		Digits:      otp.DigitsSix,
		Algorithm:   otp.AlgorithmSHA1,
	})
	if err != nil {
		log.Printf("[OTP Setup Error] Failed to generate key: %v", err)
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusInternalServerError)
		json.NewEncoder(w).Encode(map[string]string{
			"error": "Failed to generate TOTP key",
		})
		return
	}

	// Generate QR Code image (240x240)
	img, err := key.Image(240, 240)
	if err != nil {
		log.Printf("[OTP Setup Error] Failed to generate QR image: %v", err)
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusInternalServerError)
		json.NewEncoder(w).Encode(map[string]string{
			"error": "Failed to generate QR code",
		})
		return
	}

	var buf bytes.Buffer
	if err := png.Encode(&buf, img); err != nil {
		log.Printf("[OTP Setup Error] Failed to encode PNG: %v", err)
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusInternalServerError)
		json.NewEncoder(w).Encode(map[string]string{
			"error": "Failed to encode QR code image",
		})
		return
	}

	qrBase64 := "data:image/png;base64," + base64.StdEncoding.EncodeToString(buf.Bytes())

	res := SetupResponse{
		Secret:        key.Secret(),
		URL:           key.URL(),
		QRCodeDataURI: qrBase64,
		Issuer:        issuer,
		AccountName:   accountName,
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(res)
}

func verifyHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	if !verifyServiceToken(r) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusUnauthorized)
		json.NewEncoder(w).Encode(map[string]string{
			"error": "Unauthorized service request",
		})
		return
	}

	var req VerifyRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(map[string]interface{}{
			"error": "Malformed JSON body",
			"valid": false,
		})
		return
	}

	secret := strings.TrimSpace(req.Secret)
	code := strings.TrimSpace(req.Code)

	if secret == "" || code == "" {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(map[string]interface{}{
			"error": "Both secret and code are required",
			"valid": false,
		})
		return
	}

	// Validate TOTP code against secret with clock skew tolerance (+/- 60 seconds)
	valid, _ := totp.ValidateCustom(
		code,
		secret,
		time.Now().UTC(),
		totp.ValidateOpts{
			Period:    30,
			Skew:      2,
			Digits:    otp.DigitsSix,
			Algorithm: otp.AlgorithmSHA1,
		},
	)

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(VerifyResponse{
		Valid: valid,
	})
}

func setupRoutes() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/health", healthHandler)
	mux.HandleFunc("/health/", healthHandler)
	mux.HandleFunc("/setup", setupHandler)
	mux.HandleFunc("/setup/", setupHandler)
	mux.HandleFunc("/verify", verifyHandler)
	mux.HandleFunc("/verify/", verifyHandler)
	return mux
}

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8081"
	}
	if !strings.HasPrefix(port, ":") {
		port = ":" + port
	}

	handler := setupRoutes()
	log.Printf("[Sukham OTP Service] Listening on http://localhost%s", port)

	if err := http.ListenAndServe(port, handler); err != nil {
		log.Fatalf("[Sukham OTP Service Fatal] Server exited: %v", err)
	}
}
