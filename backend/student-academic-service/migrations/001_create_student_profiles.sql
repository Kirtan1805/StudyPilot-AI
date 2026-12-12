-- Keep updated_at current on every UPDATE (reused by all tables in this database).
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- One profile per user. user_id comes from the auth service (via the gateway).
-- There is no FOREIGN KEY to users: that table lives in another service's database.
CREATE TABLE student_profiles (
    user_id UUID PRIMARY KEY,

    full_name VARCHAR(100) NOT NULL,
    college VARCHAR(150),
    course VARCHAR(100),
    current_year SMALLINT CHECK (current_year BETWEEN 1 AND 6),
    current_semester SMALLINT CHECK (current_semester BETWEEN 1 AND 12),
    target_role VARCHAR(100),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER student_profiles_set_updated_at
BEFORE UPDATE ON student_profiles
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();