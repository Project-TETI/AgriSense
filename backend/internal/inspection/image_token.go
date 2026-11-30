package inspection

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"strconv"
	"time"

	"github.com/google/uuid"
)

const imageTokenTTL = 15 * time.Minute

func deriveImageKey(jwtSecret string) []byte {
	mac := hmac.New(sha256.New, []byte(jwtSecret))
	mac.Write([]byte("agrisense-inspection-image-v1"))
	return mac.Sum(nil)
}

func computeImageMAC(inspectionID, userID uuid.UUID, expires int64, jwtSecret string) []byte {
	mac := hmac.New(sha256.New, deriveImageKey(jwtSecret))
	_, _ = fmt.Fprintf(mac, "%s:%s:%d", inspectionID.String(), userID.String(), expires)
	return mac.Sum(nil)
}

func signImageURL(inspectionID, userID uuid.UUID, jwtSecret string, now time.Time) string {
	base := "/api/v1/inspections/" + inspectionID.String() + "/image"
	if jwtSecret == "" {
		return base
	}
	expires := now.Add(imageTokenTTL).Unix()
	sig := hex.EncodeToString(computeImageMAC(inspectionID, userID, expires, jwtSecret))
	return fmt.Sprintf("%s?expires=%d&sig=%s", base, expires, sig)
}

func parseImageExpiry(expiresRaw, sigHex string, now time.Time) (int64, []byte, bool) {
	if expiresRaw == "" || sigHex == "" {
		return 0, nil, false
	}
	expires, err := strconv.ParseInt(expiresRaw, 10, 64)
	if err != nil || expires < now.Unix() {
		return 0, nil, false
	}
	sig, err := hex.DecodeString(sigHex)
	if err != nil || len(sig) != sha256.Size {
		return 0, nil, false
	}
	return expires, sig, true
}

func verifyImageSignature(inspectionID, userID uuid.UUID, expires int64, sig []byte, jwtSecret string) bool {
	if jwtSecret == "" {
		return false
	}
	expected := computeImageMAC(inspectionID, userID, expires, jwtSecret)
	return hmac.Equal(sig, expected)
}
