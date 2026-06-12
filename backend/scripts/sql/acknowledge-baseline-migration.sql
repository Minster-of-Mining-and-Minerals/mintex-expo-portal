-- Acknowledge baseline migration on an existing database whose schema
-- already matches the baseline (legacy 16 migrations applied).
--
-- Run ONLY after verifying schema completeness.
-- Usage: psql -d your_db -f scripts/sql/acknowledge-baseline-migration.sql

INSERT INTO "SequelizeMeta" (name)
VALUES ('20260701000001-baseline-schema.js')
ON CONFLICT DO NOTHING;

-- Optional: remove legacy migration records (cosmetic cleanup)
-- DELETE FROM "SequelizeMeta" WHERE name LIKE '202606%';
