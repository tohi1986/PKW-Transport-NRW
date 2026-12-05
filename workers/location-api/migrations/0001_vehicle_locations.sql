CREATE TABLE IF NOT EXISTS vehicle_locations (
    vehicle_id TEXT PRIMARY KEY NOT NULL,
    latitude REAL CHECK (latitude BETWEEN -90 AND 90),
    longitude REAL CHECK (longitude BETWEEN -180 AND 180),
    accuracy_m REAL,
    is_tracking INTEGER NOT NULL DEFAULT 0 CHECK (is_tracking IN (0, 1)),
    session_id TEXT,
    recorded_at INTEGER,
    updated_at INTEGER
);

INSERT OR IGNORE INTO vehicle_locations (vehicle_id) VALUES ('vehicle-1');
