package inspection

import (
	"bytes"
	"context"
	"errors"
	"image"
	_ "image/jpeg"
	_ "image/png"
	"io"
	"log"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/Project-TETI/AgriSense/backend/internal/domain"
	"github.com/Project-TETI/AgriSense/backend/internal/middleware"
	"github.com/Project-TETI/AgriSense/backend/internal/service"
	"github.com/Project-TETI/AgriSense/backend/internal/utils"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgconn"
	"gorm.io/gorm"
)

type Handler struct {
	db        *gorm.DB
	ml        *MLClient
	storage   ObjectStorage
	diseases  service.DiseaseService
	jwtSecret string
	now       func() time.Time
}

func NewHandler(db *gorm.DB, ml *MLClient, storage ObjectStorage, diseases service.DiseaseService, jwtSecret string) *Handler {
	return &Handler{
		db:        db,
		ml:        ml,
		storage:   storage,
		diseases:  diseases,
		jwtSecret: jwtSecret,
		now:       time.Now,
	}
}

func fail(c *gin.Context, status int, code, message string) {
	c.JSON(status, gin.H{"error": gin.H{"code": code, "message": message}})
}

func parseOptionalLocationID(values map[string][]string) (*uuid.UUID, bool) {
	rawIDs, exists := values["location_id"]
	if !exists {
		return nil, true
	}
	if len(rawIDs) != 1 || rawIDs[0] == "" {
		return nil, false
	}
	locationID, err := uuid.Parse(rawIDs[0])
	if err != nil {
		return nil, false
	}
	return &locationID, true
}


// DetectLeaf forwards a lightweight camera viewfinder frame to the ML leaf detector.
func (h *Handler) DetectLeaf(c *gin.Context) {
	if _, err := middleware.GetCurrentUserID(c); err != nil {
		fail(c, 401, "INVALID_ACCESS_TOKEN", "Token akses tidak valid")
		return
	}
	file, err := c.FormFile("image")
	if err != nil {
		fail(c, 400, "INVALID_IMAGE", "Foto daun wajib diunggah")
		return
	}
	if file.Size > MaxImageSize {
		fail(c, 413, "FILE_TOO_LARGE", "Ukuran file maksimal 5 MB")
		return
	}
	src, err := file.Open()
	if err != nil {
		fail(c, 400, "INVALID_IMAGE", "File gambar tidak dapat dibaca")
		return
	}
	defer src.Close()
	data, err := io.ReadAll(io.LimitReader(src, MaxImageSize+1))
	if err != nil || len(data) == 0 || len(data) > MaxImageSize {
		fail(c, 400, "INVALID_IMAGE", "File gambar tidak valid")
		return
	}
	ct := http.DetectContentType(data)
	if ct != "image/jpeg" && ct != "image/png" {
		fail(c, 400, "INVALID_IMAGE", "Format gambar harus JPEG atau PNG")
		return
	}
	det, err := h.ml.DetectLeaf(c.Request.Context(), ct, data)
	if err != nil {
		var mlErr *MLError
		if errors.As(err, &mlErr) {
			fail(c, mlErr.Status, mlErr.Code, "Deteksi daun gagal")
			return
		}
		fail(c, 503, "ML_UNAVAILABLE", "Layanan ML tidak tersedia")
		return
	}
	c.JSON(http.StatusOK, det)
}

func (h *Handler) Create(c *gin.Context) {
	userID, err := middleware.GetCurrentUserID(c)
	if err != nil {
		fail(c, 401, "INVALID_ACCESS_TOKEN", "Token akses tidak valid")
		return
	}
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, MaxImageSize+(64<<10))
	err = c.Request.ParseMultipartForm(MaxImageSize + (64 << 10))
	if c.Request.MultipartForm != nil {
		defer c.Request.MultipartForm.RemoveAll()
	}
	if err != nil {
		var tooLarge *http.MaxBytesError
		if errors.As(err, &tooLarge) {
			fail(c, 413, "FILE_TOO_LARGE", "Ukuran foto terlalu besar")
		} else {
			fail(c, 400, "INVALID_INPUT", "Formulir tidak valid")
		}
		return
	}
	form := c.Request.MultipartForm
	if len(form.Value["plant"]) != 1 || len(form.File) != 1 || len(form.File["file"]) != 1 {
		fail(c, 400, "INVALID_INPUT", "Satu foto dan satu kode tanaman diperlukan")
		return
	}
	lat, lng, coordCode, coordMsg := parseOptionalCoordinates(form.Value)
	if coordCode != "" {
		fail(c, 400, coordCode, coordMsg)
		return
	}
	locationID, ok := parseOptionalLocationID(form.Value)
	if !ok {
		fail(c, 400, "INVALID_LOCATION", "ID lokasi tidak valid")
		return
	}
	plantName := form.Value["plant"][0]
	if len(plantName) > 100 || !codePattern.MatchString(plantName) {
		fail(c, 400, "INVALID_INPUT", "Kode tanaman tidak valid")
		return
	}
	file, err := form.File["file"][0].Open()
	if err != nil {
		fail(c, 400, "INVALID_IMAGE", "Foto tidak dapat dibaca")
		return
	}
	data, err := io.ReadAll(io.LimitReader(file, MaxImageSize+1))
	_ = file.Close()
	if err != nil {
		fail(c, 400, "INVALID_IMAGE", "Foto tidak dapat dibaca")
		return
	}
	if len(data) > MaxImageSize {
		fail(c, 413, "FILE_TOO_LARGE", "Ukuran foto maksimal 5 MB")
		return
	}
	config, format, err := image.DecodeConfig(bytes.NewReader(data))
	if err != nil || (format != "jpeg" && format != "png") || config.Width <= 0 || config.Height <= 0 || int64(config.Width)*int64(config.Height) > 20000000 {
		fail(c, 400, "INVALID_IMAGE", "Foto harus berupa JPEG atau PNG yang valid")
		return
	}
	if _, _, err := image.Decode(bytes.NewReader(data)); err != nil {
		fail(c, 400, "INVALID_IMAGE", "Foto tidak valid")
		return
	}
	var plant domain.Plant
	err = h.db.WithContext(c.Request.Context()).Where("name = ?", plantName).First(&plant).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		fail(c, 400, "INVALID_PLANT", "Tanaman tidak ditemukan")
		return
	}
	if err != nil {
		fail(c, 500, "INTERNAL_ERROR", "Terjadi kesalahan internal")
		return
	}
	if locationID != nil {
		var location domain.Location
		locationErr := h.db.WithContext(c.Request.Context()).
			Where("id = ? AND user_id = ?", *locationID, userID).
			First(&location).Error
		if errors.Is(locationErr, gorm.ErrRecordNotFound) {
			fail(c, 404, "LOCATION_NOT_FOUND", "Lokasi tidak ditemukan")
			return
		}
		if locationErr != nil {
			fail(c, 500, "INTERNAL_ERROR", "Terjadi kesalahan internal")
			return
		}
		if location.PlantID != plant.ID {
			fail(c, 400, "LOCATION_PLANT_MISMATCH", "Tanaman lokasi tidak sesuai dengan pemeriksaan")
			return
		}
	}
	prediction, err := h.ml.Predict(c.Request.Context(), plantName, "image/"+format, data)
	if err != nil {
		var mlErr *MLError
		if errors.As(err, &mlErr) {
			message := "Layanan pemeriksaan tidak dapat memproses permintaan"
			switch mlErr.Code {
			case "BLURRY_IMAGE":
				message = "Foto terlalu buram. Silakan ambil foto ulang."
			case "NOT_LEAF":
				message = "Foto tidak terdeteksi sebagai daun tanaman. Pastikan foto menampilkan daun secara jelas."
			}
			fail(c, mlErr.Status, mlErr.Code, message)
			return
		}
		fail(c, 500, "INTERNAL_ERROR", "Terjadi kesalahan internal")
		return
	}
	diseaseByClass := make(map[string]*domain.Disease)
	if prediction.Status == "SUCCESS" {
		for _, sum := range prediction.DiseasesSummary {
			if sum.ClassName == "healthy" {
				continue
			}
			d, err := h.diseases.GetDiseaseByPlantAndClass(c.Request.Context(), plantName, sum.ClassName)
			if err != nil && !errors.Is(err, service.ErrDiseaseNotFound) {
				fail(c, 500, "INTERNAL_ERROR", "Terjadi kesalahan internal")
				return
			}
			if d != nil {
				diseaseByClass[sum.ClassName] = d
			}
		}
	}

	key := uuid.NewString() + "." + format
	if err := h.storage.Put(c.Request.Context(), key, "image/"+format, data); err != nil {
		log.Printf("inspection upload failed for key=%s", key)
		fail(c, 503, "STORAGE_UNAVAILABLE", "Penyimpanan foto tidak tersedia")
		return
	}

	var isBlurry bool
	var blurScore *float64
	if prediction.Metadata != nil {
		if b, ok := prediction.Metadata["is_blurry"].(bool); ok {
			isBlurry = b
		}
		if s, ok := prediction.Metadata["blur_score"].(float64); ok {
			blurScore = &s
		}
	}

	detections := make([]domain.InspectionDetection, 0, len(prediction.Detections))
	for _, det := range prediction.Detections {
		row := domain.InspectionDetection{
			ClassName:  det.ClassName,
			Confidence: det.Confidence,
			BBoxX1:     det.BBox[0],
			BBoxY1:     det.BBox[1],
			BBoxX2:     det.BBox[2],
			BBoxY2:     det.BBox[3],
		}
		if d := diseaseByClass[det.ClassName]; d != nil {
			row.DiseaseID = &d.ID
			row.Disease = d
		}
		detections = append(detections, row)
	}

	inspection := domain.Inspection{
		UserID:     userID,
		PlantID:    plant.ID,
		LocationID: locationID,
		ImageURL:   key,
		Status:     prediction.Status,
		IsBlurry:   isBlurry,
		BlurScore:  blurScore,
		Latitude:   lat,
		Longitude:  lng,
		Detections: detections,
	}
	if err := h.db.WithContext(c.Request.Context()).Omit("User", "Plant", "Location", "Detections.Disease").Create(&inspection).Error; err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && (strings.HasPrefix(pgErr.Code, "22") || strings.HasPrefix(pgErr.Code, "23")) {
			h.cleanup(key)
		} else {
			// shortcut: an ambiguous database failure may leave an orphan; add reconciliation before production.
			log.Printf("inspection image may need reconciliation for key=%s", key)
		}
		fail(c, 500, "INTERNAL_ERROR", "Hasil pemeriksaan tidak dapat disimpan")
		return
	}
	inspection.Plant = plant
	item := toInspectionItem(inspection, h.jwtSecret, h.now())
	item.Metadata = prediction.Metadata
	c.JSON(http.StatusCreated, item)
}

var summaryDayKeys = [7]string{"sun", "mon", "tue", "wed", "thu", "fri", "sat"}

func parseBoundedInt(raw string, def, min, max int) (int, bool) {
	if raw == "" {
		return def, true
	}
	v, err := strconv.Atoi(raw)
	if err != nil || v < min || v > max {
		return 0, false
	}
	return v, true
}

func singleQuery(c *gin.Context, key string) (string, bool) {
	values, ok := c.Request.URL.Query()[key]
	if !ok {
		return "", true
	}
	if len(values) != 1 || values[0] == "" {
		return "", false
	}
	return values[0], true
}

func (h *Handler) List(c *gin.Context) {
	userID, err := middleware.GetCurrentUserID(c)
	if err != nil {
		fail(c, 401, "INVALID_ACCESS_TOKEN", "Token akses tidak valid")
		return
	}
	limitRaw, ok := singleQuery(c, "limit")
	if !ok {
		fail(c, 400, "INVALID_INPUT", "Parameter limit tidak valid")
		return
	}
	limit, ok := parseBoundedInt(limitRaw, 10, 1, 50)
	if !ok {
		fail(c, 400, "INVALID_INPUT", "Parameter limit tidak valid")
		return
	}
	offsetRaw, ok := singleQuery(c, "offset")
	if !ok {
		fail(c, 400, "INVALID_INPUT", "Parameter offset tidak valid")
		return
	}
	offset, ok := parseBoundedInt(offsetRaw, 0, 0, 1000000)
	if !ok {
		fail(c, 400, "INVALID_INPUT", "Parameter offset tidak valid")
		return
	}
	plantFilter, ok := singleQuery(c, "plant")
	if !ok || (plantFilter != "" && (len(plantFilter) > 100 || !codePattern.MatchString(plantFilter))) {
		fail(c, 400, "INVALID_INPUT", "Filter tanaman tidak valid")
		return
	}
	statusFilter, ok := singleQuery(c, "status")
	if !ok || (statusFilter != "" && statusFilter != "SUCCESS" && statusFilter != "UNCERTAIN") {
		fail(c, 400, "INVALID_INPUT", "Filter status tidak valid")
		return
	}

	base := h.db.WithContext(c.Request.Context()).Model(&domain.Inspection{}).Where("inspections.user_id = ?", userID)
	if plantFilter != "" {
		base = base.Joins("JOIN plants ON plants.id = inspections.plant_id").Where("plants.name = ?", plantFilter)
	}
	if statusFilter != "" {
		base = base.Where("inspections.status = ?", statusFilter)
	}

	var total int64
	if err := base.Count(&total).Error; err != nil {
		fail(c, 500, "INTERNAL_ERROR", "Terjadi kesalahan internal")
		return
	}

	var rows []domain.Inspection
	if err := base.Preload("Plant").Preload("Detections.Disease").
		Order("inspections.created_at DESC, inspections.id DESC").
		Limit(limit).Offset(offset).Find(&rows).Error; err != nil {
		fail(c, 500, "INTERNAL_ERROR", "Terjadi kesalahan internal")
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

func (h *Handler) Summary(c *gin.Context) {
	userID, err := middleware.GetCurrentUserID(c)
	if err != nil {
		fail(c, 401, "INVALID_ACCESS_TOKEN", "Token akses tidak valid")
		return
	}
	tzName, ok := singleQuery(c, "tz")
	if !ok {
		fail(c, 400, "INVALID_INPUT", "Zona waktu tidak valid")
		return
	}
	if tzName == "" {
		tzName = "Asia/Jakarta"
	}
	loc, err := time.LoadLocation(tzName)
	if err != nil {
		fail(c, 400, "INVALID_INPUT", "Zona waktu tidak valid")
		return
	}

	var counts struct {
		Total       int64
		Healthy     int64
		NeedsAction int64
		Uncertain   int64
	}
	ctx := c.Request.Context()
	if err := h.db.WithContext(ctx).Model(&domain.Inspection{}).
		Select(`COUNT(*) AS total,
			COUNT(*) FILTER (WHERE status = 'SUCCESS' AND NOT EXISTS (
				SELECT 1 FROM inspection_detections d WHERE d.inspection_id = inspections.id AND d.class_name <> 'healthy'
			)) AS healthy,
			COUNT(*) FILTER (WHERE status = 'SUCCESS' AND EXISTS (
				SELECT 1 FROM inspection_detections d WHERE d.inspection_id = inspections.id AND d.class_name <> 'healthy'
			)) AS needs_action,
			COUNT(*) FILTER (WHERE status = 'UNCERTAIN') AS uncertain`).
		Where("user_id = ?", userID).
		Scan(&counts).Error; err != nil {
		fail(c, 500, "INTERNAL_ERROR", "Terjadi kesalahan internal")
		return
	}

	nowLocal := h.now().In(loc)
	today := time.Date(nowLocal.Year(), nowLocal.Month(), nowLocal.Day(), 0, 0, 0, 0, loc)
	windowStart := today.AddDate(0, 0, -6)
	windowEnd := today.AddDate(0, 0, 1)

	var daily []struct {
		Day   string
		Count int64
	}
	if err := h.db.WithContext(ctx).Model(&domain.Inspection{}).
		Select("TO_CHAR(created_at AT TIME ZONE ?, 'YYYY-MM-DD') AS day, COUNT(*) AS count", tzName).
		Where("user_id = ? AND created_at >= ? AND created_at < ?", userID, windowStart.UTC(), windowEnd.UTC()).
		Group("day").
		Scan(&daily).Error; err != nil {
		fail(c, 500, "INTERNAL_ERROR", "Terjadi kesalahan internal")
		return
	}

	byDay := make(map[string]int64, len(daily))
	for _, row := range daily {
		byDay[row.Day] = row.Count
	}

	weekly := make([]WeeklyActivityDTO, 0, 7)
	for i := 0; i < 7; i++ {
		d := windowStart.AddDate(0, 0, i)
		dateStr := d.Format("2006-01-02")
		weekly = append(weekly, WeeklyActivityDTO{
			Date:   dateStr,
			DayKey: summaryDayKeys[d.Weekday()],
			Count:  byDay[dateStr],
		})
	}

	c.JSON(http.StatusOK, gin.H{
		"summary": SummaryDTO{
			TotalInspections: counts.Total,
			HealthyCount:     counts.Healthy,
			NeedsActionCount: counts.NeedsAction,
			UncertainCount:   counts.Uncertain,
			WeeklyActivity:   weekly,
		},
	})
}

func (h *Handler) Get(c *gin.Context) {
	userID, err := middleware.GetCurrentUserID(c)
	if err != nil {
		fail(c, 401, "INVALID_ACCESS_TOKEN", "Token akses tidak valid")
		return
	}
	id, err := uuid.Parse(c.Param("id"))
	if err != nil || id == uuid.Nil {
		fail(c, 400, "INVALID_INPUT", "ID pemeriksaan tidak valid")
		return
	}
	var row domain.Inspection
	err = h.db.WithContext(c.Request.Context()).Preload("Plant").Preload("Detections.Disease").
		Where("id = ? AND user_id = ?", id, userID).First(&row).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		fail(c, 404, "INSPECTION_NOT_FOUND", "Pemeriksaan tidak ditemukan")
		return
	}
	if err != nil {
		fail(c, 500, "INTERNAL_ERROR", "Terjadi kesalahan internal")
		return
	}
	c.JSON(http.StatusOK, gin.H{"inspection": toInspectionItem(row, h.jwtSecret, h.now())})
}

func (h *Handler) Delete(c *gin.Context) {
	userID, err := middleware.GetCurrentUserID(c)
	if err != nil {
		fail(c, 401, "INVALID_ACCESS_TOKEN", "Token akses tidak valid")
		return
	}
	id, err := uuid.Parse(c.Param("id"))
	if err != nil || id == uuid.Nil {
		fail(c, 400, "INVALID_INPUT", "ID pemeriksaan tidak valid")
		return
	}
	ctx := c.Request.Context()
	var row domain.Inspection
	err = h.db.WithContext(ctx).Where("id = ? AND user_id = ?", id, userID).First(&row).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		fail(c, 404, "INSPECTION_NOT_FOUND", "Pemeriksaan tidak ditemukan")
		return
	}
	if err != nil {
		fail(c, 500, "INTERNAL_ERROR", "Terjadi kesalahan internal")
		return
	}
	tx := h.db.WithContext(ctx).Where("id = ? AND user_id = ?", id, userID).Delete(&domain.Inspection{})
	if tx.Error != nil {
		fail(c, 500, "INTERNAL_ERROR", "Terjadi kesalahan internal")
		return
	}
	if tx.RowsAffected == 0 {
		fail(c, 404, "INSPECTION_NOT_FOUND", "Pemeriksaan tidak ditemukan")
		return
	}
	if row.ImageURL != "" {
		h.cleanup(row.ImageURL)
	}
	c.Status(http.StatusNoContent)
}

func (h *Handler) cleanup(key string) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if err := h.storage.Delete(ctx, key); err != nil {
		log.Printf("inspection image cleanup failed for key=%s", key)
	}
}

func (h *Handler) authenticateImageRequest(c *gin.Context, id uuid.UUID) (userID uuid.UUID, signed bool, expires int64, sig []byte, ok bool) {
	if uid, err := middleware.GetCurrentUserID(c); err == nil {
		return uid, false, 0, nil, true
	}
	if authHeader := c.GetHeader("Authorization"); authHeader != "" {
		parts := strings.Fields(authHeader)
		if len(parts) == 2 && strings.EqualFold(parts[0], "Bearer") {
			if claims, err := utils.ValidateAccessToken(parts[1], h.jwtSecret); err == nil {
				return claims.UserID, false, 0, nil, true
			}
		}
		c.Header("Cache-Control", "no-store")
		c.Header("WWW-Authenticate", "Bearer")
		fail(c, 401, "INVALID_ACCESS_TOKEN", "Token akses tidak valid atau kedaluwarsa")
		return uuid.Nil, false, 0, nil, false
	}
	exp, parsedSig, valid := parseImageExpiry(c.Query("expires"), c.Query("sig"), h.now())
	if !valid {
		c.Header("Cache-Control", "no-store")
		c.Header("WWW-Authenticate", "Bearer")
		fail(c, 401, "INVALID_ACCESS_TOKEN", "Token akses tidak valid atau kedaluwarsa")
		return uuid.Nil, false, 0, nil, false
	}
	return uuid.Nil, true, exp, parsedSig, true
}

func (h *Handler) Image(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil || id == uuid.Nil {
		fail(c, 400, "INVALID_INPUT", "ID pemeriksaan tidak valid")
		return
	}
	userID, signed, expires, sig, ok := h.authenticateImageRequest(c, id)
	if !ok {
		return
	}

	var inspection domain.Inspection
	query := h.db.WithContext(c.Request.Context())
	if signed {
		err = query.Where("id = ?", id).First(&inspection).Error
	} else {
		err = query.Where("id = ? AND user_id = ?", id, userID).First(&inspection).Error
	}
	if errors.Is(err, gorm.ErrRecordNotFound) {
		fail(c, 404, "INSPECTION_NOT_FOUND", "Pemeriksaan tidak ditemukan")
		return
	}
	if err != nil {
		fail(c, 500, "INTERNAL_ERROR", "Terjadi kesalahan internal")
		return
	}
	if signed && !verifyImageSignature(id, inspection.UserID, expires, sig, h.jwtSecret) {
		c.Header("Cache-Control", "no-store")
		fail(c, 401, "INVALID_ACCESS_TOKEN", "Token akses tidak valid atau kedaluwarsa")
		return
	}

	parts := strings.Split(inspection.ImageURL, ".")
	if len(parts) != 2 || (parts[1] != "jpeg" && parts[1] != "png") {
		fail(c, 500, "INTERNAL_ERROR", "Foto tidak tersedia")
		return
	}
	if keyID, err := uuid.Parse(parts[0]); err != nil || keyID.String() != parts[0] {
		fail(c, 500, "INTERNAL_ERROR", "Foto tidak tersedia")
		return
	}
	data, err := h.storage.Get(c.Request.Context(), inspection.ImageURL)
	if err != nil {
		fail(c, 503, "STORAGE_UNAVAILABLE", "Foto tidak tersedia")
		return
	}
	if signed {
		c.Header("Cache-Control", "private, max-age=300")
	} else {
		c.Header("Cache-Control", "no-store")
	}
	c.Header("X-Content-Type-Options", "nosniff")
	c.Data(200, "image/"+parts[1], data)
}
