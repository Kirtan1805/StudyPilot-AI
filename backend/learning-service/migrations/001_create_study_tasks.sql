-- Keep updated_at current on every UPDATE.
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- A study task: "Revise DBMS normalization", "Solve 5 DSA problems"...
CREATE TABLE study_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,

    title VARCHAR(150) NOT NULL,
    description TEXT,

    -- Plain text: subjects live in ANOTHER service's database, so there is no
    -- foreign key. Storing the name keeps this service independent.
    subject_name VARCHAR(120),

    task_type VARCHAR(20) NOT NULL DEFAULT 'study'
        CHECK (task_type IN ('study', 'revision', 'assignment', 'practice', 'interview_prep', 'other')),
    priority VARCHAR(10) NOT NULL DEFAULT 'medium'
        CHECK (priority IN ('low', 'medium', 'high')),
    status VARCHAR(15) NOT NULL DEFAULT 'todo'
        CHECK (status IN ('todo', 'in_progress', 'done')),

    due_date DATE,
    estimated_minutes SMALLINT CHECK (estimated_minutes BETWEEN 5 AND 600),
    completed_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- completed_at is filled exactly when the task is done.
    CONSTRAINT study_tasks_completed_matches_status
        CHECK ((status = 'done') = (completed_at IS NOT NULL))
);

-- Most lists are "my tasks, filtered by status, sorted by due date".
CREATE INDEX study_tasks_user_status_due_idx ON study_tasks (user_id, status, due_date);

CREATE TRIGGER study_tasks_set_updated_at
BEFORE UPDATE ON study_tasks
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Fill or clear completed_at automatically when the status changes,
-- so the API never has to remember to do it.
CREATE OR REPLACE FUNCTION set_task_completed_at()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'done' THEN
        -- Just became done (new task, or status changed): stamp the time.
        IF TG_OP = 'INSERT' OR OLD.status <> 'done' THEN
            NEW.completed_at = NOW();
        END IF;
    ELSE
        NEW.completed_at = NULL;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER study_tasks_set_completed_at
BEFORE INSERT OR UPDATE ON study_tasks
FOR EACH ROW EXECUTE FUNCTION set_task_completed_at();