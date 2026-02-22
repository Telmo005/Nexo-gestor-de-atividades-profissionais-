import { createClient } from '@supabase/supabase-js';

// Supabase configuration
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('⚠️ Supabase credentials not found. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true
    }
});

// Database types (auto-generated from Supabase schema)
export type Database = {
    public: {
        Tables: {
            users: {
                Row: {
                    id: string;
                    google_id: string | null;
                    email: string;
                    name: string;
                    role: 'Product Owner' | 'Scrum Master' | 'Developer' | 'QA Engineer' | 'Risk Manager';
                    avatar_url: string | null;
                    created_at: string;
                    updated_at: string;
                };
                Insert: Omit<Database['public']['Tables']['users']['Row'], 'id' | 'created_at' | 'updated_at'>;
                Update: Partial<Database['public']['Tables']['users']['Insert']>;
            };
            projects: {
                Row: {
                    id: string;
                    name: string;
                    key: string;
                    description: string | null;
                    color: string;
                    owner_id: string | null;
                    created_at: string;
                    updated_at: string;
                };
                Insert: Omit<Database['public']['Tables']['projects']['Row'], 'id' | 'created_at' | 'updated_at'>;
                Update: Partial<Database['public']['Tables']['projects']['Insert']>;
            };
            tasks: {
                Row: {
                    id: string;
                    project_id: string;
                    title: string;
                    description: string | null;
                    status: string;
                    priority: string;
                    type: string;
                    estimate_value: number | null;
                    estimate_unit: string | null;
                    estimate_normalized_hours: number | null;
                    owner_id: string | null;
                    assignee_id: string | null;
                    area_manager: string | null;
                    start_date: string | null;
                    end_date: string | null;
                    created_at: string;
                    updated_at: string;
                    requirement_id: string | null;
                    test_case_id: string | null;
                    risk_id: string | null;
                    tags: any;
                };
                Insert: Omit<Database['public']['Tables']['tasks']['Row'], 'id' | 'created_at' | 'updated_at' | 'estimate_normalized_hours'>;
                Update: Partial<Database['public']['Tables']['tasks']['Insert']>;
            };
            requirements: {
                Row: {
                    id: string;
                    title: string;
                    description: string | null;
                    priority: string;
                    status: string;
                    parent_id: string | null;
                    project_id: string;
                    owner_id: string | null;
                    created_at: string;
                    updated_at: string;
                };
                Insert: Omit<Database['public']['Tables']['requirements']['Row'], 'id' | 'created_at' | 'updated_at'>;
                Update: Partial<Database['public']['Tables']['requirements']['Insert']>;
            };
            test_cases: {
                Row: {
                    id: string;
                    title: string;
                    description: string | null;
                    steps: any;
                    expected_result: string | null;
                    linked_requirement_id: string | null;
                    status: string;
                    last_run_status: string | null;
                    project_id: string;
                    created_at: string;
                    updated_at: string;
                };
                Insert: Omit<Database['public']['Tables']['test_cases']['Row'], 'id' | 'created_at' | 'updated_at'>;
                Update: Partial<Database['public']['Tables']['test_cases']['Insert']>;
            };
            risks: {
                Row: {
                    id: string;
                    title: string;
                    description: string | null;
                    probability: number;
                    impact: number;
                    score: number;
                    mitigation_plan: string | null;
                    status: string;
                    project_id: string;
                    owner_id: string | null;
                    created_at: string;
                    updated_at: string;
                };
                Insert: Omit<Database['public']['Tables']['risks']['Row'], 'id' | 'created_at' | 'updated_at' | 'score'>;
                Update: Partial<Database['public']['Tables']['risks']['Insert']>;
            };
            comments: {
                Row: {
                    id: string;
                    task_id: string;
                    subtask_id: string | null;
                    author_id: string;
                    text: string;
                    timestamp: string;
                };
                Insert: Omit<Database['public']['Tables']['comments']['Row'], 'id' | 'timestamp'>;
                Update: Partial<Database['public']['Tables']['comments']['Insert']>;
            };
            alerts: {
                Row: {
                    id: string;
                    user_id: string;
                    type: 'info' | 'warning' | 'error' | 'success';
                    title: string;
                    message: string;
                    read: boolean;
                    timestamp: string;
                };
                Insert: Omit<Database['public']['Tables']['alerts']['Row'], 'id' | 'timestamp'>;
                Update: Partial<Database['public']['Tables']['alerts']['Insert']>;
            };
        };
    };
};
