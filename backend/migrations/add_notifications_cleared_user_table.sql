-- Migration: Add per-user notifications cleared table
-- Creates a new table `test.notifications_cleared_user` storing cleared notification ids per user.

CREATE TABLE IF NOT EXISTS test.notifications_cleared_user (
  id TEXT NOT NULL,
  user_id INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (id, user_id)
);

-- Optionally, you can add a foreign key to the users table if desired:
-- ALTER TABLE test.notifications_cleared_user
--   ADD CONSTRAINT fk_notifications_user FOREIGN KEY (user_id)
--   REFERENCES test."User"(user_id) ON DELETE CASCADE;
