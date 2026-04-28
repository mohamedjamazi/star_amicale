ALTER TABLE registrations
    ADD COLUMN cancellation_reason TEXT NULL AFTER cancelled_at;
