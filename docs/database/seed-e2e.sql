-- docs/database/seed-e2e.sql
--
-- The account the Playwright suite (tests/E2E) signs in as:
--   e2e@example.com / TestPassword123!  (username "Example", already verified)
--
-- LOCAL AND TEST DATABASES ONLY. The password is public in this repo, so
-- never run this against production.
--
-- Safe to re-run: it creates the account, or resets its password and
-- verification if it already exists. Its teams, likes, and follows are left
-- alone; the tests create and clean up what they need.
--
-- Most specs also use the demo trainers, so apply seed-demo.sql too:
--   psql -d brymon -f docs/database/seed-demo.sql
--   psql -d brymon -f docs/database/seed-e2e.sql

INSERT INTO users (username, email, password_hash, email_verified_at)
VALUES (
    'Example',
    'e2e@example.com',
    '$2y$12$YWnrapgg/cFCvGJim.9Pw.hqtT8UBpZzJ6f0poaPyVPMAHdBUSMuC',
    NOW()
)
ON CONFLICT (email) DO UPDATE SET
    password_hash = EXCLUDED.password_hash,
    email_verified_at = COALESCE(users.email_verified_at, NOW());
