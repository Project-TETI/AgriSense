package inspection

import (
	"errors"
	"net/http"
	"strings"

	"github.com/Project-TETI/AgriSense/backend/internal/domain"
	"github.com/Project-TETI/AgriSense/backend/internal/middleware"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

func parseLocationHistoryID(raw string) (uuid.UUID, bool) {
	id, err := uuid.Parse(strings.TrimSpace(raw))
	if err != nil || id == uuid.Nil {
		return uuid.Nil, false
	}
	return id, true
}

func (h *Handler) LocationInspections(c *gin.Context) {
	userID, err := middleware.GetCurrentUserID(c)
	if err != nil {
		fail(c, http.StatusUnauthorized, "INVALID_ACCESS_TOKEN", "Token akses tidak valid")
		return
	}

	locationID, ok := parseLocationHistoryID(c.Param("id"))
	if !ok {
		fail(c, http.StatusBadRequest, "INVALID_INPUT", "ID lokasi tidak valid")
		return
	}

	var location domain.Location
	err = h.db.WithContext(c.Request.Context()).
		Where("id = ? AND user_id = ?", locationID, userID).
		First(&location).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		fail(c, http.StatusNotFound, "LOCATION_NOT_FOUND", "Lokasi tidak ditemukan")
		return
	}
	if err != nil {
		fail(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Riwayat lokasi tidak dapat diambil")
		return
	}

	limitRaw, ok := singleQuery(c, "limit")
	if !ok {
		fail(c, http.StatusBadRequest, "INVALID_INPUT", "Parameter limit tidak valid")
		return
	}
	limit, ok := parseBoundedInt(limitRaw, 10, 1, 50)
	if !ok {
		fail(c, http.StatusBadRequest, "INVALID_INPUT", "Parameter limit tidak valid")
		return
	}
	offsetRaw, ok := singleQuery(c, "offset")
	if !ok {
		fail(c, http.StatusBadRequest, "INVALID_INPUT", "Parameter offset tidak valid")
		return
	}
	offset, ok := parseBoundedInt(offsetRaw, 0, 0, 1000000)
	if !ok {
		fail(c, http.StatusBadRequest, "INVALID_INPUT", "Parameter offset tidak valid")
		return
	}

	base := h.db.WithContext(c.Request.Context()).Model(&domain.Inspection{}).
		Where("location_id = ? AND user_id = ?", locationID, userID)
	var total int64
	if err := base.Count(&total).Error; err != nil {
		fail(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Riwayat lokasi tidak dapat diambil")
		return
	}

	var rows []domain.Inspection
	if err := base.Preload("Plant").Preload("Detections.Disease").
		Order("created_at DESC, id DESC").
		Limit(limit).Offset(offset).Find(&rows).Error; err != nil {
		fail(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Riwayat lokasi tidak dapat diambil")
		return
	}

	now := h.now()
	items := make([]InspectionItem, 0, len(rows))
	for _, row := range rows {
		items = append(items, toInspectionItem(row, h.jwtSecret, now))
	}
	c.JSON(http.StatusOK, gin.H{
		"inspections": items,
		"total":       total,
		"limit":       limit,
		"offset":      offset,
	})
}
