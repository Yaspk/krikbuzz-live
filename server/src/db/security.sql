-- Supabase also exposes tables through its own REST API.
-- Row level security with no policies blocks that route.
-- Our server connects as the table owner, so it is not affected.
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE balls ENABLE ROW LEVEL SECURITY;
ALTER TABLE predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE commentary_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE innings_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_keys ENABLE ROW LEVEL SECURITY;
