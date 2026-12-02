CREATE INDEX IF NOT EXISTS idx_inspections_location_user_created_id
ON inspections (location_id, user_id, created_at DESC, id DESC)
WHERE location_id IS NOT NULL;
