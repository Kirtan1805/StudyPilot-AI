-- 1. Semesters: one row per semester of a student (Semester 1, 2, 3...).
CREATE TABLE semesters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,

    semester_number SMALLINT NOT NULL CHECK (semester_number BETWEEN 1 AND 12),
    start_date DATE,
    end_date DATE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- A student can't have "Semester 5" twice.
    CONSTRAINT semesters_user_number_unique UNIQUE (user_id, semester_number),

    -- A semester can't end before it starts.
    CONSTRAINT semesters_dates_check
        CHECK (start_date IS NULL OR end_date IS NULL OR end_date >= start_date)
);

-- 2. Subjects: many subjects belong to one semester.
CREATE TABLE subjects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Deleting a semester deletes its subjects too.
    semester_id UUID NOT NULL REFERENCES semesters(id) ON DELETE CASCADE,

    -- Stored here as well, so "is this subject yours?" needs no JOIN.
    user_id UUID NOT NULL,

    name VARCHAR(120) NOT NULL,
    code VARCHAR(20),
    credits SMALLINT CHECK (credits BETWEEN 0 AND 10),
    professor VARCHAR(100),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- The same subject name can't appear twice in one semester ("DBMS" = "dbms").
CREATE UNIQUE INDEX subjects_semester_name_unique_idx
    ON subjects (semester_id, LOWER(name));

-- Fast lookups: "all subjects of this semester" and "all semesters of this user".
CREATE INDEX subjects_semester_id_idx ON subjects (semester_id);
CREATE INDEX semesters_user_id_idx ON semesters (user_id);

-- Keep updated_at current (set_updated_at() was created in migration 001).
CREATE TRIGGER semesters_set_updated_at
BEFORE UPDATE ON semesters
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER subjects_set_updated_at
BEFORE UPDATE ON subjects
FOR EACH ROW EXECUTE FUNCTION set_updated_at();