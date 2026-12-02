BEGIN;

CREATE TABLE IF NOT EXISTS locations (
    id uuid PRIMARY KEY,
    user_id uuid NOT NULL
        CONSTRAINT fk_locations_user REFERENCES users(id) ON DELETE CASCADE,
    plant_id uuid NOT NULL
        CONSTRAINT fk_locations_plant REFERENCES plants(id) ON DELETE RESTRICT,
    name varchar(100) NOT NULL,
    latitude double precision NOT NULL
        CONSTRAINT chk_locations_latitude_range CHECK (latitude >= -90 AND latitude <= 90),
    longitude double precision NOT NULL
        CONSTRAINT chk_locations_longitude_range CHECK (longitude >= -180 AND longitude <= 180),
    created_at timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_locations_user_id ON locations (user_id);
CREATE INDEX IF NOT EXISTS idx_locations_plant_id ON locations (plant_id);

ALTER TABLE inspections
    ADD COLUMN IF NOT EXISTS location_id uuid
        CONSTRAINT fk_inspections_location REFERENCES locations(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_inspections_location_id
    ON inspections (location_id);

COMMIT;
