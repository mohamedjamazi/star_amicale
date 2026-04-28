ALTER TABLE events
ADD COLUMN created_by_user_id BIGINT NULL;

ALTER TABLE events
ADD CONSTRAINT fk_events_created_by_user
FOREIGN KEY (created_by_user_id) REFERENCES users(id);
