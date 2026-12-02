CREATE TABLE IF NOT EXISTS inspection_detections (
    id UUID PRIMARY KEY,
    inspection_id UUID NOT NULL REFERENCES inspections(id) ON DELETE CASCADE,
    disease_id UUID REFERENCES diseases(id) ON DELETE SET NULL,
    class_name VARCHAR(150) NOT NULL,
    confidence DOUBLE PRECISION NOT NULL,
    bbox_x1 INTEGER NOT NULL DEFAULT 0,
    bbox_y1 INTEGER NOT NULL DEFAULT 0,
    bbox_x2 INTEGER NOT NULL DEFAULT 0,
    bbox_y2 INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_inspection_detections_inspection_id ON inspection_detections(inspection_id);
CREATE INDEX IF NOT EXISTS idx_inspection_detections_class_name ON inspection_detections(class_name);

ALTER TABLE inspections
    ADD COLUMN IF NOT EXISTS is_blurry BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS blur_score DOUBLE PRECISION;

ALTER TABLE inspections
    DROP COLUMN IF EXISTS disease_id,
    DROP COLUMN IF EXISTS predicted_class,
    DROP COLUMN IF EXISTS confidence_score;
