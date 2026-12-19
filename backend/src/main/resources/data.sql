-- Runs on every startup, after Hibernate has created or updated the tables
-- (spring.sql.init.mode=always, spring.jpa.defer-datasource-initialization=true).
-- Every statement is safe to run again, so a new or existing database always ends
-- up with the demo user. Written in plain SQL that works on PostgreSQL and H2.

-- The shared demo user. Its farm is kept on the device, never in the database.
-- The password is the BCrypt hash of a random secret
INSERT INTO users (username, email, password)
SELECT 'Demo User', 'demo@frostguard.app',
       '$2a$10$O7l3TwNQ3KTdWvuxKyg3a.1fuNFWfNSpeXZaACIs5qIt4.zZpGAjy'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'demo@frostguard.app');

-- Default preferences: English, no location.
INSERT INTO preferences (user_id, language)
SELECT u.id, 'EN' FROM users u
WHERE u.email = 'demo@frostguard.app'
  AND NOT EXISTS (SELECT 1 FROM preferences p WHERE p.user_id = u.id);
