ALTER TABLE events
    ADD COLUMN registration_start_date DATE NULL AFTER end_date,
    ADD COLUMN registration_end_date DATE NULL AFTER registration_start_date;
