-- Supabase also exposes tables through its own REST API.
-- Row level security with no policies blocks that route.
-- Our server connects as the table owner, so it is not affected.
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
