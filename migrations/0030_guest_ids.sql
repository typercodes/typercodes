ALTER TABLE test_results ADD COLUMN guest_id TEXT;
CREATE INDEX IF NOT EXISTS idx_results_guest_id ON test_results(guest_id, created_at DESC) WHERE guest_id IS NOT NULL;
