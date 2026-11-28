CREATE INDEX IF NOT EXISTS idx_inspections_user_created_id
ON inspections (user_id, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_inspections_map_points
ON inspections (created_at DESC, id DESC)
WHERE status = 'SUCCESS' AND latitude IS NOT NULL AND longitude IS NOT NULL;
