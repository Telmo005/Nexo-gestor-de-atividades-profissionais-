import { supabase } from './supabaseClient';
import { Task, CommandNote, Project, Comment, Alert, Requirement, TestCase, Risk, User, UserRole, HistoryEntry, Attachment, TestRun } from './types';

/**
 * Supabase Database Service
 * Replaces IndexedDB with Supabase for all data operations
 */
export class SupabaseDB {
    private currentUserId: string | null = null;

    setCurrentUser(userId: string | null) {
        console.log('Setting DB current user:', userId);
        this.currentUserId = userId;
    }

    async init(): Promise<void> {
        // Get current user session
        const { data: { user } } = await supabase.auth.getUser();
        this.currentUserId = user?.id || null;

        if (user) {
            await this.syncUser(user);
        } else {
            console.warn('⚠️ No authenticated user found');
        }
    }

    async syncUser(user: any): Promise<void> {
        // Procurar por email primeiro para preservar a role e lidar com mudanças de ID (comum em resets de auth)
        const { data: existingUser } = await supabase
            .from('users')
            .select('role')
            .eq('email', user.email)
            .single();

        const userData = {
            id: user.id,
            email: user.email,
            name: user.user_metadata?.full_name || user.email?.split('@')[0],
            avatar_url: user.user_metadata?.avatar_url,
            role: existingUser?.role || UserRole.DEVELOPER
        };

        // Usamos onConflict: 'email' para garantir que se o email já existe, 
        // ele apenas atualiza os dados (incluindo o ID se necessário) em vez de tentar criar um duplicado.
        const { error } = await supabase
            .from('users')
            .upsert(userData, { onConflict: 'email' });

        if (error) {
            console.error('Error syncing user to public.users:', error.message);
            throw new Error(`Falha ao sincronizar utilizador: ${error.message}`);
        }
    }

    async getCurrentUser() {
        const { data: { user } } = await supabase.auth.getUser();
        return user;
    }

    async getAllUsers(): Promise<User[]> {
        const { data, error } = await supabase
            .from('users')
            .select('*')
            .order('name', { ascending: true });

        if (error) throw new Error(`Error fetching users: ${error.message}`);

        return (data || []).map(u => ({
            id: u.id,
            name: u.name,
            email: u.email,
            role: (u.role as UserRole) || UserRole.DEVELOPER,
            avatarUrl: u.avatar_url
        }));
    }

    async updateUserRole(userId: string, role: UserRole): Promise<void> {
        const { error } = await supabase
            .from('users')
            .update({ role })
            .eq('id', userId);

        if (error) throw new Error(`Error updating user role: ${error.message}`);
    }

    // ============================================
    // TASKS
    // ============================================
    async getAllTasks(): Promise<Task[]> {
        const { data, error } = await supabase
            .from('tasks')
            .select(`
        *,
        subtasks(*),
        attachments(*),
        history_entries(*),
        comments(*)
      `)
            .order('created_at', { ascending: false });

        if (error) throw new Error(`Error fetching tasks: ${error.message}`);

        return this.transformTasksFromDB(data || []);
    }

    async saveTask(task: Task): Promise<void> {
        const dbTask = this.transformTaskToDB(task);

        // Separate related entities
        const { subtasks, attachments, history, ...taskData } = dbTask as any;

        console.log('Upserting task to Supabase:', taskData.id);
        const { error } = await supabase
            .from('tasks')
            .upsert(taskData, { onConflict: 'id' });

        if (error) {
            console.error('Supabase error saving task:', error);
            throw new Error(`Erro na base de dados: ${error.message}`);
        }

        // Save related data sequentially to ensure task exists first
        await this.saveSubtasks(task.id, task.subtasks || []);
        await this.saveHistory(task.id, task.history || []);
        await this.saveAttachments(task.id, task.attachments || [], 'task');
    }

    private async saveHistory(taskId: string, history: HistoryEntry[]): Promise<void> {
        // Only save new entries or sync all (simplest is to upsert if entries have IDs)
        if (!history || history.length === 0) return;

        const dbEntries = history.map(entry => ({
            id: entry.id,
            task_id: taskId,
            timestamp: new Date(entry.timestamp).toISOString(),
            message: entry.message,
            type: entry.type,
            user_id: this.currentUserId
        }));

        const { error } = await supabase.from('history_entries').upsert(dbEntries, { onConflict: 'id' });
        if (error) console.error('Error saving history:', error);
    }

    private async saveAttachments(parentId: string, attachments: Attachment[], type: 'task' | 'command'): Promise<void> {
        if (!attachments || attachments.length === 0) return;

        const dbAttachments = attachments.map(att => ({
            id: att.id,
            task_id: type === 'task' ? parentId : null,
            command_id: type === 'command' ? parentId : null,
            label: att.label,
            mime_type: att.mimeType,
            data: att.data,
            size_bytes: att.size
        }));

        const { error } = await supabase.from('attachments').upsert(dbAttachments, { onConflict: 'id' });
        if (error) console.error(`Error saving attachments for ${type}:`, error);
    }

    async deleteTask(id: string): Promise<void> {
        const { error } = await supabase
            .from('tasks')
            .delete()
            .eq('id', id);

        if (error) throw new Error(`Error deleting task: ${error.message}`);
    }

    private async saveSubtasks(taskId: string, subtasks: any[]): Promise<void> {
        console.log(`Sincronizando ${subtasks.length} subtasks para tarefa:`, taskId);

        if (subtasks.length === 0) {
            await supabase.from('subtasks').delete().eq('task_id', taskId);
            return;
        }

        const dbSubtasks = subtasks.map(st => ({
            id: st.id,
            task_id: taskId,
            title: st.title,
            completed: st.completed,
            assignee_id: (st.assigneeId && st.assigneeId.length > 0) ? st.assigneeId : null,
            test_case_id: st.testCaseId || null
        }));

        // Upsert returns the inserted/updated rows
        const { error: upsertError } = await supabase.from('subtasks').upsert(dbSubtasks, { onConflict: 'id' });
        if (upsertError) {
            console.error('Erro no upsert de subtasks:', upsertError);
            throw new Error(`Erro ao salvar subtasks: ${upsertError.message}`);
        }

        // Delete subtasks that are no longer present
        const subtaskIds = subtasks.map(st => st.id);
        const { error: deleteError } = await supabase.from('subtasks')
            .delete()
            .eq('task_id', taskId)
            .not('id', 'in', `(${subtaskIds.join(',')})`);

        if (deleteError) {
            console.error('Erro ao remover subtasks obsoletas:', deleteError);
        }
    }

    // ============================================
    // PROJECTS
    // ============================================
    async getAllProjects(): Promise<Project[]> {
        const { data, error } = await supabase
            .from('projects')
            .select(`
        *,
        project_members(user_id)
      `)
            .order('created_at', { ascending: false });

        if (error) throw new Error(`Error fetching projects: ${error.message}`);

        return (data || []).map(p => ({
            id: p.id,
            name: p.name,
            key: p.key,
            description: p.description || '',
            color: p.color,
            createdAt: new Date(p.created_at).getTime(),
            ownerId: p.owner_id,
            members: (p.project_members || []).map((pm: any) => pm.user_id)
        }));
    }

    async saveProject(project: Project): Promise<void> {
        const ownerId = project.ownerId || this.currentUserId;
        const dbProject = {
            id: project.id,
            name: project.name,
            key: project.key,
            description: project.description,
            color: project.color,
            owner_id: ownerId
        };

        console.log('📦 A enviar projeto para o Supabase (UPSERT):', project.id);

        const { error: upsertError } = await supabase
            .from('projects')
            .upsert(dbProject, { onConflict: 'id' });

        if (upsertError) {
            console.error('Erro no UPSERT do projeto:', upsertError.message);
            throw new Error(`Erro ao guardar projeto: ${upsertError.message}`);
        }

        // Sync members
        const memberIds = new Set(project.members || []);
        if (ownerId) memberIds.add(ownerId);

        if (memberIds.size > 0) {
            console.log('👥 A sincronizar membros do projeto:', memberIds.size);

            // Delete existing members for this project
            await supabase.from('project_members').delete().eq('project_id', project.id);

            const membersToInsert = Array.from(memberIds).map(userId => ({
                project_id: project.id,
                user_id: userId
            }));

            const { error: memberError } = await supabase
                .from('project_members')
                .insert(membersToInsert);

            if (memberError) {
                console.error('Erro ao registar membros:', memberError.message);
                // We don't throw here to avoid failing the whole save if only members sync fails, 
                // but in production we might want to.
            }
        }
    }

    async deleteProject(id: string): Promise<void> {
        const { error } = await supabase
            .from('projects')
            .delete()
            .eq('id', id);

        if (error) throw new Error(`Error deleting project: ${error.message}`);
    }

    // ============================================
    // COMMENTS
    // ============================================
    async getCommentsByTask(taskId: string, subTaskId?: string): Promise<Comment[]> {
        let query = supabase
            .from('comments')
            .select(`
                *,
                users(name)
            `)
            .eq('task_id', taskId);

        if (subTaskId) {
            query = query.eq('subtask_id', subTaskId);
        } else {
            query = query.is('subtask_id', null);
        }

        const { data, error } = await query.order('timestamp', { ascending: true });

        if (error) throw new Error(`Error fetching comments: ${error.message}`);

        return (data || []).map((c: any) => ({
            id: c.id,
            taskId: c.task_id,
            subTaskId: c.subtask_id,
            authorId: c.author_id,
            authorName: c.users?.name || 'Desconhecido',
            text: c.text,
            timestamp: new Date(c.timestamp).getTime()
        }));
    }

    async saveComment(comment: Comment): Promise<void> {
        const dbComment = {
            id: comment.id,
            task_id: comment.taskId,
            subtask_id: comment.subTaskId,
            author_id: comment.authorId || this.currentUserId,
            text: comment.text
        };

        const { error } = await supabase
            .from('comments')
            .insert([dbComment]);

        if (error) throw new Error(`Error saving comment: ${error.message}`);
    }

    async deleteComment(id: string): Promise<void> {
        const { error } = await supabase
            .from('comments')
            .delete()
            .eq('id', id);

        if (error) throw new Error(`Error deleting comment: ${error.message}`);
    }

    // ============================================
    // ALERTS
    // ============================================
    async getAllAlerts(): Promise<Alert[]> {
        const { data, error } = await supabase
            .from('alerts')
            .select('*')
            .order('timestamp', { ascending: false });

        if (error) throw new Error(`Error fetching alerts: ${error.message}`);

        return (data || []).map(a => ({
            id: a.id,
            userId: a.user_id,
            type: a.type,
            title: a.title,
            message: a.message,
            read: a.read,
            timestamp: new Date(a.timestamp).getTime()
        }));
    }

    async saveAlert(alert: Alert): Promise<void> {
        const dbAlert = {
            id: alert.id,
            user_id: alert.userId || this.currentUserId,
            type: alert.type,
            title: alert.title,
            message: alert.message,
            read: alert.read
        };

        const { error } = await supabase
            .from('alerts')
            .upsert([dbAlert]);

        if (error) throw new Error(`Error saving alert: ${error.message}`);
    }

    async deleteAlert(id: string): Promise<void> {
        const { error } = await supabase
            .from('alerts')
            .delete()
            .eq('id', id);

        if (error) throw new Error(`Error deleting alert: ${error.message}`);
    }

    async markAlertAsRead(id: string): Promise<void> {
        const { error } = await supabase
            .from('alerts')
            .update({ read: true })
            .eq('id', id);

        if (error) throw new Error(`Error marking alert as read: ${error.message}`);
    }

    // ============================================
    // REQUIREMENTS (ALM)
    // ============================================
    async getAllRequirements(): Promise<Requirement[]> {
        const { data, error } = await supabase
            .from('requirements')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw new Error(`Error fetching requirements: ${error.message}`);

        return (data || []).map(r => ({
            id: r.id,
            title: r.title,
            description: r.description || '',
            priority: r.priority as any,
            status: r.status as any,
            parentId: r.parent_id,
            projectId: r.project_id,
            ownerId: r.owner_id || ''
        }));
    }

    async saveRequirement(requirement: Requirement): Promise<void> {
        const dbReq = {
            id: requirement.id,
            title: requirement.title,
            description: requirement.description,
            priority: requirement.priority,
            status: requirement.status,
            parent_id: requirement.parentId,
            project_id: requirement.projectId,
            owner_id: requirement.ownerId || this.currentUserId || (await supabase.auth.getUser()).data.user?.id
        };

        const { error } = await supabase
            .from('requirements')
            .upsert([dbReq]);

        if (error) throw new Error(`Error saving requirement: ${error.message}`);
    }

    async deleteRequirement(id: string): Promise<void> {
        const { error } = await supabase
            .from('requirements')
            .delete()
            .eq('id', id);

        if (error) throw new Error(`Error deleting requirement: ${error.message}`);
    }

    // ============================================
    // TEST CASES (ALM)
    // ============================================
    async getAllTestCases(): Promise<TestCase[]> {
        const { data, error } = await supabase
            .from('test_cases')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw new Error(`Error fetching test cases: ${error.message}`);

        return (data || []).map(tc => ({
            id: tc.id,
            title: tc.title,
            description: tc.description || '',
            steps: tc.steps || [],
            expectedResult: tc.expected_result || '',
            linkedRequirementId: tc.linked_requirement_id,
            status: tc.status as any,
            lastRunStatus: tc.last_run_status as any,
            projectId: tc.project_id,
            history: (tc.history || []),
            ownerId: tc.owner_id
        }));
    }

    async saveTestCase(testCase: TestCase): Promise<void> {
        const dbTestCase: any = {
            title: testCase.title,
            description: testCase.description,
            steps: testCase.steps,
            expected_result: testCase.expectedResult,
            linked_requirement_id: testCase.linkedRequirementId || null,
            status: testCase.status,
            last_run_status: testCase.lastRunStatus || null,
            project_id: testCase.projectId || null,
            owner_id: testCase.ownerId || this.currentUserId || (await supabase.auth.getUser()).data.user?.id
        };

        // Only include id if updating existing test case
        if (testCase.id) {
            dbTestCase.id = testCase.id;
        }

        const { error } = await supabase
            .from('test_cases')
            .upsert(dbTestCase, { onConflict: 'id' });

        if (error) {
            console.error('Supabase error saving test case:', error);
            throw new Error(`Erro ao guardar caso de teste: ${error.message}`);
        }
    }

    async deleteTestCase(id: string): Promise<void> {
        const { error } = await supabase
            .from('test_cases')
            .delete()
            .eq('id', id);

        if (error) throw new Error(`Error deleting test case: ${error.message}`);
    }

    async getAllTestRuns(testCaseId: string): Promise<TestRun[]> {
        const { data, error } = await supabase
            .from('test_runs')
            .select('*')
            .eq('test_case_id', testCaseId)
            .order('executed_at', { ascending: false });

        if (error) throw new Error(`Error fetching test runs: ${error.message}`);

        return (data || []).map(tr => ({
            id: tr.id,
            testCaseId: tr.test_case_id,
            projectId: tr.project_id,
            testerId: tr.tester_id,
            timestamp: new Date(tr.executed_at).getTime(),
            status: tr.status as any,
            stepResults: tr.step_results || [],
            notes: tr.notes || '',
            evidence: tr.evidence || []
        }));
    }

    async saveTestRun(run: TestRun): Promise<void> {
        const dbRun = {
            id: run.id,
            test_case_id: run.testCaseId,
            project_id: run.projectId || null,
            tester_id: run.testerId || this.currentUserId || (await supabase.auth.getUser()).data.user?.id,
            status: run.status,
            step_results: run.stepResults,
            notes: run.notes,
            evidence: run.evidence
        };

        const { error } = await supabase
            .from('test_runs')
            .upsert([dbRun]);

        if (error) throw new Error(`Error saving test run: ${error.message}`);
    }

    // ============================================
    // RISKS (ALM)
    // ============================================
    async getAllRisks(): Promise<Risk[]> {
        const { data, error } = await supabase
            .from('risks')
            .select('*')
            .order('score', { ascending: false });

        if (error) throw new Error(`Error fetching risks: ${error.message}`);

        return (data || []).map(r => ({
            id: r.id,
            title: r.title,
            description: r.description || '',
            probability: r.probability as any,
            impact: r.impact as any,
            score: r.score,
            mitigationPlan: r.mitigation_plan || '',
            status: r.status as any,
            projectId: r.project_id,
            ownerId: r.owner_id
        }));
    }

    async saveRisk(risk: Risk): Promise<void> {
        const dbRisk = {
            id: risk.id,
            title: risk.title,
            description: risk.description,
            probability: risk.probability,
            impact: risk.impact,
            mitigation_plan: risk.mitigationPlan,
            status: risk.status,
            project_id: risk.projectId || null,
            owner_id: risk.ownerId || this.currentUserId || (await supabase.auth.getUser()).data.user?.id
        };

        const { error } = await supabase
            .from('risks')
            .upsert([dbRisk]);

        if (error) throw new Error(`Error saving risk: ${error.message}`);
    }

    async deleteRisk(id: string): Promise<void> {
        const { error } = await supabase
            .from('risks')
            .delete()
            .eq('id', id);

        if (error) throw new Error(`Error deleting risk: ${error.message}`);
    }

    // ============================================
    // COMMAND NOTES
    // ============================================
    async getAllCommands(): Promise<CommandNote[]> {
        const { data, error } = await supabase
            .from('command_notes')
            .select(`
                *,
                attachments(*)
            `)
            .eq('created_by', this.currentUserId)
            .order('created_at', { ascending: false });

        if (error) throw new Error(`Error fetching commands: ${error.message}`);

        return (data || []).map(c => ({
            id: c.id,
            command: c.command,
            description: c.description || '',
            category: c.category || '',
            createdAt: new Date(c.created_at).getTime(),
            attachments: (c.attachments || []).map((a: any) => ({
                id: a.id,
                label: a.label,
                mimeType: a.mime_type,
                data: a.data,
                size: a.size_bytes
            })),
            steps: c.steps || []
        }));
    }

    async saveCommand(command: CommandNote): Promise<void> {
        const dbCommand = {
            id: command.id,
            command: command.command,
            description: command.description,
            category: command.category,
            created_by: this.currentUserId,
            steps: command.steps || []
        };

        const { error } = await supabase
            .from('command_notes')
            .upsert([dbCommand]);

        if (error) throw new Error(`Error saving command: ${error.message}`);

        if (command.attachments && command.attachments.length > 0) {
            await this.saveAttachments(command.id, command.attachments, 'command');
        }
    }

    async deleteCommand(id: string): Promise<void> {
        const { error } = await supabase
            .from('command_notes')
            .delete()
            .eq('id', id);

        if (error) throw new Error(`Error deleting command: ${error.message}`);
    }

    // ============================================
    // HELPER METHODS
    // ============================================
    private transformTasksFromDB(dbTasks: any[]): Task[] {
        return dbTasks.map(t => ({
            id: t.id,
            projectId: t.project_id,
            title: t.title,
            description: t.description || '',
            status: t.status,
            priority: t.priority,
            type: t.type,
            createdAt: new Date(t.created_at).getTime(),
            startDate: t.start_date,
            endDate: t.end_date,
            estimate: t.estimate_value ? {
                value: t.estimate_value,
                unit: t.estimate_unit,
                normalizedValueHours: t.estimate_normalized_hours || 0
            } : undefined,
            ownerId: t.owner_id,
            assigneeId: t.assignee_id,
            tags: t.tags || [],
            requirementId: t.requirement_id,
            testCaseId: t.test_case_id,
            riskId: t.risk_id,
            attachments: (t.attachments || []).map((a: any) => ({
                id: a.id,
                label: a.label,
                mimeType: a.mime_type,
                data: a.data,
                size: a.size_bytes
            })),
            history: (t.history_entries || []).map((h: any) => ({
                id: h.id,
                timestamp: new Date(h.timestamp).getTime(),
                message: h.message,
                type: h.type as any,
                userId: h.user_id
            })),
            subtasks: (t.subtasks || []).map((st: any) => ({
                id: st.id,
                title: st.title,
                completed: st.completed,
                assigneeId: st.assignee_id,
                testCaseId: st.test_case_id
            }))
        }));
    }

    private transformTaskToDB(task: Task): any {
        return {
            id: task.id,
            project_id: (task.projectId === 'global' || !task.projectId) ? null : task.projectId,
            title: task.title,
            description: task.description,
            status: task.status,
            priority: task.priority,
            type: task.type,
            start_date: task.startDate || null,
            end_date: task.endDate || null,
            estimate_value: task.estimate?.value,
            estimate_unit: task.estimate?.unit,
            owner_id: task.ownerId || this.currentUserId || null,
            assignee_id: task.assigneeId || null,
            area_manager: task.areaManager,
            requirement_id: task.requirementId || null,
            test_case_id: task.testCaseId || null,
            risk_id: task.riskId || null,
            tags: task.tags,
            subtasks: task.subtasks,
            attachments: task.attachments,
            history: task.history
        };
    }

    // New method for suggestions
    async getSuggestions(field: string): Promise<string[]> {
        let table = 'tasks';
        let column = field;

        if (field === 'category') {
            table = 'command_notes';
        }

        const { data, error } = await supabase
            .from(table)
            .select(column)
            .not(column, 'is', null);

        if (error) return [];

        const values = data.map((item: any) => item[column]);
        return [...new Set(values)].filter(v => v && v.toString().length > 0) as string[];
    }
}

export const supabaseDB = new SupabaseDB();
