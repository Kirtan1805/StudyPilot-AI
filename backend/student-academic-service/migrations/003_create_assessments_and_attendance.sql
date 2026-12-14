-- 1. Assessments: every mark a student gets in a subject (quiz, mid-term, lab...).
CREATE TABLE assessments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,

    title VARCHAR(100) NOT NULL,
    assessment_type VARCHAR(20) NOT NULL
        CHECK (assessment_type IN ('quiz', 'assignment', 'midterm', 'final', 'lab', 'project', 'other')),

    -- NUMERIC(6,2): exact decimals like 18.50 (no floating-point rounding errors).
    score NUMERIC(6,2) NOT NULL CHECK (score >= 0),
    max_score NUMERIC(6,2) NOT NULL CHECK (max_score > 0),
    assessed_on DATE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- You can't score 25 out of 20.
    CONSTRAINT assessments_score_within_max CHECK (score <= max_score)
);

-- 2. Attendance: one row per class day, present or absent.
CREATE TABLE attendance_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,

    class_date DATE NOT NULL,
    status VARCHAR(10) NOT NULL CHECK (status IN ('present', 'absent')),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- One record per subject per day (marking the same day again updates it).
    CONSTRAINT attendance_subject_date_unique UNIQUE (subject_id, class_date)
);

CREATE INDEX assessments_subject_id_idx ON assessments (subject_id);

CREATE TRIGGER assessments_set_updated_at
BEFORE UPDATE ON assessments
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER attendance_records_set_updated_at
BEFORE UPDATE ON attendance_records
FOR EACH ROW EXECUTE FUNCTION set_updated_at();