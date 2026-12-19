CREATE TABLE choices (
  invitation TEXT PRIMARY KEY,
  sku TEXT NOT NULL,
  point TEXT,
  address TEXT,
  decided_at INTEGER NOT NULL,
  stage TEXT NOT NULL,
  goody_id TEXT,
  goody_status TEXT,
  shipx_id TEXT,
  shipx_status TEXT,
  tracking TEXT
);
