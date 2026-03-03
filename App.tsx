
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Plus, LayoutGrid, Search, Sparkles, CheckCircle, Users, Paperclip,
  X, Link as LinkIcon, Terminal, BookOpen, Trash2, Edit2, Copy, Zap,
  List as ListIcon, Calendar as CalendarIcon, ChevronLeft, ChevronRight,
  AlertCircle, History as HistoryIcon, Clock, Download, FileText, FileCode, FileImage,
  Info, Users2, ArrowRight, Image as ImageIcon, FolderKanban, Layers, Folder,
  CheckCircle2
} from 'lucide-react';

import { Task, TaskStatus, TaskPriority, TaskType, AIInsight, Attachment, AppView, CommandNote, CommandStep, HistoryEntry, Project, Alert, User, Estimate, UserRole, Requirement, TestCase, Risk } from './types';


import { STATUS_CONFIG, PRIORITY_COLORS } from './constants';
import { supabaseDB as db } from './supabaseDB';
import { supabase } from './supabaseClient';
import TaskCard from './components/TaskCard';
import AIInsightsPanel from './components/AIInsightsPanel';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import KanbanBoard from './components/KanbanBoard';
import ProjectModal from './components/ProjectModal';
import CommentsSection from './components/CommentsSection';
import ReportGenerator from './components/ReportGenerator';
import AlertsCenter from './components/AlertsCenter';
import SubtasksSection from './components/SubtasksSection';
import GoogleLogin from './components/GoogleLogin';
import UserSearch from './components/UserSearch';
import EstimationForm from './components/EstimationForm';
import RequirementsView from './components/RequirementsView';
import TestCenterView from './components/TestCenterView';
import RiskRegisterView from './components/RiskRegisterView';
import ReportingView from './components/ReportingView';
import TimelineView from './components/TimelineView';
import Toast from './components/Toast';
import OSTicketIntegration from './components/OSTicketIntegration';


import { getAIInsights, optimizeTaskDescription, explainCommand } from './services/geminiService';

import { generateUUID } from './utils';

type TaskModalTab = 'details' | 'team_files' | 'comments' | 'subtasks' | 'history' | 'traceability';


const App: React.FC = () => {
  const [view, setView] = useState<AppView>('kanban');
  const [cmdViewMode, setCmdViewMode] = useState<'cards' | 'list'>('list');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [commands, setCommands] = useState<CommandNote[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [userFilter, setUserFilter] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isInitializing, setIsInitializing] = useState(true);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Modals
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [activeTaskTab, setActiveTaskTab] = useState<TaskModalTab>('details');
  const [isCommandModalOpen, setIsCommandModalOpen] = useState(false);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);

  // Task Form State
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [risks, setRisks] = useState<Risk[]>([]);
  const [title, setTitle] = useState('');

  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>(TaskStatus.TO_RESOLVE);
  const [priority, setPriority] = useState<TaskPriority>(TaskPriority.MEDIUM);
  const [taskProjectId, setTaskProjectId] = useState<string>('global');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [stakeholders, setStakeholders] = useState<string[]>([]);
  const [newStakeholder, setNewStakeholder] = useState('');
  const [tags, setTags] = useState<string[]>([]);

  const [owner, setOwner] = useState('');
  const [areaManager, setAreaManager] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);

  // New Scrum & Delegation State
  const [ownerId, setOwnerId] = useState<string>('');
  const [assigneeId, setAssigneeId] = useState<string>('');
  const [estimate, setEstimate] = useState<Estimate | undefined>();
  const [linkedRequirementId, setLinkedRequirementId] = useState<string>('');
  const [linkedTestCaseId, setLinkedTestCaseId] = useState<string>('');
  const [linkedRiskId, setLinkedRiskId] = useState<string>('');

  const [currentUser, setCurrentUser] = useState<User | null>(null); // To be populated after Google Login
  const [isAuthenticated, setIsAuthenticated] = useState(false);


  // Project Form State
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  // Command Form State
  const [editingCommand, setEditingCommand] = useState<CommandNote | null>(null);
  const [cmdText, setCmdText] = useState('');
  const [cmdDesc, setCmdDesc] = useState('');
  const [cmdCategory, setCmdCategory] = useState('');
  const [cmdAttachments, setCmdAttachments] = useState<Attachment[]>([]);
  const [cmdSteps, setCmdSteps] = useState<CommandStep[]>([]);
  const [isExplaining, setIsExplaining] = useState(false);

  // Suggestions
  const [areaManagerSuggestions, setAreaManagerSuggestions] = useState<string[]>([]);
  const [tagSuggestions, setTagSuggestions] = useState<string[]>([]);
  const [categorySuggestions, setCategorySuggestions] = useState<string[]>([]);

  // IA State
  const [aiInsight, setAiInsight] = useState<AIInsight | null>(null);
  const [loadingAI, setLoadingAI] = useState(false);

  // Timeline State
  const [currentWeekStart, setCurrentWeekStart] = useState(() => {
    const d = new Date();
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  });

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      console.log('Evento de Autenticação:', _event);
      if (session?.user) {
        setIsAuthenticated(true);
        setCurrentUser({
          id: session.user.id,
          name: session.user.user_metadata.full_name || session.user.email?.split('@')[0] || 'User',
          email: session.user.email || '',
          role: UserRole.DEVELOPER, // Default role
          avatar_url: session.user.user_metadata.avatar_url
        });
        db.setCurrentUser(session.user.id);
      } else {
        setIsAuthenticated(false);
        setCurrentUser(null);
        db.setCurrentUser(null);
        setIsInitializing(false); // Libera o estado de carregamento para mostrar o login
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Default to current user when they first log in
  useEffect(() => {
    if (currentUser && userFilter === null && isInitializing) {
      setUserFilter(currentUser.id);
    }
  }, [currentUser, isInitializing]); // Removed userFilter from dependencies to avoid reverting

  // Initialize data only when authenticated
  useEffect(() => {
    const initData = async () => {
      if (!isAuthenticated || !currentUser) return;

      const timeout = new Promise((_, reject) =>
        setTimeout(() => reject('Timeout de inicialização exceedido'), 8000)
      );

      let loadedTasks: Task[] = [];
      let loadedCmds: CommandNote[] = [];
      let loadedProjects: Project[] = [];
      let loadedAlerts: Alert[] = [];
      let loadedReqs: Requirement[] = [];
      let loadedTests: TestCase[] = [];
      let loadedRisks: Risk[] = [];
      let loadedUsers: User[] = [];

      try {
        console.log('Iniciando carregamento de dados do utilizador:', currentUser.id);
        await Promise.race([db.init(), timeout]);
        console.log('Conexão DB estabelecida. Procurando tarefas, projetos e utilizadores...');

        [loadedTasks, loadedCmds, loadedProjects, loadedAlerts, loadedReqs, loadedTests, loadedRisks, loadedUsers] = await Promise.all([
          db.getAllTasks(),
          db.getAllCommands(),
          db.getAllProjects(),
          db.getAllAlerts(),
          db.getAllRequirements(),
          db.getAllTestCases(),
          db.getAllRisks(),
          db.getAllUsers()
        ]);

        console.log(`Dados carregados: ${loadedTasks.length} tasks, ${loadedProjects.length} projetos, ${loadedUsers.length} utilizadores.`);

        // Ensure at least one project exists
        if (loadedProjects.length === 0) {
          console.log('Nenhum projeto encontrado. Tentando criar ou localizar projeto padrão...');
          const defaultProject: Project = {
            id: generateUUID(),
            name: 'Geral',
            key: 'GER',
            description: 'Projeto padrão para atividades gerais.',
            color: '#3b82f6',
            createdAt: Date.now(),
            ownerId: currentUser.id,
            members: [currentUser.id]
          };
          try {
            await db.saveProject(defaultProject);
            loadedProjects = [defaultProject];
          } catch (saveErr: any) {
            if (saveErr.message?.includes('projects_key_key')) {
              console.log('Projeto GER já existe, mas usuário não é membro. Tentando carregar novamente.');
              // This might happen if RLS is strict. If the user can't see GER, they can't be member.
              // For now, let's just proceed with empty projects if we can't create/see any.
            } else {
              throw saveErr;
            }
          }
        }

        setTasks(loadedTasks);
        setCommands(loadedCmds);
        setProjects(loadedProjects);
        setAlerts(loadedAlerts);
        setRequirements(loadedReqs);
        setTestCases(loadedTests);
        setRisks(loadedRisks);
        setUsers(loadedUsers);

        // Update currentUser with real role from loadedUsers
        const me = loadedUsers.find(u => u.id === currentUser?.id);
        if (me && currentUser) {
          setCurrentUser({ ...currentUser, role: me.role });
        }

        // Initial suggestions
        const areas = await db.getSuggestions('area_manager');
        const tg = await db.getSuggestions('tags');
        const cats = await db.getSuggestions('category');
        setAreaManagerSuggestions(areas);
        setTagSuggestions(tg);
        setCategorySuggestions(cats);

      } catch (err: any) {
        console.error('Falha ao inicializar sistema:', err);
        window.alert(`Falha crítica na inicialização: ${err.message || String(err)}. Por favor, recarregue a página.`);
      } finally {
        setIsSaving(false);
        setIsInitializing(false);
        // Run health check after initialization
        setTimeout(() => checkSystemHealth(loadedTasks, loadedRisks, loadedTests, currentUser?.id || ''), 2000);
      }
    };
    initData();
  }, [isAuthenticated, currentUser?.id]);

  const checkSystemHealth = async (loadedTasks: Task[], loadedRisks: Risk[], loadedTests: TestCase[], currentUserId: string) => {
    const newAlerts: Alert[] = [];
    const today = new Date().toISOString().split('T')[0];

    // 1. Check Overdue
    const overdue = loadedTasks.filter(t => t.endDate && t.endDate < today && t.status !== TaskStatus.DONE && t.status !== TaskStatus.RESOLVED);
    if (overdue.length > 0) {
      newAlerts.push({
        id: generateUUID(),
        userId: currentUserId,
        type: 'error',
        title: 'Alerta de Atraso',
        message: `Existem ${overdue.length} tarefas com o prazo expirado que requerem atenção imediata.`,
        timestamp: Date.now(),
        read: false
      });
    }

    // 2. Check Critical Risks
    const criticalRisks = loadedRisks.filter(r => r.score >= 15 && (!r.mitigationPlan || r.mitigationPlan.length < 10));
    if (criticalRisks.length > 0) {
      newAlerts.push({
        id: generateUUID(),
        userId: currentUserId,
        type: 'warning',
        title: 'Riscos Sem Mitigação',
        message: `Existem ${criticalRisks.length} riscos críticos sem plano de mitigação adequado.`,
        timestamp: Date.now(),
        read: false
      });
    }

    // 3. Check Failed Tests
    const failedTests = loadedTests.filter(t => t.lastRunStatus === 'Fail');
    if (failedTests.length > 0) {
      newAlerts.push({
        id: generateUUID(),
        userId: currentUserId,
        type: 'error',
        title: 'Falha em Qualidade',
        message: `${failedTests.length} casos de teste falharam na última execução. Verifique o Test Center.`,
        timestamp: Date.now(),
        read: false
      });
    }

    for (const alert of newAlerts) {
      const exists = alerts.some(a => a.title === alert.title && new Date(a.timestamp).toDateString() === new Date().toDateString());
      if (!exists) {
        await db.saveAlert(alert);
        setAlerts(prev => [alert, ...prev]);
      }
    }
  };

  const fetchAIInsights = useCallback(async () => {
    if (tasks.length === 0) return;
    setLoadingAI(true);
    const insights = await getAIInsights(tasks);
    setAiInsight(insights);
    setLoadingAI(false);
  }, [tasks]);

  const addHistoryEntry = (task: Task, message: string, type: HistoryEntry['type']): Task => {
    const entry: HistoryEntry = {
      id: generateUUID(),
      timestamp: Date.now(),
      message,
      type,
      userId: currentUser?.id
    };
    return {
      ...task,
      history: [entry, ...(task.history || [])]
    };
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const target = e.currentTarget as HTMLElement;
    target.classList.add('bg-blue-50/50', 'border-blue-300');
  };

  const handleDragLeave = (e: React.DragEvent) => {
    const target = e.currentTarget as HTMLElement;
    target.classList.remove('bg-blue-50/50', 'border-blue-300');
  };

  const handleDropStatus = (e: React.DragEvent, newStatus: TaskStatus) => {
    e.preventDefault();
    const target = e.currentTarget as HTMLElement;
    target.classList.remove('bg-blue-50/50', 'border-blue-300');

    const taskId = e.dataTransfer.getData('taskId');
    if (!taskId) return;

    const task = tasks.find(t => t.id === taskId);
    if (task && task.status !== newStatus) {
      const message = `Movido para "${STATUS_CONFIG[newStatus].label}" via Kanban.`;
      const updatedTask = addHistoryEntry({ ...task, status: newStatus }, message, 'status');
      handleUpdateTask(updatedTask);
    }
  };

  const handleDropDate = (e: React.DragEvent, newEndDate: string) => {
    e.preventDefault();
    const target = e.currentTarget as HTMLElement;
    target.classList.remove('bg-blue-50/50', 'border-blue-300');

    const taskId = e.dataTransfer.getData('taskId');
    if (!taskId) return;

    const task = tasks.find(t => t.id === taskId);
    if (task && task.endDate !== newEndDate) {
      const oldDate = task.endDate || 'Sem data';
      const message = `Fim da actividade alterado de ${oldDate} para ${newEndDate} na Agenda.`;
      const updatedTask = addHistoryEntry({ ...task, endDate: newEndDate }, message, 'date');
      handleUpdateTask(updatedTask);
    }
  };

  const handleOpenTaskModal = (task?: Task) => {
    if (task) {
      setEditingTask(task);
      setTitle(task.title);
      setDescription(task.description);
      setStatus(task.status);
      setPriority(task.priority);
      setTaskProjectId(task.projectId || 'global');
      setStartDate(task.startDate || '');
      setEndDate(task.endDate || '');
      setStakeholders(task.stakeholders || []);
      setOwner(task.owner || '');
      setAreaManager(task.areaManager || '');
      setAttachments(task.attachments || []);
      setOwnerId(task.ownerId || '');
      setAssigneeId(task.assigneeId || '');
      setEstimate(task.estimate);
      setTags(task.tags || []);
      setLinkedRequirementId(task.requirementId || '');
      setLinkedTestCaseId(task.testCaseId || '');
      setLinkedRiskId(task.riskId || '');
    } else {
      setEditingTask(null);
      setTitle('');
      setDescription('');
      setStatus(prev => (prev === TaskStatus.TODO || prev === TaskStatus.TO_RESOLVE || !prev) ? TaskStatus.TODO : prev);
      setPriority(TaskPriority.MEDIUM);
      setTaskProjectId('global');
      setStartDate('');
      setEndDate('');
      setStakeholders([]);
      setOwner('');
      setAreaManager('');
      setAttachments([]);
      setOwnerId(currentUser?.id || '');
      setAssigneeId('');
      setEstimate(undefined);
      setTags([]);
      setLinkedRequirementId('');
      setLinkedTestCaseId('');
      setLinkedRiskId('');
    }
    setActiveTaskTab('details');
    setIsTaskModalOpen(true);
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);

    try {
      if (!title.trim()) {
        await handleAddAlert({
          type: 'error',
          title: 'Campo Obrigatório',
          message: 'O título da actividade não pode estar vazio.'
        });
        return;
      }

      const effectiveProjectId = taskProjectId === 'global' ? (projects[0]?.id) : taskProjectId;
      const effectiveOwnerId = ownerId || currentUser?.id;

      if (!effectiveProjectId || !effectiveOwnerId) {
        await handleAddAlert({
          type: 'error',
          title: 'Configuração Incompleta',
          message: 'Não foi possível identificar o projeto ou o autor da atividade.'
        });
        return;
      }

      const taskData = {
        title, description, status, priority,
        projectId: effectiveProjectId,
        owner, areaManager,
        startDate, endDate, stakeholders, attachments,
        ownerId: effectiveOwnerId,
        assigneeId: assigneeId || null,
        estimate, tags,
        requirementId: linkedRequirementId || null,
        testCaseId: linkedTestCaseId || null,
        riskId: linkedRiskId || null
      };

      if (editingTask) {
        let updatedTask = { ...editingTask, ...taskData };

        // Add history entries for critical changes
        if (editingTask.status !== status) {
          updatedTask = addHistoryEntry(updatedTask, `Estado atualizado para ${STATUS_CONFIG[status].label}`, 'status');
        }
        if (editingTask.endDate !== endDate) updatedTask = addHistoryEntry(updatedTask, `Data de fim alterada para ${endDate || 'Nenhuma'}`, 'date');

        await db.saveTask(updatedTask);
        setTasks(prev => prev.map(t => t.id === editingTask.id ? updatedTask : t));

        await handleAddAlert({
          type: 'info',
          title: 'Actividade Atualizada',
          message: `A actividade "${title}" foi modificada com sucesso (${STATUS_CONFIG[status].label}).`
        });
      } else {
        const newTask: Task = {
          id: generateUUID(),
          ...taskData,
          type: TaskType.TASK,
          subtasks: [],
          tags,
          createdAt: Date.now(),
          history: [{ id: generateUUID(), timestamp: Date.now(), message: 'Actividade criada', type: 'creation' }]
        };

        await db.saveTask(newTask);
        setTasks(prev => [...prev, newTask]);

        // Notify Assignee if assigned to someone else
        if (newTask.assigneeId && newTask.assigneeId !== currentUser?.id) {
          handleAddAlert({
            type: 'info',
            title: 'Atribuição de Actividade',
            message: `${currentUser?.name} atribuiu-te a actividade: "${title}"`,
            userId: newTask.assigneeId
          });
        }

        await handleAddAlert({
          type: 'success',
          title: 'Nova Actividade Criada',
          message: `A actividade "${title}" foi adicionada ao backlog com prioridade ${newTask.priority}.`
        });
      }
      setIsTaskModalOpen(false);
    } catch (error: any) {
      console.error('Erro ao guardar tarefa:', error);
      await handleAddAlert({
        type: 'error',
        title: 'Falha ao Sincronizar',
        message: `Não foi possível guardar as alterações em "${title}": ${error.message || 'Erro de rede'}`
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, target: 'task' | 'command') => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('O ficheiro é demasiado grande. O limite máximo é 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      const newAttachment: Attachment = {
        id: generateUUID(),
        label: file.name,
        mimeType: file.type,
        size: file.size,
        data: base64
      };

      if (target === 'task') {
        setAttachments(prev => [...prev, newAttachment]);
        if (editingTask) {
          const message = `Ficheiro "${file.name}" anexado.`;
          setTasks(prev => prev.map(t => t.id === editingTask.id ? addHistoryEntry({ ...t, attachments: [...t.attachments, newAttachment] }, message, 'file') : t));
        }
      } else {
        setCmdAttachments(prev => [...prev, newAttachment]);
      }
    };
    reader.readAsDataURL(file);
  };

  const downloadFile = (att: Attachment) => {
    const link = document.createElement('a');
    link.href = att.data;
    link.download = att.label;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleUpdateTask = async (updatedTask: Task) => {
    // Optimistic update
    const previousTasks = [...tasks];
    const previousEditingTask = editingTask ? { ...editingTask } : null;

    setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t));
    if (editingTask?.id === updatedTask.id) setEditingTask(updatedTask);

    try {
      await db.saveTask(updatedTask);
    } catch (error) {
      console.error('Erro ao atualizar tarefa:', error);
      // Revert on error
      setTasks(previousTasks);
      if (previousEditingTask) setEditingTask(previousEditingTask);

      await handleAddAlert({
        type: 'error',
        title: 'Erro de Atualização',
        message: 'Não foi possível salvar as alterações. Verifique a sua ligação.'
      });
    }
  };

  const handleMoveTaskStatus = async (task: Task) => {
    const statuses = Object.values(TaskStatus);
    const currentIdx = statuses.indexOf(task.status);
    const nextIdx = (currentIdx + 1) % statuses.length;
    const newStatus = statuses[nextIdx];
    const config = STATUS_CONFIG[newStatus as keyof typeof STATUS_CONFIG];
    const label = config ? config.label : newStatus;
    const message = `Estado alterado para ${label}.`;

    const updatedTask = addHistoryEntry({ ...task, status: newStatus }, message, 'status');
    await handleUpdateTask(updatedTask);
  };

  const handleOpenCommandModal = (cmd?: CommandNote) => {
    if (cmd) {
      setEditingCommand(cmd);
      setCmdText(cmd.command);
      setCmdDesc(cmd.description);
      setCmdCategory(cmd.category);
      setCmdAttachments(cmd.attachments || []);
      setCmdSteps(cmd.steps || []);
    } else {
      setEditingCommand(null);
      setCmdText('');
      setCmdDesc('');
      setCmdCategory('');
      setCmdAttachments([]);
      setCmdSteps([]);
    }
    setIsCommandModalOpen(true);
  };

  const handleSaveCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cmdText || isSaving) return;
    setIsSaving(true);
    try {
      const cmdData = {
        command: cmdText,
        description: cmdDesc,
        category: cmdCategory,
        attachments: cmdAttachments,
        steps: cmdSteps
      };
      if (editingCommand) {
        const updated = { ...editingCommand, ...cmdData };
        await db.saveCommand(updated);
        setCommands(prev => prev.map(c => c.id === editingCommand.id ? updated : c));
        await handleAddAlert({
          type: 'info',
          title: 'Snippet Atualizado',
          message: `As alterações no comando em "${cmdCategory}" foram guardadas.`
        });
      } else {
        const newCmd: CommandNote = {
          id: generateUUID(),
          ...cmdData,
          authorId: currentUser?.id,
          createdAt: Date.now()
        };
        await db.saveCommand(newCmd);
        setCommands(prev => [newCmd, ...prev]);
        await handleAddAlert({
          type: 'success',
          title: 'Novo Comando Registado',
          message: `O snippet para "${cmdCategory}" foi adicionado à biblioteca.`
        });
      }
    } catch (error: any) {
      console.error('Erro ao guardar comando:', error);
      await handleAddAlert({
        type: 'error',
        title: 'Erro ao Guardar',
        message: `Não foi possível guardar o comando: ${error.message || 'Erro desconhecido'}`
      });
    } finally {
      setIsSaving(false);
    }
    setIsCommandModalOpen(false);
  };

  const addCmdStep = () => {
    setCmdSteps(prev => [...prev, { id: generateUUID(), command: '', description: '' }]);
  };

  const updateCmdStep = (id: string, field: keyof CommandStep, value: string) => {
    setCmdSteps(prev => prev.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const removeCmdStep = (id: string) => {
    setCmdSteps(prev => prev.filter(s => s.id !== id));
  };

  const handleDeleteTask = async (id: string) => {
    if (confirm('Eliminar permanentemente?')) {
      await db.deleteTask(id);
      setTasks(prev => prev.filter(t => t.id !== id));
    }
  };

  const handleExplainCmd = async () => {
    if (!cmdText) return;
    setIsExplaining(true);
    const explanation = await explainCommand(cmdText);
    setCmdDesc(explanation);
    setIsExplaining(false);
  };

  const handleOpenProjectModal = (project?: Project) => {
    setEditingProject(project || null);
    setIsProjectModalOpen(true);
  };

  const handleSaveProject = async (project: Project) => {
    if (!currentUser) {
      window.alert('Erro: Tem de estar ligado para criar um projeto.');
      return;
    }

    if (isSaving) return;
    setIsSaving(true);

    const projectWithMetaData: Project = {
      ...project,
      ownerId: project.ownerId || currentUser.id,
      members: (project.members && project.members.length > 0) ? project.members : [currentUser.id]
    };

    console.log('🏁 Iniciando gravação do projeto:', projectWithMetaData.name);

    try {
      await db.saveProject(projectWithMetaData);

      if (editingProject) {
        setProjects(prev => prev.map(p => p.id === project.id ? projectWithMetaData : p));
      } else {
        setProjects(prev => [...prev, projectWithMetaData]);
      }

      setIsProjectModalOpen(false);

      await handleAddAlert({
        type: editingProject ? 'info' : 'success',
        title: editingProject ? 'Projeto Atualizado' : 'Novo Projeto Criado',
        message: editingProject
          ? `As definições do projeto "${project.name}" foram atualizadas.`
          : `O projeto "${project.name}" foi registado no sistema.`
      });

      console.log('✅ Projeto guardado com sucesso');
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error('❌ Erro fatal ao guardar projeto:', errorMsg);

      // FALLBACK ALERT: Se o sistema de toasts falhar, o utilizador vê este window.alert
      window.alert(`ERRO AO GUARDAR PROJETO: ${errorMsg}`);

      await handleAddAlert({
        type: 'error',
        title: 'Erro de Gravação',
        message: `Não foi possível guardar o projeto: ${errorMsg}`
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleImportOSTicketTask = async (task: Task) => {
    try {
      await db.saveTask(task);
      setTasks(prev => [task, ...prev]);
      await handleAddAlert({
        type: 'success',
        title: 'Ticket Integrado',
        message: `O ticket foi convertido em atividade e atribuído com IA.`
      });
    } catch (error: any) {
      await handleAddAlert({
        type: 'error',
        title: 'Erro na Integração',
        message: `Falha ao importar ticket: ${error.message}`
      });
    }
  };

  const handleUpdateUserRole = async (userId: string, newRole: UserRole) => {
    try {
      const updatedUsers = users.map(u => u.id === userId ? { ...u, role: newRole } : u);
      setUsers(updatedUsers);
      if (currentUser && currentUser.id === userId) {
        setCurrentUser({ ...currentUser, role: newRole });
      }

      await (db as any).updateUserRole(userId, newRole);

      await handleAddAlert({
        type: 'success',
        title: 'Perfil Atualizado',
        message: `A sua função foi alterada para ${newRole}.`
      });
    } catch (error: any) {
      await handleAddAlert({
        type: 'error',
        title: 'Erro ao Atualizar',
        message: error.message
      });
    }
  };

  const handleProjectClick = (projectId: string) => {
    setSelectedProjectId(projectId);
    setView('kanban'); // Navigate to Kanban to see activities
  };

  const handleDeleteProject = async (id: string) => {
    const project = projects.find(p => p.id === id);
    if (confirm(`Eliminar o projecto "${project?.name}" e todas as suas actividades permanentemente?`)) {
      try {
        await db.deleteProject(id);
        setProjects(prev => prev.filter(p => p.id !== id));
        const tasksToDelete = tasks.filter(t => t.projectId === id);
        for (const t of tasksToDelete) await db.deleteTask(t.id);
        setTasks(prev => prev.filter(t => t.projectId !== id));

        await handleAddAlert({
          type: 'warning',
          title: 'Projeto Removido',
          message: `O projeto "${project?.name}" e ${tasksToDelete.length} actividades foram eliminados.`
        });
      } catch (error: any) {
        await handleAddAlert({
          type: 'error',
          title: 'Erro ao Eliminar',
          message: `Falha ao remover projeto: ${error.message}`
        });
      }
    }
  };

  const handleDeleteCommand = async (id: string) => {
    const cmd = commands.find(c => c.id === id);
    if (confirm('Eliminar permanentemente este snippet?')) {
      try {
        await db.deleteCommand(id);
        setCommands(prev => prev.filter(c => c.id !== id));
        await handleAddAlert({
          type: 'info',
          title: 'Comando Removido',
          message: `O snippet "${cmd?.command.substring(0, 20)}..." foi excluído.`
        });
      } catch (error: any) {
        await handleAddAlert({
          type: 'error',
          title: 'Erro ao Eliminar',
          message: `Falha ao remover comando: ${error.message}`
        });
      }
    }
  };

  const handleAddAlert = async (alert: Omit<Alert, 'id' | 'timestamp' | 'read' | 'userId'> & { userId?: string }) => {
    try {
      const newAlert: Alert = {
        ...alert,
        id: generateUUID(),
        userId: alert.userId || currentUser?.id || 'system',
        timestamp: Date.now(),
        read: false
      };

      // Update UI immediately so the user sees something
      setAlerts(prev => [newAlert, ...prev]);

      // Attempt background save, but don't let it block or crash the UI
      db.saveAlert(newAlert).catch(err => {
        console.error('Pode ignorar: Alerta não guardado na DB:', err);
      });
    } catch (err) {
      console.error('Falha crítica ao criar alerta:', err);
    }
  };

  const handleDeleteAlert = async (id: string) => {
    try {
      await db.deleteAlert(id);
      setAlerts(prev => prev.filter(a => a.id !== id));
    } catch (err) {
      console.error('Falha ao eliminar alerta:', err);
    }
  };

  const handleMarkAlertAsRead = async (id: string) => {
    try {
      await db.markAlertAsRead(id);
      setAlerts(prev => prev.map(a => a.id === id ? { ...a, read: true } : a));
    } catch (err) {
      console.error('Falha ao marcar alerta como lido:', err);
      // Fallback UI update anyway
      setAlerts(prev => prev.map(a => a.id === id ? { ...a, read: true } : a));
    }
  };

  const handleClearAlerts = async () => {
    for (const a of alerts) await db.deleteAlert(a.id);
    setAlerts([]);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    handleAddAlert({
      type: 'success',
      title: 'Copiado',
      message: 'Comando copiado para a área de transferência.'
    });
  };

  const weekDays = useMemo(() => {
    const days = [];
    for (let i = 0; i < 5; i++) {
      const d = new Date(currentWeekStart);
      d.setDate(currentWeekStart.getDate() + i);
      days.push({
        date: d,
        iso: d.toISOString().split('T')[0],
        label: d.toLocaleDateString('pt-PT', { day: '2-digit', month: 'short' }),
        weekday: d.toLocaleDateString('pt-PT', { weekday: 'short' }).replace('.', '')
      });
    }
    return days;
  }, [currentWeekStart]);

  const changeWeek = (direction: number) => {
    const next = new Date(currentWeekStart);
    next.setDate(currentWeekStart.getDate() + (direction * 7));
    setCurrentWeekStart(next);
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter(t => {
      const matchesSearch = (t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.description.toLowerCase().includes(searchQuery.toLowerCase()));

      if (!matchesSearch) return false;

      if (selectedProjectId && t.projectId !== selectedProjectId) return false;

      if (userFilter === 'unassigned') {
        return !t.assigneeId && !t.ownerId;
      }

      return !userFilter || t.assigneeId === userFilter || t.ownerId === userFilter;
    });
  }, [tasks, userFilter, searchQuery, selectedProjectId]);

  const boardTasks = useMemo(() => {
    return tasks.filter(t => {
      const matchesSearch = (t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.description.toLowerCase().includes(searchQuery.toLowerCase()));

      if (!matchesSearch) return false;

      if (selectedProjectId && t.projectId !== selectedProjectId) return false;

      if (userFilter === 'unassigned') {
        return !t.assigneeId && !t.ownerId;
      }

      return !userFilter || t.assigneeId === userFilter || t.ownerId === userFilter;
    });
  }, [tasks, userFilter, searchQuery, selectedProjectId]);

  const filteredRequirements = useMemo(() => {
    return requirements.filter(r =>
      (r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.description.toLowerCase().includes(searchQuery.toLowerCase())) &&
      (!selectedProjectId || r.projectId === selectedProjectId) &&
      (!userFilter || r.ownerId === userFilter || tasks.some(t => t.requirementId === r.id && (t.assigneeId === userFilter || t.ownerId === userFilter)))
    );
  }, [requirements, userFilter, searchQuery, tasks, selectedProjectId]);

  const filteredTestCases = useMemo(() => {
    return testCases.filter(tc =>
      (tc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tc.description.toLowerCase().includes(searchQuery.toLowerCase())) &&
      (!selectedProjectId || tc.projectId === selectedProjectId) &&
      (!userFilter || tc.ownerId === userFilter || tasks.some(t => t.testCaseId === tc.id && (t.assigneeId === userFilter || t.ownerId === userFilter)))
    );
  }, [testCases, userFilter, searchQuery, tasks, selectedProjectId]);

  const filteredRisks = useMemo(() => {
    return risks.filter(rk =>
      (rk.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        rk.description.toLowerCase().includes(searchQuery.toLowerCase())) &&
      (!selectedProjectId || rk.projectId === selectedProjectId) &&
      (!userFilter || rk.ownerId === userFilter || tasks.some(t => t.riskId === rk.id && (t.assigneeId === userFilter || t.ownerId === userFilter)))
    );
  }, [risks, userFilter, searchQuery, tasks, selectedProjectId]);

  const pendingTasks = tasks.filter(t => t.status !== TaskStatus.RESOLVED)
    .sort((a, b) => (a.endDate || '').localeCompare(b.endDate || ''));

  const filteredCommands = commands.filter(c =>
    c.command.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white p-8">
        <div className="bg-blue-600 p-4 rounded-3xl mb-6 animate-pulse">
          <CheckCircle className="w-12 h-12" />
        </div>
        <h1 className="text-2xl font-black tracking-tighter">Nexo</h1>
        <p className="text-slate-400 text-xs mt-3 uppercase tracking-[0.2em] font-black">A carregar sistema...</p>
      </div>
    );
  }

  return (
    <>
      {!isAuthenticated ? (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.1),transparent_50%)]">
          <GoogleLogin />
        </div>
      ) : (
        <Layout
          currentView={view}
          onViewChange={setView}
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          currentUser={currentUser}
          userFilter={userFilter}
          onUserFilterChange={setUserFilter}
          users={users}
          unreadCount={alerts.filter(a => !a.read).length}
          projectFilter={selectedProjectId}
          onProjectFilterChange={setSelectedProjectId}
          projects={projects}
        >


          {view === 'dashboard' && (
            <div className="space-y-10">
              <Dashboard
                tasks={filteredTasks}
                onTaskClick={handleOpenTaskModal}
                requirements={filteredRequirements}
                testCases={testCases}
                risks={risks}
              />
              <ReportGenerator tasks={filteredTasks} />
            </div>
          )}


          {view === 'kanban' && (
            <div className="space-y-10">
              <AIInsightsPanel insight={aiInsight} loading={loadingAI} onRefresh={fetchAIInsights} />
              {console.log('Renderizando KanbanBoard. Total tasks:', tasks.length, 'Filtered tasks:', filteredTasks.length, 'Search query:', searchQuery)}
              <KanbanBoard
                tasks={boardTasks}
                users={users}
                onTaskMove={async (taskId, newStatus) => {
                  const task = tasks.find(t => t.id === taskId);
                  if (task && task.status !== newStatus) {
                    const message = `Movido para "${STATUS_CONFIG[newStatus].label}" via Kanban.`;
                    const updatedTask = addHistoryEntry({ ...task, status: newStatus }, message, 'status');
                    await handleUpdateTask(updatedTask);
                  }
                }}
                onTaskClick={handleOpenTaskModal}
                onAddTask={(status) => {
                  setEditingTask(null);
                  setTitle('');
                  setDescription('');
                  setStatus(status);
                  setPriority(TaskPriority.MEDIUM);
                  setTaskProjectId('global');
                  setStartDate('');
                  setEndDate('');
                  setStakeholders([]);
                  setOwner('');
                  setAreaManager('');
                  setAttachments([]);
                  setOwnerId(currentUser?.id || '');
                  setAssigneeId('');
                  setEstimate(undefined);
                  setTags([]);
                  setLinkedRequirementId('');
                  setLinkedTestCaseId('');
                  setLinkedRiskId('');
                  setActiveTaskTab('details');
                  setIsTaskModalOpen(true);
                }}
              />
            </div>
          )}

          {view === 'backlog' && (
            <div className="max-w-6xl mx-auto space-y-8">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">Project Backlog</h2>
                  <p className="text-sm text-slate-500 font-bold mt-1 uppercase tracking-widest opacity-60">Grooming and planning space</p>
                </div>
                <button
                  onClick={() => {
                    setStatus(TaskStatus.TODO);
                    handleOpenTaskModal();
                  }}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-blue-500/20 transition-all active:scale-95 flex items-center gap-2"
                >
                  <Plus size={18} /> Nova Actividade
                </button>
              </div>

              <div className="glass-card p-8">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredTasks.filter(t => t.status === TaskStatus.TO_RESOLVE || t.status === TaskStatus.TODO).map(task => (

                    <div key={task.id} className="bg-slate-800/40 border border-slate-700/50 p-5 rounded-2xl hover:bg-slate-800/60 hover:border-blue-500/30 transition-all cursor-pointer group backdrop-blur-sm" onClick={() => handleOpenTaskModal(task)}>
                      <div className="flex justify-between items-start mb-3">
                        <span className={`text-[9px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wider ${PRIORITY_COLORS[task.priority]}`}>
                          {task.priority}
                        </span>
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{task.id.slice(0, 6)}</span>
                      </div>
                      <h4 className="font-black text-slate-200 text-sm mb-2 line-clamp-2 group-hover:text-blue-400 transition-colors">{task.title}</h4>
                      <p className="text-xs text-slate-400 font-medium line-clamp-2 mb-4">{task.description}</p>
                      <div className="flex items-center justify-between pt-3 border-t border-slate-700/50">
                        <div className="flex gap-2">
                          {(() => {
                            const taskOwner = users.find(u => u.id === task.ownerId);
                            const taskAssignee = users.find(u => u.id === task.assigneeId);
                            return (
                              <>
                                <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-white text-[10px] font-black overflow-hidden border border-slate-700" title={`Dono: ${taskOwner?.name || 'Não Identificado'}`}>
                                  {taskOwner?.avatarUrl ? (
                                    <img src={taskOwner.avatarUrl} alt={taskOwner.name} className="w-full h-full object-cover" />
                                  ) : (
                                    (taskOwner?.name?.[0] || task.owner?.[0] || 'U').toUpperCase()
                                  )}
                                </div>
                                {taskAssignee && (
                                  <div className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center text-white text-[10px] font-black overflow-hidden border border-slate-700" title={`Responsável: ${taskAssignee.name}`}>
                                    {taskAssignee.avatarUrl ? (
                                      <img src={taskAssignee.avatarUrl} alt={taskAssignee.name} className="w-full h-full object-cover" />
                                    ) : (
                                      taskAssignee.name[0].toUpperCase()
                                    )}
                                  </div>
                                )}
                              </>
                            );
                          })()}
                        </div>
                        <span className="text-[10px] font-black text-slate-500 uppercase">{STATUS_CONFIG[task.status].label}</span>
                      </div>
                    </div>
                  ))}
                  {filteredTasks.filter(t => t.status === TaskStatus.TO_RESOLVE || t.status === TaskStatus.TODO).length === 0 && (
                    <div className="col-span-full py-20 flex flex-col items-center justify-center text-slate-500 opacity-50 bg-slate-900/20 rounded-3xl border-2 border-dashed border-slate-800">
                      <Layers size={48} className="mb-4 opacity-20" />
                      <p className="font-black uppercase tracking-[0.2em] text-xs">Nenhuma actividade no backlog</p>
                      <p className="text-[10px] font-bold mt-2">Tente mudar os filtros ou adicione uma nova tarefa.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {view === 'timeline' && (
            <div className="space-y-8">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">Timeline</h2>
                  <p className="text-sm text-slate-500 font-bold mt-1 uppercase tracking-widest opacity-60">Weekly schedule visualization</p>
                </div>
                <div className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-1.5 flex shadow-lg backdrop-blur-md">
                  <button onClick={() => changeWeek(-1)} className="p-2.5 hover:bg-slate-700/50 rounded-xl text-slate-400 hover:text-white transition-colors"><ChevronLeft className="w-5 h-5" /></button>
                  <div className="px-6 py-2.5 text-xs font-black text-slate-300 min-w-[180px] text-center uppercase tracking-widest flex items-center justify-center">
                    {weekDays[0].label} — {weekDays[4].label}
                  </div>
                  <button onClick={() => changeWeek(1)} className="p-2.5 hover:bg-slate-700/50 rounded-xl text-slate-400 hover:text-white transition-colors"><ChevronRight className="w-5 h-5" /></button>
                </div>
              </div>

              <div className="glass-card overflow-hidden rounded-[2rem]">
                <div className="grid grid-cols-5 border-b border-slate-700/50 bg-slate-900/40">
                  {weekDays.map(day => (
                    <div key={day.iso} className="p-4 text-center border-r last:border-r-0 border-slate-700/50">
                      <span className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">{day.weekday}</span>
                      <span className="text-xs font-black text-slate-200">{day.label}</span>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-5 min-h-[500px] divide-x divide-slate-50">
                  {weekDays.map(day => (
                    <div
                      key={day.iso}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={(e) => handleDropDate(e, day.iso)}
                      className="p-4 space-y-3 bg-slate-900/20 backdrop-blur-sm min-h-[400px]"
                    >
                      {filteredTasks
                        .filter(t => t.endDate === day.iso)
                        .map(task => (
                          <div
                            key={task.id}
                            draggable
                            onDragStart={(e) => e.dataTransfer.setData('taskId', task.id)}
                            className="p-4 bg-slate-800/60 rounded-2xl border border-slate-700/50 cursor-pointer hover:bg-slate-700/60 hover:border-blue-500/50 transition-all group shadow-sm"
                            onClick={() => handleOpenTaskModal(task)}
                          >
                            <div className="flex items-start justify-between mb-2">
                              <h6 className="text-xs font-black text-slate-200 line-clamp-2 flex-1 group-hover:text-blue-400 transition-colors">{task.title}</h6>
                              <span className={`text-[8px] font-black px-2 py-0.5 rounded-lg uppercase ml-2 ${PRIORITY_COLORS[task.priority]}`}>
                                {task.priority}
                              </span>
                            </div>
                            {task.owner && (
                              <div className="flex items-center gap-1.5 mt-2">
                                <div className="w-4 h-4 rounded-full bg-blue-600 flex items-center justify-center text-white text-[8px] font-black">
                                  {task.owner[0].toUpperCase()}
                                </div>
                                <span className="text-[9px] text-slate-400 font-bold">{task.owner}</span>
                              </div>
                            )}
                          </div>
                        ))}
                      {filteredTasks.filter(t => t.endDate === day.iso).length === 0 && (
                        <div className="flex items-center justify-center h-32 text-slate-600">
                          <p className="text-[10px] font-bold uppercase tracking-wider opacity-40">Sem tarefas</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {view === 'commands' && (
            <div className="max-w-6xl mx-auto space-y-8">
              <div className="flex justify-between items-end">
                <div>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">Comandos</h2>
                  <p className="text-sm text-slate-500 font-bold mt-1 uppercase tracking-widest opacity-60">Snippets e Referências</p>
                </div>
                <div className="flex items-center gap-4">
                  {/* Category Filter */}
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="px-4 py-2 bg-slate-800 border-2 border-slate-700 rounded-xl text-sm font-bold text-slate-200 outline-none focus:border-blue-500 transition-all"
                  >
                    <option value="all">Todas Categorias</option>
                    {Array.from(new Set(commands.map(c => c.category || 'General'))).map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>

                  {/* View Toggle */}
                  <div className="flex items-center gap-2 bg-slate-800/50 p-1 rounded-xl border border-slate-700/50">
                    <button
                      onClick={() => setCmdViewMode('cards')}
                      className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${cmdViewMode === 'cards' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                    >
                      <LayoutGrid size={14} className="inline mr-1" /> Cards
                    </button>
                    <button
                      onClick={() => setCmdViewMode('list')}
                      className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${cmdViewMode === 'list' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                    >
                      <ListIcon size={14} className="inline mr-1" /> Lista
                    </button>
                  </div>

                  <button onClick={() => handleOpenCommandModal()} className="flex items-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-2xl font-bold text-sm shadow-lg hover:bg-slate-800 transition-all">
                    <Plus size={18} /> Novo Registo
                  </button>
                </div>
              </div>

              {/* Cards View */}
              {cmdViewMode === 'cards' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                  {filteredCommands
                    .filter(cmd => categoryFilter === 'all' || (cmd.category || 'General') === categoryFilter)
                    .map(cmd => (
                      <div key={cmd.id} className="glass-card p-6 flex flex-col group">
                        <div className="flex justify-between mb-4">
                          <span className="px-2 py-1 bg-slate-800 text-[9px] font-black uppercase text-slate-400 rounded-lg">{cmd.category || 'General'}</span>
                          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => handleOpenCommandModal(cmd)} className="p-2 hover:bg-slate-50 rounded-xl text-slate-400 hover:text-blue-600"><Edit2 size={14} /></button>
                            <button onClick={() => handleDeleteCommand(cmd.id)} className="p-2 hover:bg-red-50 rounded-xl text-slate-400 hover:text-red-500"><Trash2 size={14} /></button>
                          </div>
                        </div>
                        <div className="bg-slate-900 rounded-xl p-4 mb-4 relative overflow-hidden cursor-pointer active:scale-[0.98] transition-all group/code" onClick={() => copyToClipboard(cmd.command)}>
                          <code className="text-blue-400 text-xs font-mono break-all">{cmd.command}</code>
                          <button onClick={(e) => { e.stopPropagation(); copyToClipboard(cmd.command); }} className="absolute right-2 top-2 p-1.5 bg-slate-800 rounded-lg text-slate-400 hover:text-white opacity-0 group-hover/code:opacity-100 transition-all"><Copy size={12} /></button>
                        </div>
                        <p className="text-xs text-slate-400 font-medium italic mb-6 line-clamp-3">{cmd.description}</p>

                        {cmd.steps && cmd.steps.length > 0 && (
                          <div className="mt-auto pt-6 border-t border-slate-800/50 space-y-4">
                            <div className="flex items-center justify-between">
                              <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                                <ListIcon size={12} /> {cmd.steps.length} Passos na Sequência
                              </span>
                            </div>
                            <div className="space-y-3">
                              {cmd.steps.slice(0, 3).map((step, idx) => (
                                <div key={step.id} className="flex gap-3 items-start group/step cursor-pointer" onClick={() => copyToClipboard(step.command)}>
                                  <div className="w-5 h-5 rounded-md bg-slate-800 flex items-center justify-center shrink-0 text-[10px] font-black text-slate-500 group-hover/step:bg-blue-600 group-hover/step:text-white transition-all">
                                    {idx + 1}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-[10px] font-mono text-blue-400/80 group-hover/step:text-blue-400 truncate transition-colors">{step.command}</p>
                                    <p className="text-[9px] text-slate-500 font-bold truncate">{step.description}</p>
                                  </div>
                                </div>
                              ))}
                              {cmd.steps.length > 3 && (
                                <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest pl-8">+ {cmd.steps.length - 3} mais passos...</p>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              )}

              {/* List View */}
              {cmdViewMode === 'list' && (
                <div className="glass-card overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-slate-900/50 border-b border-slate-700/50">
                      <tr>
                        <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest w-[120px]">Categoria</th>
                        <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest w-1/3">Comando</th>
                        <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest w-auto">Descrição</th>
                        <th className="px-6 py-4 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest w-[100px]">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700/50">
                      {filteredCommands
                        .filter(cmd => categoryFilter === 'all' || (cmd.category || 'General') === categoryFilter)
                        .map(cmd => (
                          <tr key={cmd.id} className="hover:bg-slate-800/40 transition-colors group">
                            <td className="px-6 py-4">
                              <span className="px-2 py-1 bg-slate-800 text-[9px] font-black uppercase text-slate-400 rounded-lg">{cmd.category || 'General'}</span>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2 cursor-pointer active:scale-[0.98] transition-all" onClick={() => copyToClipboard(cmd.command)}>
                                <code className="text-xs font-mono text-blue-400 font-bold bg-blue-500/10 px-3 py-1.5 rounded-lg border border-blue-500/20 whitespace-pre-wrap break-all">{cmd.command}</code>
                                <button onClick={() => copyToClipboard(cmd.command)} className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-blue-400 transition-all">
                                  <Copy size={14} />
                                </button>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex flex-col gap-2">
                                <p className="text-xs text-slate-300 font-medium whitespace-pre-wrap">{cmd.description || <span className="opacity-50 italic">Sem descrição</span>}</p>
                                {cmd.steps && cmd.steps.length > 0 && (
                                  <div className="flex flex-col gap-3 mt-4 pt-4 border-t border-slate-800/50">
                                    <span className="text-[8px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-2">
                                      <ListIcon size={12} /> Sequência de Execução
                                    </span>
                                    <div className="grid grid-cols-1 gap-2">
                                      {cmd.steps.map((step, idx) => (
                                        <div
                                          key={step.id}
                                          className="flex items-center gap-3 p-2 bg-slate-900/50 rounded-xl border border-slate-800/50 group/step cursor-pointer hover:border-blue-500/30 transition-all"
                                          onClick={(e) => { e.stopPropagation(); copyToClipboard(step.command); }}
                                        >
                                          <div className="w-5 h-5 rounded-md bg-slate-800 flex items-center justify-center shrink-0 text-[10px] font-black text-slate-500 group-hover/step:bg-blue-600 group-hover/step:text-white transition-all">
                                            {idx + 1}
                                          </div>
                                          <div className="flex-1 min-w-0">
                                            <code className="text-[10px] font-mono text-blue-400 group-hover/step:text-blue-300 transition-colors">{step.command}</code>
                                            <p className="text-[9px] text-slate-500 font-bold truncate mt-0.5">{step.description}</p>
                                          </div>
                                          <Copy size={12} className="text-slate-600 opacity-0 group-hover/step:opacity-100 transition-all mr-2" />
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex gap-2 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={() => handleOpenCommandModal(cmd)} className="p-2 hover:bg-blue-500/10 rounded-lg text-slate-400 hover:text-blue-400">
                                  <Edit2 size={14} />
                                </button>
                                <button onClick={() => handleDeleteCommand(cmd.id)} className="p-2 hover:bg-red-500/10 rounded-lg text-slate-400 hover:text-red-400">
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {view === 'projects' && (
            <div className="max-w-6xl mx-auto space-y-8">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">Projects</h2>
                  <p className="text-sm text-slate-500 font-bold mt-1 uppercase tracking-widest opacity-60">Organization and portfolio management</p>
                </div>
                <button onClick={() => handleOpenProjectModal()} className="flex items-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-2xl font-bold text-sm shadow-lg hover:bg-black transition-all">
                  <Plus size={18} /> Novo Projeto
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {projects.map(project => (
                  <div
                    key={project.id}
                    onClick={() => handleProjectClick(project.id)}
                    className="glass-card p-8 flex flex-col group relative overflow-hidden cursor-pointer hover:border-blue-500/50 transition-all active:scale-[0.98]"
                  >
                    <div className={`absolute top-0 right-0 w-24 h-24 ${project.color || 'bg-blue-500'} opacity-5 blur-2xl -mr-8 -mt-8`} />
                    <div className="flex justify-between items-start mb-6 relative z-10">
                      <div className={`p-4 rounded-2xl shadow-xl ${project.color || 'bg-blue-500'} ${(project.color || 'bg-blue-500').replace('bg-', 'shadow-').replace('500', '500/20')}`}>
                        <Folder className="w-8 h-8 text-white" />
                      </div>
                      <div className="flex gap-2">
                        <button onClick={(e) => { e.stopPropagation(); handleOpenProjectModal(project); }} className="p-2 hover:bg-slate-50 rounded-xl text-slate-400 hover:text-blue-600 transition-all"><Edit2 size={16} /></button>
                        <button onClick={(e) => { e.stopPropagation(); handleDeleteProject(project.id); }} className="p-2 hover:bg-red-50 rounded-xl text-slate-400 hover:text-red-500 transition-all"><Trash2 size={16} /></button>
                      </div>
                    </div>
                    <h3 className="text-xl font-black text-slate-900 mb-2 truncate">{project.name}</h3>
                    <p className="text-sm text-slate-500 line-clamp-2 mb-6 font-medium">{project.description || 'Sem descrição'}</p>
                    <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-slate-400 border-t border-slate-50 pt-6">
                      <span>{tasks.filter(t => t.projectId === project.id).length} Actividades</span>
                      <span className="flex items-center gap-2 text-slate-900">
                        View Board <ArrowRight size={12} />
                      </span>
                    </div>
                  </div>
                ))}
                {projects.length === 0 && (
                  <div className="md:col-span-3 glass-card p-20 flex flex-col items-center justify-center text-slate-400 border-dashed border-2">
                    <Layout size={48} className="mb-4 opacity-20" />
                    <p className="font-bold text-lg mb-2 text-slate-600">Sem projetos ainda</p>
                    <p className="text-sm opacity-60 max-w-xs text-center">Crie o seu primeiro projeto para começar a organizar as suas atividades.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {view === 'alerts' && (
            <AlertsCenter
              alerts={alerts}
              onDelete={handleDeleteAlert}
              onClearAll={handleClearAlerts}
            />
          )}

          {view === 'requirements' && (
            <RequirementsView
              tasks={filteredTasks}
              testCases={filteredTestCases}
              risks={filteredRisks}
              projects={projects}
              currentUser={currentUser}
              requirements={filteredRequirements}
              onNotify={(a) => handleAddAlert(a)}
              userFilter={userFilter}
            />
          )}
          {view === 'test-center' && (
            <TestCenterView
              onNotify={handleAddAlert}
              testCases={filteredTestCases}
              projects={projects}
              requirements={filteredRequirements}
              currentUser={currentUser}
              userFilter={userFilter}
            />
          )}
          {view === 'risk-register' && (
            <RiskRegisterView
              projects={projects}
              risks={filteredRisks}
              onNotify={handleAddAlert}
              currentUser={currentUser}
              userFilter={userFilter}
            />
          )}

          {view === 'reporting' && (
            <ReportingView
              tasks={filteredTasks}
              testCases={filteredTestCases}
              users={users}
            />
          )}
          {view === 'timeline' && <TimelineView tasks={filteredTasks} />}
          {view === 'osticket' && (
            <OSTicketIntegration
              users={users}
              tasks={tasks}
              onImportTask={handleImportOSTicketTask}
            />
          )}



          {view === 'profile' && currentUser && (
            <div className="max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-8 duration-500">
              <div className="glass-card overflow-hidden">
                <div className="h-32 bg-accent-gradient opacity-80" />
                <div className="px-10 pb-10 -mt-12 text-center">
                  <div className="w-24 h-24 rounded-3xl bg-slate-900 border-4 border-slate-900 mx-auto shadow-2xl flex items-center justify-center text-3xl font-black text-white mb-6">
                    {currentUser.name[0]}
                  </div>
                  <h2 className="text-3xl font-black text-white tracking-tight leading-none mb-2">{currentUser.name}</h2>
                  <div className="bg-slate-800/20 p-8 rounded-[2.5rem] border border-slate-700/30 mb-8">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-4 text-center">A Minha Função Técnica</p>
                    <div className="grid grid-cols-2 gap-3">
                      {Object.values(UserRole).map(role => (
                        <button
                          key={role}
                          onClick={() => handleUpdateUserRole(currentUser.id, role)}
                          className={`p-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border ${currentUser.role === role
                            ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-500/20'
                            : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-700'
                            }`}
                        >
                          {role}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 text-left">
                    <div className="bg-slate-800/30 p-6 rounded-2xl border border-slate-700/30">
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">E-mail do Google</p>
                      <p className="font-bold text-slate-200">{currentUser.email}</p>
                    </div>
                    <div className="bg-slate-800/30 p-6 rounded-2xl border border-slate-700/30">
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">ID da Plataforma</p>
                      <p className="font-mono text-xs text-slate-400">{currentUser.id}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => { setIsAuthenticated(false); setView('kanban'); }}
                    className="mt-10 text-[10px] font-black text-red-400 hover:text-red-300 uppercase tracking-[0.2em] transition-all"
                  >
                    Terminar Sessão
                  </button>
                </div>
              </div>
            </div>
          )}
        </Layout>
      )}

      {/* Modals */}

      {
        isTaskModalOpen && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xl">
            <div className="bg-slate-900 rounded-[3rem] w-full max-w-4xl max-h-[95vh] shadow-2xl border border-slate-800 animate-in fade-in zoom-in duration-300 flex flex-col overflow-hidden">

              <div className="px-10 pt-10 pb-6 flex justify-between items-center bg-slate-900">
                <div className="flex items-center gap-4">
                  <div className="bg-blue-600 p-3 rounded-2xl shadow-xl shadow-blue-500/20">
                    <Edit2 className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex flex-col">
                    <h2 className="text-2xl font-black text-white tracking-tight">
                      {editingTask ? 'Editar Actividade' : 'Nova Actividade'}
                    </h2>
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Gestão de Fluxo de Serviço</span>
                  </div>
                </div>
                <button onClick={() => setIsTaskModalOpen(false)} className="bg-slate-800 hover:bg-slate-700 p-3 rounded-2xl text-slate-400 transition-all active:scale-90">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="px-10 flex gap-8 border-b border-slate-800 bg-slate-900">
                <button
                  onClick={() => setActiveTaskTab('details')}
                  className={`py-5 text-[11px] font-black uppercase tracking-widest border-b-4 transition-all duration-300 ${activeTaskTab === 'details' ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
                >
                  Geral
                </button>
                <button
                  onClick={() => setActiveTaskTab('team_files')}
                  className={`py-5 text-[11px] font-black uppercase tracking-widest border-b-4 transition-all duration-300 ${activeTaskTab === 'team_files' ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
                >
                  Equipa e Ficheiros
                </button>
                {editingTask && (
                  <button
                    onClick={() => setActiveTaskTab('history')}
                    className={`py-5 text-[11px] font-black uppercase tracking-widest border-b-4 transition-all duration-300 ${activeTaskTab === 'history' ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
                  >
                    Cronologia
                  </button>
                )}
                <button
                  onClick={() => setActiveTaskTab('comments')}
                  className={`py-5 text-[11px] font-black uppercase tracking-widest border-b-4 transition-all duration-300 ${activeTaskTab === 'comments' ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
                >
                  Feedback e Comentários
                </button>
                <button
                  onClick={() => setActiveTaskTab('subtasks')}
                  className={`py-5 text-[11px] font-black uppercase tracking-widest border-b-4 transition-all duration-300 ${activeTaskTab === 'subtasks' ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
                >
                  Subtasks
                </button>
                <button
                  onClick={() => setActiveTaskTab('traceability')}
                  className={`py-5 text-[11px] font-black uppercase tracking-widest border-b-4 transition-all duration-300 ${activeTaskTab === 'traceability' ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
                >
                  Rastreabilidade (ALM)
                </button>
              </div>


              <form id="task-form" onSubmit={handleSaveTask} className="flex-1 overflow-y-auto custom-scrollbar p-10 bg-slate-900">
                {activeTaskTab === 'details' && (
                  <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="space-y-6">
                      <div>
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Título Principal</label>
                        <input
                          type="text" value={title} onChange={(e) => setTitle(e.target.value)}
                          className="w-full px-6 py-4 bg-slate-800 border-2 border-transparent focus:border-blue-500/40 focus:bg-slate-800/80 rounded-[1.5rem] outline-none font-black text-white transition-all shadow-sm"
                          placeholder="O que precisa de ser feito?" required
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div>
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Estado</label>
                          <select value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)} className="w-full bg-slate-800 border-2 border-transparent focus:border-blue-500/40 focus:bg-slate-800/80 p-4 rounded-2xl text-xs font-black uppercase tracking-wider text-white outline-none transition-all shadow-sm">
                            {Object.values(TaskStatus).map(s => <option key={s} value={s} className="bg-slate-900">{STATUS_CONFIG[s].label}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Prioridade</label>
                          <select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)} className="w-full bg-slate-800 border-2 border-transparent focus:border-blue-500/40 focus:bg-slate-800/80 p-4 rounded-2xl text-xs font-black uppercase tracking-wider text-white outline-none transition-all shadow-sm">
                            <option value={TaskPriority.LOW} className="bg-slate-900">Baixa</option>
                            <option value={TaskPriority.MEDIUM} className="bg-slate-900">Média</option>
                            <option value={TaskPriority.HIGH} className="bg-slate-900">Alta</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Projecto</label>
                        <select value={taskProjectId} onChange={(e) => setTaskProjectId(e.target.value)} className="w-full bg-slate-800 border-2 border-transparent focus:border-blue-500/40 focus:bg-slate-800/80 p-4 rounded-2xl text-xs font-black uppercase tracking-wider text-white outline-none transition-all shadow-sm">
                          <option value="global" className="bg-slate-900">Assunto Geral (Global)</option>
                          {projects.map(p => (
                            <option key={p.id} value={p.id} className="bg-slate-900">{p.name}</option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <UserSearch
                          label="Dono (Owner)"
                          selectedUserId={ownerId}
                          onSelect={(u) => setOwnerId(u.id)}
                          placeholder="Quem criou?"
                        />
                        <UserSearch
                          label="Responsável (Assignee)"
                          selectedUserId={assigneeId}
                          onSelect={(u) => setAssigneeId(u.id)}
                          placeholder="Quem vai executar?"
                        />
                      </div>

                      <EstimationForm
                        estimate={estimate}
                        onChange={setEstimate}
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div>
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Gestor da Área</label>
                          <input
                            type="text" list="area-manager-suggestions" value={areaManager} onChange={(e) => setAreaManager(e.target.value)}
                            className="w-full px-6 py-4 bg-slate-800 border-2 border-transparent focus:border-blue-500/40 focus:bg-slate-800/80 rounded-2xl outline-none font-bold text-white transition-all text-xs"
                            placeholder="Ex: Marketing, IT, Ops..."
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Etiquetas (Tags)</label>
                          <div className="flex flex-wrap gap-2 mb-2">
                            {tags.map(tag => (
                              <span key={tag} className="bg-blue-500/20 text-blue-400 px-3 py-1 rounded-lg text-[10px] font-bold border border-blue-500/30 flex items-center gap-2">
                                {tag} <X className="w-3 h-3 cursor-pointer" onClick={() => setTags(prev => prev.filter(t => t !== tag))} />
                              </span>
                            ))}
                          </div>
                          <input
                            type="text"
                            list="tag-suggestions"
                            placeholder="Adicionar etiqueta..."
                            className="w-full px-6 py-4 bg-slate-800 border-2 border-transparent focus:border-blue-500/40 focus:bg-slate-800/80 rounded-2xl outline-none font-bold text-white transition-all text-xs"
                            onKeyPress={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                const val = (e.currentTarget as HTMLInputElement).value.trim();
                                if (val && !tags.includes(val)) setTags([...tags, val]);
                                (e.currentTarget as HTMLInputElement).value = '';
                              }
                            }}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div>
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Data de Início</label>
                          <div className="relative">
                            <CalendarIcon className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full pl-14 pr-6 py-4 bg-slate-800 border-2 border-transparent focus:border-blue-500/40 text-white rounded-2xl text-xs font-black outline-none transition-all shadow-sm" />
                          </div>
                        </div>
                        <div>
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Previsão de Fim</label>
                          <div className="relative">
                            <CalendarIcon className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full pl-14 pr-6 py-4 bg-slate-800 border-2 border-transparent focus:border-blue-500/40 text-white rounded-2xl text-xs font-black outline-none transition-all shadow-sm" />
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between items-center mb-3">
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Descrição detalhada</label>
                          <button type="button" onClick={async () => { if (title && description) setDescription(await optimizeTaskDescription(title, description, stakeholders)); }} className="text-[11px] font-black text-blue-400 bg-blue-500/10 px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-blue-500/20 transition-all border border-blue-500/20 shadow-sm active:scale-95">
                            <Sparkles className="w-3.5 h-3.5" /> Otimizar com IA
                          </button>
                        </div>
                        <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-6 py-5 bg-slate-800 border-2 border-transparent focus:border-blue-500/40 focus:bg-slate-800/80 rounded-[1.5rem] outline-none h-48 resize-none text-sm font-bold leading-relaxed text-slate-200 shadow-sm transition-all" placeholder="Quais são os detalhes fundamentais para esta actividade?" />
                      </div>
                    </div>
                  </div>
                )}

                {activeTaskTab === 'team_files' && (
                  <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    {/* Stakeholders Section */}
                    <div className="bg-slate-800/20 backdrop-blur-md rounded-[2.5rem] p-10 border border-slate-800/60 shadow-xl overflow-hidden relative">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 blur-3xl -mr-16 -mt-16" />

                      <div className="flex items-center justify-between mb-8 relative z-10">
                        <div>
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] flex items-center gap-3 mb-1">
                            <Users2 className="w-5 h-5 text-blue-400/80" /> Stakeholders do Negócio
                          </label>
                          <p className="text-[10px] text-slate-500 font-bold italic ml-8">Responsáveis chave interessados nesta atividade</p>
                        </div>
                        <div className="bg-slate-900/50 px-3 py-1.5 rounded-full border border-slate-800">
                          <span className="text-[10px] font-black text-slate-400">{stakeholders.length} Registados</span>
                        </div>
                      </div>

                      <div className="flex gap-4 mb-8 relative z-10">
                        <div className="flex-1 relative group">
                          <input
                            type="text"
                            value={newStakeholder}
                            onChange={(e) => setNewStakeholder(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), newStakeholder && (setStakeholders([...stakeholders, newStakeholder]), setNewStakeholder('')))}
                            className="w-full bg-slate-900/80 border-2 border-slate-800 focus:border-blue-500/40 rounded-[1.2rem] px-6 py-4 text-xs font-black text-white outline-none shadow-inner transition-all group-hover:bg-slate-900"
                            placeholder="Adicionar novo stakeholder..."
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => { if (newStakeholder) { setStakeholders([...stakeholders, newStakeholder]); setNewStakeholder(''); } }}
                          className="bg-blue-600 hover:bg-blue-700 text-white px-6 rounded-[1.2rem] transition-all shadow-lg shadow-blue-500/20 active:scale-90 flex items-center justify-center font-black text-xs uppercase tracking-widest"
                        >
                          <Plus className="w-5 h-5 mr-2" /> Adicionar
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-3 relative z-10">
                        {stakeholders.map(s => (
                          <div key={s} className="bg-slate-900/40 px-5 py-3 rounded-2xl border border-slate-800 text-[10px] font-black text-slate-300 flex items-center gap-3 shadow-md hover:border-blue-500/30 hover:bg-slate-800/80 transition-all group/tag">
                            <div className="w-5 h-5 rounded-full bg-slate-800 flex items-center justify-center text-[8px] border border-slate-700 text-slate-500 group-hover/tag:bg-blue-500/20 group-hover/tag:text-blue-400 transition-colors">
                              {s[0]?.toUpperCase() || '?'}
                            </div>
                            {s}
                            <X
                              className="w-4 h-4 cursor-pointer text-slate-600 hover:text-rose-400 transition-colors ml-1"
                              onClick={() => setStakeholders(prev => prev.filter(x => x !== s))}
                            />
                          </div>
                        ))}
                        {stakeholders.length === 0 && (
                          <div className="w-full py-10 border-2 border-dashed border-slate-800 rounded-3xl flex flex-col items-center justify-center text-slate-600 opacity-40">
                            <Users2 className="w-10 h-10 mb-2" />
                            <span className="text-[10px] font-black uppercase tracking-widest italic">Nenhum responsável listado</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Files & Evidence Section */}
                    <div className="bg-slate-800/20 backdrop-blur-md rounded-[2.5rem] p-10 border border-slate-800/60 shadow-xl relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 blur-3xl -mr-16 -mt-16" />

                      <div className="flex items-center justify-between mb-8 relative z-10">
                        <div>
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] flex items-center gap-3 mb-1">
                            <Paperclip className="w-5 h-5 text-emerald-400/80" /> Evidências e Materiais
                          </label>
                          <p className="text-[10px] text-slate-500 font-bold italic ml-8">Arquivos, documentos e prints que apoiam a atividade</p>
                        </div>

                        <label className="bg-emerald-600 hover:bg-emerald-700 px-6 py-3 rounded-[1.2rem] text-[10px] font-black text-white cursor-pointer transition-all flex items-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-95">
                          <Plus className="w-4 h-4" /> Importar Arquivo
                          <input type="file" className="hidden" onChange={(e) => handleFileUpload(e, 'task')} />
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 relative z-10">
                        {attachments.map(att => (
                          <div key={att.id} className="bg-slate-900/60 p-5 rounded-[1.8rem] border border-slate-800 flex items-center justify-between shadow-lg group hover:border-emerald-500/30 hover:bg-slate-900 transition-all">
                            <div className="flex items-center gap-4 overflow-hidden">
                              <div className="bg-slate-800 p-3 rounded-2xl shadow-inner border border-slate-800 group-hover:bg-slate-700/50 transition-colors">
                                {att.mimeType.includes('image') ? <FileImage className="w-6 h-6 text-emerald-400" /> : att.mimeType.includes('pdf') ? <FileText className="w-6 h-6 text-rose-400" /> : <FileCode className="w-6 h-6 text-blue-400" />}
                              </div>
                              <div className="flex flex-col truncate">
                                <span className="text-[11px] font-black text-slate-100 truncate group-hover:text-white transition-colors">{att.label}</span>
                                <div className="flex items-center gap-2 mt-1">
                                  <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{(att.size / 1024).toFixed(0)} KB</span>
                                  <span className="w-1 h-1 bg-slate-700 rounded-full" />
                                  <span className="text-[9px] font-black text-emerald-500/60 uppercase tracking-widest">{att.mimeType.split('/')[1]?.toUpperCase() || 'FILE'}</span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button type="button" onClick={() => downloadFile(att)} className="p-2.5 bg-slate-800 hover:bg-blue-600 rounded-xl text-slate-400 hover:text-white transition-all shadow-sm"><Download className="w-4 h-4" /></button>
                              <button type="button" onClick={() => setAttachments(prev => prev.filter(x => x.id !== att.id))} className="p-2.5 bg-slate-800 hover:bg-rose-600 rounded-xl text-slate-400 hover:text-white transition-all shadow-sm"><Trash2 className="w-4 h-4" /></button>
                            </div>
                          </div>
                        ))}
                        {attachments.length === 0 && (
                          <div className="sm:col-span-2 py-12 border-2 border-dashed border-slate-800/80 rounded-[2rem] flex flex-col items-center justify-center text-slate-600 opacity-40">
                            <Paperclip className="w-12 h-12 mb-3" />
                            <span className="text-[10px] font-black uppercase tracking-widest italic">Nenhum anexo disponível</span>
                            <p className="text-[9px] font-bold mt-2">Clique em 'Importar Arquivo' para adicionar evidências</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {activeTaskTab === 'history' && editingTask && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="bg-slate-800/40 rounded-[2rem] p-10 border border-slate-800 shadow-sm">
                      <div className="flex items-center gap-4 mb-10">
                        <div className="bg-slate-800 p-2.5 rounded-2xl shadow-sm border border-slate-700">
                          <HistoryIcon className="w-5 h-5 text-slate-400" />
                        </div>
                        <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-500">Cronologia de Eventos</h3>
                      </div>
                      <div className="space-y-10 max-h-[400px] overflow-y-auto custom-scrollbar pr-6">
                        {editingTask.history?.map((entry) => (
                          <div key={entry.id} className="flex gap-6 relative before:absolute before:left-[10px] before:top-6 before:bottom-[-24px] before:w-0.5 before:bg-slate-700/60 last:before:hidden">
                            <div className={`w-5 h-5 rounded-full border-4 border-slate-900 shadow-md shrink-0 mt-1 z-10 ${entry.type === 'status' ? 'bg-blue-500' :
                              entry.type === 'date' ? 'bg-amber-500' :
                                entry.type === 'creation' ? 'bg-emerald-500' :
                                  entry.type === 'file' ? 'bg-violet-500' : 'bg-slate-500'
                              }`} />
                            <div className="flex flex-col">
                              <p className="text-xs font-black text-slate-200 tracking-tight leading-relaxed">{entry.message}</p>
                              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-2">{new Date(entry.timestamp).toLocaleString('pt-PT')}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTaskTab === 'comments' && editingTask && (
                  <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <CommentsSection
                      taskId={editingTask.id}
                      currentUser={currentUser}
                      onNotify={(a) => {
                        // Logic to notify owner/assignee who are NOT the current user
                        const targets = new Set<string>();
                        if (editingTask.ownerId && editingTask.ownerId !== currentUser?.id) targets.add(editingTask.ownerId);
                        if (editingTask.assigneeId && editingTask.assigneeId !== currentUser?.id) targets.add(editingTask.assigneeId);

                        targets.forEach(userId => {
                          handleAddAlert({ ...a, userId });
                        });
                      }}
                    />
                  </div>
                )}

                {activeTaskTab === 'subtasks' && editingTask && (
                  <SubtasksSection
                    task={editingTask}
                    onUpdateTask={handleUpdateTask}
                    currentUser={currentUser}
                    testCases={testCases}
                    onNotify={(a) => {
                      const targets = new Set<string>();
                      if (editingTask.ownerId && editingTask.ownerId !== currentUser?.id) targets.add(editingTask.ownerId);
                      if (editingTask.assigneeId && editingTask.assigneeId !== currentUser?.id) targets.add(editingTask.assigneeId);

                      targets.forEach(userId => {
                        handleAddAlert({ ...a, userId });
                      });
                    }}
                  />
                )}

                {activeTaskTab === 'traceability' && (
                  <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="bg-slate-800/40 rounded-[2.5rem] p-10 border border-slate-800 shadow-sm space-y-8">
                      <div>
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] block mb-4 flex items-center gap-2">
                          <Layers className="w-4 h-4" /> Requisito Associado (Requirement)
                        </label>
                        <select
                          value={linkedRequirementId}
                          onChange={(e) => setLinkedRequirementId(e.target.value)}
                          className="w-full bg-slate-900 border-2 border-slate-800 focus:border-blue-500/40 p-4 rounded-2xl text-xs font-black uppercase tracking-wider text-white outline-none transition-all"
                        >
                          <option value="">Nenhum requisito vinculado</option>
                          {requirements.map(req => (
                            <option key={req.id} value={req.id}>{req.id}: {req.title}</option>
                          ))}
                        </select>

                        <p className="mt-2 text-[10px] text-slate-500 font-bold italic">Garante que esta tarefa contribui para o cumprimento de um requisito de negócio.</p>
                      </div>

                      <div>
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] block mb-4 flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4" /> Caso de Teste (Verification)
                        </label>
                        <select
                          value={linkedTestCaseId}
                          onChange={(e) => setLinkedTestCaseId(e.target.value)}
                          className="w-full bg-slate-900 border-2 border-slate-800 focus:border-blue-500/40 p-4 rounded-2xl text-xs font-black uppercase tracking-wider text-white outline-none transition-all"
                        >
                          <option value="">Nenhum caso de teste vinculado</option>
                          {testCases.map(tc => (
                            <option key={tc.id} value={tc.id}>{tc.id}: {tc.title}</option>
                          ))}
                        </select>

                        <p className="mt-2 text-[10px] text-slate-500 font-bold italic">Link para o caso de teste que valida a implementação desta actividade.</p>
                      </div>

                      <div>
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] block mb-4 flex items-center gap-2">
                          <AlertCircle className="w-4 h-4" /> Risco Mitigado (Risk)
                        </label>
                        <select
                          value={linkedRiskId}
                          onChange={(e) => setLinkedRiskId(e.target.value)}
                          className="w-full bg-slate-900 border-2 border-slate-800 focus:border-blue-500/40 p-4 rounded-2xl text-xs font-black uppercase tracking-wider text-white outline-none transition-all"
                        >
                          <option value="">Nenhum risco vinculado</option>
                          {risks.map(risk => (
                            <option key={risk.id} value={risk.id}>{risk.id}: {risk.title} (S: {risk.score})</option>
                          ))}
                        </select>
                        <p className="mt-2 text-[10px] text-slate-500 font-bold italic">Link para o risco que esta actividade visa mitigar ou tratar.</p>
                      </div>
                    </div>


                    <div className="p-8 bg-blue-500/5 border border-blue-500/20 rounded-[2rem] flex items-center gap-6">
                      <div className="bg-blue-600 p-4 rounded-2xl shadow-xl shadow-blue-500/20">
                        <Zap className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h4 className="text-sm font-black text-white uppercase tracking-tight">IA Rastreabilidade Sugerida</h4>
                        <p className="text-xs text-slate-400 font-medium">A IA analisou a sua descrição e sugere vincular ao <strong>REQ-1</strong>.</p>
                      </div>
                    </div>
                  </div>
                )}
              </form>

              <div className="p-10 bg-slate-900 border-t border-slate-800 flex gap-4">
                <button type="submit" form="task-form" disabled={isSaving} className="flex-1 py-5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-[1.5rem] font-black text-xs uppercase tracking-[0.2em] shadow-2xl shadow-blue-500/20 transition-all active:scale-[0.98]">
                  {isSaving ? 'A Processar...' : 'Confirmar e Guardar'}
                </button>
                <button type="button" onClick={() => setIsTaskModalOpen(false)} className="px-10 py-5 bg-slate-800 border border-slate-700 hover:bg-slate-700 text-slate-300 rounded-[1.5rem] font-black text-xs uppercase tracking-[0.2em] transition-all">Fechar</button>
              </div>
            </div >
          </div >
        )
      }

      {/* COMMAND MODAL */}
      {
        isCommandModalOpen && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-xl">
            <div className="bg-slate-900 rounded-[3rem] w-full max-w-lg shadow-2xl border border-slate-800 animate-in fade-in zoom-in duration-300 overflow-hidden flex flex-col max-h-[90vh]">
              <div className="p-10 border-b border-slate-800 flex justify-between items-center bg-slate-900 shrink-0">
                <div className="flex flex-col">
                  <h2 className="text-2xl font-black text-white tracking-tight">Nota Técnica</h2>
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-1">Base de Conhecimento</span>
                </div>
                <button onClick={() => setIsCommandModalOpen(false)} className="p-3 bg-slate-800 hover:bg-slate-700 rounded-2xl text-slate-400 transition-all active:scale-90"><X className="w-5 h-5" /></button>
              </div>

              <form onSubmit={handleSaveCommand} className="flex-1 overflow-y-auto custom-scrollbar p-10 space-y-8 bg-slate-900">
                <div>
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Sintaxe / Código</label>
                  <div className="relative">
                    <input type="text" value={cmdText} onChange={(e) => setCmdText(e.target.value)} className="w-full px-6 py-5 bg-slate-950 text-blue-400 font-mono rounded-2xl outline-none text-xs border border-slate-800 shadow-inner" placeholder="ex: npm install @google/genai" required />
                    <button type="button" onClick={handleExplainCmd} disabled={isExplaining} className="absolute right-4 top-1/2 -translate-y-1/2 bg-slate-800 hover:bg-slate-700 text-blue-400 p-2.5 rounded-xl transition-all shadow-md active:scale-90"><Zap className={`w-4 h-4 ${isExplaining ? 'animate-spin' : ''}`} /></button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-6">
                  <div>
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Resumo / Explicação Principal</label>
                    <textarea value={cmdDesc} onChange={(e) => setCmdDesc(e.target.value)} className="w-full px-6 py-4 bg-slate-800 border-2 border-transparent focus:border-blue-500/40 text-slate-200 rounded-2xl outline-none h-24 resize-none text-sm font-bold shadow-sm transition-all" placeholder="Breve descrição do objectivo desta sequência ou comando..." />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Categoria</label>
                    <input
                      type="text" list="category-suggestions" value={cmdCategory} onChange={(e) => setCmdCategory(e.target.value)}
                      className="w-full px-6 py-4 bg-slate-800 border-2 border-transparent focus:border-blue-500/40 text-white rounded-2xl outline-none text-xs font-black uppercase tracking-widest shadow-sm transition-all"
                      placeholder="Ex: SETUP, DOCKER, GIT..."
                    />
                  </div>
                </div>

                {/* Command Steps / Sequence */}
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                      <ListIcon className="w-4 h-4" /> Sequência de Passos
                    </label>
                    <button type="button" onClick={addCmdStep} className="text-[10px] font-black text-blue-400 hover:text-blue-300 flex items-center gap-1 uppercase tracking-widest">
                      <Plus className="w-3.5 h-3.5" /> Adicionar Passo
                    </button>
                  </div>

                  <div className="space-y-4">
                    {cmdSteps.map((step, idx) => (
                      <div key={step.id} className="p-6 bg-slate-800/40 rounded-3xl border border-slate-800 space-y-4 relative group/step">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest bg-slate-900 px-3 py-1 rounded-full border border-slate-800">Passo {idx + 1}</span>
                          <button type="button" onClick={() => removeCmdStep(step.id)} className="p-2 text-slate-600 hover:text-rose-500 transition-all opacity-0 group-hover/step:opacity-100"><Trash2 size={14} /></button>
                        </div>
                        <input
                          type="text"
                          value={step.command}
                          onChange={(e) => updateCmdStep(step.id, 'command', e.target.value)}
                          className="w-full px-4 py-3 bg-slate-950 text-blue-400 font-mono rounded-xl outline-none text-xs border border-slate-800"
                          placeholder="Comando (ex: git checkout -b feature/xyz)"
                        />
                        <input
                          type="text"
                          value={step.description}
                          onChange={(e) => updateCmdStep(step.id, 'description', e.target.value)}
                          className="w-full px-4 py-3 bg-slate-800 text-slate-300 font-bold rounded-xl outline-none text-[11px] border border-transparent focus:border-blue-500/20"
                          placeholder="Breve explicação do que este passo faz..."
                        />
                      </div>
                    ))}
                    {cmdSteps.length === 0 && (
                      <div className="p-8 border-2 border-dashed border-slate-800 rounded-[2rem] text-center opacity-40">
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-600">Nenhum passo definido para este comando</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Command Attachments (Images) */}
                <div className="bg-slate-800/40 rounded-3xl p-6 border border-slate-800">
                  <div className="flex items-center justify-between mb-4">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2"><ImageIcon className="w-4 h-4" /> Capturas de Ecrã / Imagens</label>
                    <label className="bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-xl text-[10px] font-black text-blue-400 cursor-pointer hover:bg-slate-700 transition-all shadow-sm">
                      <Plus className="w-3.5 h-3.5" />
                      <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'command')} />
                    </label>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {cmdAttachments.map(att => (
                      <div key={att.id} className="relative group aspect-square rounded-xl overflow-hidden border border-slate-700 bg-slate-800">
                        <img src={att.data} alt={att.label} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <button type="button" onClick={() => downloadFile(att)} className="p-1.5 bg-slate-800 rounded-lg text-slate-300 hover:text-blue-400"><Download className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => setCmdAttachments(prev => prev.filter(x => x.id !== att.id))} className="p-1.5 bg-slate-800 rounded-lg text-slate-300 hover:text-red-400"><X className="w-3.5 h-3.5" /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </form>

              <div className="p-10 bg-slate-900 border-t border-slate-800 flex gap-4 shrink-0">
                <button type="submit" onClick={handleSaveCommand} disabled={isSaving} className="flex-1 py-5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-[1.5rem] font-black text-xs uppercase tracking-[0.2em] shadow-2xl shadow-blue-500/20 transition-all active:scale-[0.98]">
                  {isSaving ? 'A Processar...' : 'Guardar Nota'}
                </button>
                <button type="button" onClick={() => setIsCommandModalOpen(false)} className="px-8 py-5 bg-slate-800 border border-slate-700 hover:bg-slate-700 text-slate-300 rounded-[1.5rem] font-black text-xs uppercase tracking-[0.2em] transition-all">Fechar</button>
              </div>
            </div>
          </div>
        )
      }

      <ProjectModal
        isOpen={isProjectModalOpen}
        onClose={() => setIsProjectModalOpen(false)}
        onSave={handleSaveProject}
        editingProject={editingProject}
      />

      <Toast alerts={alerts} onRemove={handleMarkAlertAsRead} />

      {/* Datalists for Suggestions */}
      <datalist id="category-suggestions">
        {categorySuggestions.map(s => <option key={s} value={s} />)}
      </datalist>
      <datalist id="area-manager-suggestions">
        {areaManagerSuggestions.map(s => <option key={s} value={s} />)}
      </datalist>
      <datalist id="tag-suggestions">
        {tagSuggestions.map(s => <option key={s} value={s} />)}
      </datalist>
    </>
  );
};

export default App;
