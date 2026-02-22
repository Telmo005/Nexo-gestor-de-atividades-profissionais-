
-- Migration: Add test_runs table and update subtasks

-- ============================================
-- TEST RUNS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS test_runs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    test_case_id UUID NOT NULL REFERENCES test_cases(id) ON DELETE CASCADE,
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    tester_id UUID REFERENCES users(id) ON DELETE SET NULL,
    status TEXT NOT NULL CHECK (status IN ('Pass', 'Fail', 'Blocked')),
    step_results JSONB DEFAULT '[]'::jsonb, -- Array of TestStepResult
    notes TEXT,
    evidence JSONB DEFAULT '[]'::jsonb, -- Array of Attachment objects (base64 for simplicity in this app's current style)
    executed_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS for test_runs
ALTER TABLE test_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view test runs from their projects" ON test_runs FOR SELECT 
    USING (
        tester_id = auth.uid() OR
        EXISTS (SELECT 1 FROM project_members WHERE project_id = test_runs.project_id AND user_id = auth.uid())
    );

CREATE POLICY "Users can create test runs" ON test_runs FOR INSERT 
    WITH CHECK (tester_id = auth.uid());

-- Update subtasks to support test case association
ALTER TABLE subtasks ADD COLUMN IF NOT EXISTS test_case_id UUID REFERENCES test_cases(id) ON DELETE SET NULL;

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_test_runs_test_case ON test_runs(test_case_id);
CREATE INDEX IF NOT EXISTS idx_test_runs_project ON test_runs(project_id);
CREATE INDEX IF NOT EXISTS idx_test_runs_tester ON test_runs(tester_id);
CREATE INDEX IF NOT EXISTS idx_subtasks_test_case ON subtasks(test_case_id);
