-- Nexo - Complete Database Schema for Supabase
-- This schema includes all tables for a complete ALM (Application Lifecycle Management) system

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- USERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    google_id TEXT UNIQUE,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('Product Owner', 'Scrum Master', 'Developer', 'QA Engineer', 'Risk Manager')),
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- PROJECTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    key TEXT UNIQUE NOT NULL, -- e.g., "PROJ", "WEB"
    description TEXT,
    color TEXT DEFAULT '#3b82f6',
    owner_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- PROJECT MEMBERS (Many-to-Many)
-- ============================================
CREATE TABLE IF NOT EXISTS project_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT DEFAULT 'Member',
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(project_id, user_id)
);

-- ============================================
-- REQUIREMENTS TABLE (Spira-like)
-- ============================================
CREATE TABLE IF NOT EXISTS requirements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    description TEXT,
    priority TEXT NOT NULL CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    status TEXT NOT NULL CHECK (status IN ('Draft', 'Requested', 'Approved', 'Implemented', 'Verified')),
    parent_id UUID REFERENCES requirements(id) ON DELETE SET NULL, -- Hierarchical requirements
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    owner_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- TEST CASES TABLE (Spira-like)
-- ============================================
CREATE TABLE IF NOT EXISTS test_cases (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    description TEXT,
    steps JSONB DEFAULT '[]'::jsonb, -- Array of test steps
    expected_result TEXT,
    linked_requirement_id UUID REFERENCES requirements(id) ON DELETE SET NULL,
    status TEXT NOT NULL CHECK (status IN ('Draft', 'Ready', 'Obsolete')),
    last_run_status TEXT CHECK (last_run_status IN ('Pass', 'Fail', 'Not Run', 'Blocked')),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- RISKS TABLE (Spira-like)
-- ============================================
CREATE TABLE IF NOT EXISTS risks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    description TEXT,
    probability INTEGER NOT NULL CHECK (probability BETWEEN 1 AND 5),
    impact INTEGER NOT NULL CHECK (impact BETWEEN 1 AND 5),
    score INTEGER GENERATED ALWAYS AS (probability * impact) STORED,
    mitigation_plan TEXT,
    status TEXT NOT NULL CHECK (status IN ('Open', 'Mitigated', 'Closed', 'Occurred')),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    owner_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- TASKS TABLE (Main work items)
-- ============================================
CREATE TABLE IF NOT EXISTS tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL CHECK (status IN ('TODO', 'DOING', 'DONE', 'REJECTED', 'BLOCKED', 'TO_RESOLVE', 'IN_PROGRESS', 'WAITING_FEEDBACK', 'RESOLVED')),
    priority TEXT NOT NULL CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    type TEXT NOT NULL CHECK (type IN ('TASK', 'BUG', 'STORY', 'EPIC', 'REQUIREMENT', 'TEST_CASE', 'RISK')),
    
    -- Estimation
    estimate_value NUMERIC,
    estimate_unit TEXT CHECK (estimate_unit IN ('Hours', 'Days', 'Story Points')),
    estimate_normalized_hours NUMERIC, -- Normalized to hours for calculations
    
    -- Assignment
    owner_id UUID REFERENCES users(id) ON DELETE SET NULL, -- Who created/delegated
    assignee_id UUID REFERENCES users(id) ON DELETE SET NULL, -- Who is working on it
    area_manager TEXT, -- Legacy field
    
    -- Dates
    start_date DATE,
    end_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Traceability (ALM)
    requirement_id UUID REFERENCES requirements(id) ON DELETE SET NULL,
    test_case_id UUID REFERENCES test_cases(id) ON DELETE SET NULL,
    risk_id UUID REFERENCES risks(id) ON DELETE SET NULL,
    
    -- Tags
    tags JSONB DEFAULT '[]'::jsonb
);

-- ============================================
-- SUBTASKS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS subtasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    completed BOOLEAN DEFAULT FALSE,
    assignee_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- COMMAND NOTES TABLE (Knowledge Base)
-- ============================================
CREATE TABLE IF NOT EXISTS command_notes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    command TEXT NOT NULL,
    description TEXT,
    category TEXT,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- ATTACHMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS attachments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
    command_id UUID REFERENCES command_notes(id) ON DELETE CASCADE,
    label TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    data TEXT NOT NULL, -- Base64 encoded or URL
    size_bytes INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- HISTORY ENTRIES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS history_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    message TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('status', 'date', 'creation', 'edit', 'file', 'comment', 'link')),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================
-- COMMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    subtask_id UUID REFERENCES subtasks(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- ALERTS/NOTIFICATIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('info', 'warning', 'error', 'success')),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    read BOOLEAN DEFAULT FALSE,
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- INDEXES for Performance
-- ============================================

-- Users
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id);

-- Projects
CREATE INDEX IF NOT EXISTS idx_projects_owner ON projects(owner_id);
CREATE INDEX IF NOT EXISTS idx_projects_key ON projects(key);

-- Project Members
CREATE INDEX IF NOT EXISTS idx_project_members_project ON project_members(project_id);
CREATE INDEX IF NOT EXISTS idx_project_members_user ON project_members(user_id);

-- Requirements
CREATE INDEX IF NOT EXISTS idx_requirements_project ON requirements(project_id);
CREATE INDEX IF NOT EXISTS idx_requirements_parent ON requirements(parent_id);
CREATE INDEX IF NOT EXISTS idx_requirements_owner ON requirements(owner_id);

-- Test Cases
CREATE INDEX IF NOT EXISTS idx_test_cases_project ON test_cases(project_id);
CREATE INDEX IF NOT EXISTS idx_test_cases_requirement ON test_cases(linked_requirement_id);

-- Risks
CREATE INDEX IF NOT EXISTS idx_risks_project ON risks(project_id);
CREATE INDEX IF NOT EXISTS idx_risks_owner ON risks(owner_id);

-- Tasks
CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_owner ON tasks(owner_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assignee ON tasks(assignee_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_priority ON tasks(priority);
CREATE INDEX IF NOT EXISTS idx_tasks_requirement ON tasks(requirement_id);
CREATE INDEX IF NOT EXISTS idx_tasks_test_case ON tasks(test_case_id);
CREATE INDEX IF NOT EXISTS idx_tasks_risk ON tasks(risk_id);
CREATE INDEX IF NOT EXISTS idx_tasks_dates ON tasks(start_date, end_date);

-- Subtasks
CREATE INDEX IF NOT EXISTS idx_subtasks_task ON subtasks(task_id);
CREATE INDEX IF NOT EXISTS idx_subtasks_assignee ON subtasks(assignee_id);

-- Attachments
CREATE INDEX IF NOT EXISTS idx_attachments_task ON attachments(task_id);
CREATE INDEX IF NOT EXISTS idx_attachments_command ON attachments(command_id);

-- History
CREATE INDEX IF NOT EXISTS idx_history_task ON history_entries(task_id);
CREATE INDEX IF NOT EXISTS idx_history_timestamp ON history_entries(timestamp);

-- Comments
CREATE INDEX IF NOT EXISTS idx_comments_task ON comments(task_id);
CREATE INDEX IF NOT EXISTS idx_comments_subtask ON comments(subtask_id);
CREATE INDEX IF NOT EXISTS idx_comments_author ON comments(author_id);

-- Alerts
CREATE INDEX IF NOT EXISTS idx_alerts_user ON alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_alerts_read ON alerts(read);

-- ============================================
-- ROW LEVEL SECURITY (RLS) Policies
-- ============================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE risks ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE subtasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE history_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE command_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;

-- Users
DROP POLICY IF EXISTS "Users can view all users" ON users;
CREATE POLICY "Users can view all users" ON users FOR SELECT USING (true);
DROP POLICY IF EXISTS "Users can update themselves" ON users;
CREATE POLICY "Users can update themselves" ON users FOR UPDATE USING (auth.uid() = id);
DROP POLICY IF EXISTS "Users can insert themselves" ON users;
CREATE POLICY "Users can insert themselves" ON users FOR INSERT WITH CHECK (auth.uid() = id);

-- Helper functions to break RLS recursion
CREATE OR REPLACE FUNCTION check_is_project_owner(_project_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM projects 
        WHERE id = _project_id AND owner_id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION check_is_project_member(_project_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM project_members 
        WHERE project_id = _project_id AND user_id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Projects
DROP POLICY IF EXISTS "Users can view their projects" ON projects;
CREATE POLICY "Users can view their projects" ON projects FOR SELECT 
    USING (
        owner_id = auth.uid() OR 
        check_is_project_member(id)
    );
DROP POLICY IF EXISTS "Users can create projects" ON projects;
CREATE POLICY "Users can create projects" ON projects FOR INSERT WITH CHECK (owner_id = auth.uid());
DROP POLICY IF EXISTS "Project owners can update" ON projects;
CREATE POLICY "Project owners can update" ON projects FOR UPDATE USING (owner_id = auth.uid());
DROP POLICY IF EXISTS "Project owners can delete" ON projects;
CREATE POLICY "Project owners can delete" ON projects FOR DELETE USING (owner_id = auth.uid());

-- Allow users to view projects they are assigned tasks in
DROP POLICY IF EXISTS "Users can view their projects" ON projects;
CREATE POLICY "Users can view their projects" ON projects FOR SELECT 
    USING (
        owner_id = auth.uid() OR
        EXISTS (SELECT 1 FROM project_members WHERE project_id = id AND user_id = auth.uid()) OR
        EXISTS (SELECT 1 FROM tasks WHERE project_id = id AND assignee_id = auth.uid())
    );

-- Project Members
DROP POLICY IF EXISTS "Users can view project members" ON project_members;
CREATE POLICY "Users can view project members" ON project_members FOR SELECT 
    USING (true); 

DROP POLICY IF EXISTS "Project owners can manage members" ON project_members;
CREATE POLICY "Project owners can manage members" ON project_members FOR ALL 
    USING (check_is_project_owner(project_id));

-- Tasks
DROP POLICY IF EXISTS "Users can view project tasks" ON tasks;
CREATE POLICY "Users can view project tasks" ON tasks FOR SELECT 
    USING (
        check_is_project_member(project_id) OR
        owner_id = auth.uid() OR
        assignee_id = auth.uid()
    );
DROP POLICY IF EXISTS "Users can create tasks in their projects" ON tasks;
CREATE POLICY "Users can create tasks in their projects" ON tasks FOR INSERT 
    WITH CHECK (check_is_project_member(project_id));
DROP POLICY IF EXISTS "Users can update their tasks" ON tasks;
CREATE POLICY "Users can update their tasks" ON tasks FOR UPDATE 
    USING (
        check_is_project_member(project_id) OR
        owner_id = auth.uid() OR
        assignee_id = auth.uid()
    );
DROP POLICY IF EXISTS "Users can delete their tasks" ON tasks;
CREATE POLICY "Users can delete their tasks" ON tasks FOR DELETE 
    USING (owner_id = auth.uid());

-- Requirements
DROP POLICY IF EXISTS "Users can view requirements" ON requirements;
CREATE POLICY "Users can view requirements" ON requirements FOR SELECT 
    USING (check_is_project_member(project_id));
DROP POLICY IF EXISTS "Users can manage requirements" ON requirements;
CREATE POLICY "Users can manage requirements" ON requirements FOR ALL 
    USING (check_is_project_member(project_id));

-- Test Cases
DROP POLICY IF EXISTS "Users can view test cases" ON test_cases;
CREATE POLICY "Users can view test cases" ON test_cases FOR SELECT 
    USING (
        project_id IN (SELECT project_id FROM project_members WHERE user_id = auth.uid()) OR
        project_id IN (SELECT id FROM projects WHERE owner_id = auth.uid())
    );
DROP POLICY IF EXISTS "Users can manage test cases" ON test_cases;
CREATE POLICY "Users can manage test cases" ON test_cases FOR ALL 
    USING (
        project_id IN (SELECT project_id FROM project_members WHERE user_id = auth.uid()) OR
        project_id IN (SELECT id FROM projects WHERE owner_id = auth.uid())
    );

-- Risks
DROP POLICY IF EXISTS "Users can view risks" ON risks;
CREATE POLICY "Users can view risks" ON risks FOR SELECT 
    USING (
        project_id IN (SELECT project_id FROM project_members WHERE user_id = auth.uid()) OR
        project_id IN (SELECT id FROM projects WHERE owner_id = auth.uid())
    );
DROP POLICY IF EXISTS "Users can manage risks" ON risks;
CREATE POLICY "Users can manage risks" ON risks FOR ALL 
    USING (
        project_id IN (SELECT project_id FROM project_members WHERE user_id = auth.uid()) OR
        project_id IN (SELECT id FROM projects WHERE owner_id = auth.uid())
    );

-- Subtasks
DROP POLICY IF EXISTS "Users can view subtasks" ON subtasks;
CREATE POLICY "Users can view subtasks" ON subtasks FOR SELECT 
    USING (
        task_id IN (
            SELECT id FROM tasks 
            WHERE owner_id = auth.uid() 
            OR assignee_id = auth.uid()
            OR project_id IN (SELECT project_id FROM project_members WHERE user_id = auth.uid())
            OR project_id IN (SELECT id FROM projects WHERE owner_id = auth.uid())
        )
    );

DROP POLICY IF EXISTS "Users can manage subtasks" ON subtasks;
CREATE POLICY "Users can manage subtasks" ON subtasks FOR ALL 
    USING (
        task_id IN (
            SELECT id FROM tasks 
            WHERE owner_id = auth.uid() 
            OR assignee_id = auth.uid()
            OR project_id IN (SELECT project_id FROM project_members WHERE user_id = auth.uid())
            OR project_id IN (SELECT id FROM projects WHERE owner_id = auth.uid())
        )
    );

-- Attachments
DROP POLICY IF EXISTS "Users can view attachments" ON attachments;
CREATE POLICY "Users can view attachments" ON attachments FOR SELECT 
    USING (
        task_id IN (
            SELECT id FROM tasks 
            WHERE owner_id = auth.uid() 
            OR assignee_id = auth.uid()
            OR project_id IN (SELECT project_id FROM project_members WHERE user_id = auth.uid())
            OR project_id IN (SELECT id FROM projects WHERE owner_id = auth.uid())
        ) OR
        command_id IN (SELECT id FROM command_notes WHERE created_by = auth.uid())
    );

DROP POLICY IF EXISTS "Users can manage attachments" ON attachments;
CREATE POLICY "Users can manage attachments" ON attachments FOR ALL 
    USING (
        task_id IN (
            SELECT id FROM tasks 
            WHERE owner_id = auth.uid() 
            OR assignee_id = auth.uid()
            OR project_id IN (SELECT project_id FROM project_members WHERE user_id = auth.uid())
            OR project_id IN (SELECT id FROM projects WHERE owner_id = auth.uid())
        ) OR
        command_id IN (SELECT id FROM command_notes WHERE created_by = auth.uid())
    );

-- History Entries
DROP POLICY IF EXISTS "Users can view history" ON history_entries;
CREATE POLICY "Users can view history" ON history_entries FOR SELECT 
    USING (
        task_id IN (
            SELECT id FROM tasks 
            WHERE owner_id = auth.uid() 
            OR assignee_id = auth.uid()
            OR project_id IN (SELECT project_id FROM project_members WHERE user_id = auth.uid())
        )
    );

DROP POLICY IF EXISTS "Users can create history" ON history_entries;
CREATE POLICY "Users can create history" ON history_entries FOR INSERT 
    WITH CHECK (
        task_id IN (
            SELECT id FROM tasks 
            WHERE owner_id = auth.uid() 
            OR assignee_id = auth.uid()
            OR project_id IN (SELECT project_id FROM project_members WHERE user_id = auth.uid())
        )
    );

-- Comments
DROP POLICY IF EXISTS "Users can view comments" ON comments;
CREATE POLICY "Users can view comments" ON comments FOR SELECT 
    USING (
        task_id IN (
            SELECT id FROM tasks 
            WHERE owner_id = auth.uid() 
            OR assignee_id = auth.uid()
            OR project_id IN (SELECT project_id FROM project_members WHERE user_id = auth.uid())
        )
    );

DROP POLICY IF EXISTS "Users can manage comments" ON comments;
CREATE POLICY "Users can manage comments" ON comments FOR ALL 
    USING (
        task_id IN (
            SELECT id FROM tasks 
            WHERE owner_id = auth.uid() 
            OR assignee_id = auth.uid()
            OR project_id IN (SELECT project_id FROM project_members WHERE user_id = auth.uid())
        )
    );

-- Command Notes
DROP POLICY IF EXISTS "Users can view command notes" ON command_notes;
CREATE POLICY "Users can view command notes" ON command_notes FOR SELECT USING (created_by = auth.uid());
DROP POLICY IF EXISTS "Users can manage their command notes" ON command_notes;
CREATE POLICY "Users can manage their command notes" ON command_notes FOR ALL USING (created_by = auth.uid());

-- Alerts
DROP POLICY IF EXISTS "Users can view their alerts" ON alerts;
CREATE POLICY "Users can view their alerts" ON alerts FOR SELECT USING (user_id = auth.uid());
DROP POLICY IF EXISTS "Users can manage their alerts" ON alerts;
CREATE POLICY "Users can manage their alerts" ON alerts FOR ALL USING (user_id = auth.uid());

-- ============================================
-- FUNCTIONS & TRIGGERS
-- ============================================

-- Update updated_at timestamp automatically
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply to all tables with updated_at
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_projects_updated_at ON projects;
CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_requirements_updated_at ON requirements;
CREATE TRIGGER update_requirements_updated_at BEFORE UPDATE ON requirements FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_test_cases_updated_at ON test_cases;
CREATE TRIGGER update_test_cases_updated_at BEFORE UPDATE ON test_cases FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_risks_updated_at ON risks;
CREATE TRIGGER update_risks_updated_at BEFORE UPDATE ON risks FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_tasks_updated_at ON tasks;
CREATE TRIGGER update_tasks_updated_at BEFORE UPDATE ON tasks FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_subtasks_updated_at ON subtasks;
CREATE TRIGGER update_subtasks_updated_at BEFORE UPDATE ON subtasks FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_command_notes_updated_at ON command_notes;
CREATE TRIGGER update_command_notes_updated_at BEFORE UPDATE ON command_notes FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to calculate normalized estimate in hours
CREATE OR REPLACE FUNCTION calculate_normalized_hours()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.estimate_value IS NOT NULL AND NEW.estimate_unit IS NOT NULL THEN
        CASE NEW.estimate_unit
            WHEN 'Hours' THEN NEW.estimate_normalized_hours := NEW.estimate_value;
            WHEN 'Days' THEN NEW.estimate_normalized_hours := NEW.estimate_value * 8;
            WHEN 'Story Points' THEN NEW.estimate_normalized_hours := NEW.estimate_value * 4; -- Configurable conversion
        END CASE;
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS calculate_task_estimate ON tasks;
CREATE TRIGGER calculate_task_estimate BEFORE INSERT OR UPDATE ON tasks 
    FOR EACH ROW EXECUTE FUNCTION calculate_normalized_hours();


-- ============================================
-- TEST CASES TABLE
-- ============================================

-- Drop existing table and policies if they exist
DROP POLICY IF EXISTS "Users can view test cases from their projects" ON test_cases;
DROP POLICY IF EXISTS "Users can create test cases" ON test_cases;
DROP POLICY IF EXISTS "Users can update their test cases" ON test_cases;
DROP POLICY IF EXISTS "Users can delete their test cases" ON test_cases;
DROP INDEX IF EXISTS idx_test_cases_project;
DROP INDEX IF EXISTS idx_test_cases_owner;
DROP INDEX IF EXISTS idx_test_cases_requirement;
DROP TABLE IF EXISTS test_cases CASCADE;

-- Create test_cases table
CREATE TABLE test_cases (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    description TEXT,
    steps JSONB DEFAULT '[]'::jsonb,
    expected_result TEXT,
    linked_requirement_id UUID REFERENCES requirements(id) ON DELETE SET NULL,
    status TEXT DEFAULT 'Draft' CHECK (status IN ('Draft', 'Ready', 'Obsolete')),
    last_run_status TEXT CHECK (last_run_status IN ('Pass', 'Fail', 'Not Run', 'Blocked')),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    owner_id UUID REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS Policies for test_cases
ALTER TABLE test_cases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view test cases from their projects" ON test_cases FOR SELECT 
    USING (
        owner_id = auth.uid() OR
        EXISTS (SELECT 1 FROM project_members WHERE project_id = test_cases.project_id AND user_id = auth.uid())
    );

CREATE POLICY "Users can create test cases" ON test_cases FOR INSERT 
    WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Users can update their test cases" ON test_cases FOR UPDATE 
    USING (owner_id = auth.uid());

CREATE POLICY "Users can delete their test cases" ON test_cases FOR DELETE 
    USING (owner_id = auth.uid());

-- Index for performance
CREATE INDEX idx_test_cases_project ON test_cases(project_id);
CREATE INDEX idx_test_cases_owner ON test_cases(owner_id);
CREATE INDEX idx_test_cases_requirement ON test_cases(linked_requirement_id);

-- Recreate foreign key from tasks to test_cases
ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_test_case_id_fkey;
ALTER TABLE tasks ADD CONSTRAINT tasks_test_case_id_fkey 
    FOREIGN KEY (test_case_id) REFERENCES test_cases(id) ON DELETE SET NULL;
