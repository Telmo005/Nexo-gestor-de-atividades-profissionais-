
import React, { useState } from 'react';
import { Ticket, ShieldCheck, User as UserIcon, AlertCircle, RefreshCcw, Sparkles, List, ArrowRight, CheckCircle2, Play, Square, MessageSquare, Send } from 'lucide-react';
import { analyzeTicketAndAssign } from '../services/geminiService';
import { Task, TaskPriority, TaskStatus, TaskType, User, Comment } from '../types';
import { generateUUID } from '../utils';
import { supabaseDB as db } from '../supabaseDB';

interface OSTicket {
    id: string;
    number: string;
    subject: string;
    message: string;
    email: string;
    status: 'open' | 'closed';
    createdAt: string;
}

interface OSTicketIntegrationProps {
    users: User[];
    tasks: Task[];
    onImportTask: (task: Task) => Promise<void>;
}

const OSTicketIntegration: React.FC<OSTicketIntegrationProps> = ({ users, tasks, onImportTask }) => {
    const [isSyncing, setIsSyncing] = useState(false);
    const [mockTickets, setMockTickets] = useState<OSTicket[]>([
        {
            id: '101',
            number: 'TKT-8829',
            subject: 'Erro ao aceder ao módulo de faturação',
            message: 'Desde manhã que não consigo entrar no sistema de faturação. Aparece um erro de timeout 504.',
            email: 'cliente@exemplo.com',
            status: 'open',
            createdAt: new Date().toISOString()
        },
        {
            id: '102',
            number: 'TKT-8830',
            subject: 'Solicitação de nova conta de utilizador',
            message: 'Preciso que criem um acesso para a nova estagiária, Maria José, no departamento financeiro.',
            email: 'rh@empresa.com',
            status: 'open',
            createdAt: new Date().toISOString()
        }
    ]);

    const [processingId, setProcessingId] = useState<string | null>(null);
    const [workSessions, setWorkSessions] = useState<Record<string, { start: number; taskId: string }>>({});
    const [ticketComments, setTicketComments] = useState<Record<string, string>>({});

    // Derived handled tickets from persistent tasks
    const handledTickets = React.useMemo(() => {
        return tasks
            .filter(t => t.tags?.includes('osTicket'))
            .map(t => {
                const ticketNumber = t.id.replace('OST-', '');
                const subject = t.title.replace(/\[osTicket #.*?\] /, '');
                return {
                    id: t.id,
                    number: ticketNumber,
                    subject: subject,
                    message: t.description,
                    email: '', // Not stored in task
                    status: (t.status === TaskStatus.DONE || t.status === TaskStatus.RESOLVED) ? 'closed' : 'open',
                    createdAt: new Date(t.createdAt).toISOString()
                } as OSTicket;
            });
    }, [tasks]);

    // Filter out mock tickets that are already imported
    const activeMockTickets = React.useMemo(() => {
        return mockTickets.filter(mt => !tasks.some(t => t.id === `OST-${mt.number}`));
    }, [mockTickets, tasks]);

    const handleSync = () => {
        setIsSyncing(true);
        setTimeout(() => {
            setIsSyncing(false);
        }, 1500);
    };

    const closeTicketRemote = async (ticketId: string) => {
        setProcessingId(ticketId);

        const task = tasks.find(t => t.id === ticketId);
        if (task) {
            const updatedTask: Task = {
                ...task,
                status: TaskStatus.DONE,
                history: [
                    ...task.history,
                    {
                        id: generateUUID(),
                        timestamp: Date.now(),
                        message: 'Ticket encerrado remotamente via integração osTicket.',
                        type: 'status'
                    }
                ]
            };
            await onImportTask(updatedTask); // This will update the task in the parent
        }

        setProcessingId(null);
    };

    const processWithAI = async (ticket: OSTicket) => {
        setProcessingId(ticket.id);

        try {
            const analysis = await analyzeTicketAndAssign(
                { subject: ticket.subject, message: ticket.message },
                users.map(u => ({ id: u.id, name: u.name, role: u.role }))
            );

            if (analysis) {
                const newTask: Task = {
                    id: `OST-${ticket.number}`,
                    title: `[osTicket #${ticket.number}] ${ticket.subject}`,
                    description: analysis.optimizedDescription,
                    status: TaskStatus.TODO,
                    priority: analysis.priority as TaskPriority,
                    type: TaskType.BUG,
                    projectId: '',
                    ownerId: users[0]?.id || '',
                    assigneeId: analysis.assigneeId,
                    tags: ['osTicket', analysis.categorySuggestion],
                    attachments: [],
                    history: [{
                        id: generateUUID(),
                        timestamp: Date.now(),
                        message: `Atividade importada automaticamente via IA do osTicket. Atribuída a ${users.find(u => u.id === analysis.assigneeId)?.name} (${analysis.categorySuggestion}).`,
                        type: 'status'
                    }],
                    subtasks: [],
                    createdAt: Date.now()
                };

                await onImportTask(newTask);
            }
        } catch (error) {
            console.error("Error processing ticket:", error);
        } finally {
            setProcessingId(null);
        }
    };

    const toggleWorkSession = async (ticketId: string) => {
        const ticket = handledTickets.find(t => t.id === ticketId);
        if (!ticket) return;

        const isStarting = !workSessions[ticketId];
        const now = Date.now();

        if (isStarting) {
            setWorkSessions(prev => ({ ...prev, [ticketId]: { start: now, taskId: `OST-${ticket.number}` } }));
            const comment: Comment = {
                id: generateUUID(),
                taskId: `OST-${ticket.number}`,
                authorId: users[0]?.id || 'system',
                authorName: users[0]?.name || 'Técnico',
                text: `🚀 Iniciou trabalho neste ticket às ${new Date(now).toLocaleTimeString()}.`,
                timestamp: now
            };
            await db.saveComment(comment);
        } else {
            const session = workSessions[ticketId];
            const durationMs = now - session.start;
            const durationMin = Math.round(durationMs / 60000);

            setWorkSessions(prev => {
                const { [ticketId]: _, ...rest } = prev;
                return rest;
            });

            const comment: Comment = {
                id: generateUUID(),
                taskId: session.taskId,
                authorId: users[0]?.id || 'system',
                authorName: users[0]?.name || 'Técnico',
                text: `🛑 Concluiu sessão de trabalho. Duração: ${durationMin} minutos.`,
                timestamp: now
            };
            await db.saveComment(comment);
        }
    };

    const handleSendComment = async (ticketId: string) => {
        const text = ticketComments[ticketId];
        if (!text?.trim()) return;

        const ticket = handledTickets.find(t => t.id === ticketId);
        if (!ticket) return;

        setProcessingId(ticketId);
        try {
            const comment: Comment = {
                id: generateUUID(),
                taskId: `OST-${ticket.number}`,
                authorId: users[0]?.id || 'system',
                authorName: users[0]?.name || 'Técnico',
                text: `💬 Resposta ao Ticket: ${text}`,
                timestamp: Date.now()
            };
            await db.saveComment(comment);
            setTicketComments(prev => ({ ...prev, [ticketId]: '' }));
        } finally {
            setProcessingId(null);
        }
    };

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex justify-between items-end">
                <div>
                    <h2 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <div className="bg-orange-500 p-2 rounded-xl">
                            <Ticket className="w-6 h-6 text-white" />
                        </div>
                        Integração osTicket
                    </h2>
                    <p className="text-sm text-slate-500 font-bold mt-1 uppercase tracking-widest opacity-60">Triagem Inteligente e Automação de Workflows</p>
                </div>

                <button
                    onClick={handleSync}
                    disabled={isSyncing}
                    className="flex items-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-2xl font-bold text-sm shadow-lg hover:shadow-orange-500/20 transition-all active:scale-95 disabled:opacity-50"
                >
                    <RefreshCcw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                    Sincronizar Tickets
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                <div className="lg:col-span-1 space-y-6">
                    <div className="glass-card p-8 border-orange-500/20 bg-orange-500/5">
                        <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest mb-6 flex items-center gap-2">
                            <ShieldCheck className="w-4 h-4 text-orange-600" /> Estado da Ligação
                        </h3>
                        <div className="space-y-4">
                            <div className="flex justify-between items-center text-[10px]">
                                <span className="text-slate-500 font-bold uppercase">Servidor:</span>
                                <span className="text-slate-900 font-black">localhost/osticket</span>
                            </div>
                            <div className="flex justify-between items-center text-[10px]">
                                <span className="text-slate-500 font-bold uppercase">Tickets Hoje:</span>
                                <span className="text-slate-900 font-black">12</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="lg:col-span-3 space-y-12">
                    <section className="space-y-4">
                        <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2 mb-4">
                            <ArrowRight className="w-3 h-3 rotate-45" /> Inbox - Aguardando Triagem ({activeMockTickets.length})
                        </h3>

                        {activeMockTickets.length > 0 ? (
                            activeMockTickets.map(ticket => (
                                <div key={ticket.id} className="glass-card p-6 flex items-center justify-between group hover:border-orange-500/40 transition-all duration-300">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                            <span className="text-[10px] font-black text-orange-600 bg-orange-500/10 px-2 py-0.5 rounded-lg">{ticket.number}</span>
                                            <h4 className="text-sm font-black text-slate-800 group-hover:text-orange-600 transition-colors uppercase">{ticket.subject}</h4>
                                        </div>
                                        <p className="text-xs text-slate-500 font-medium italic">"{ticket.message}"</p>
                                    </div>

                                    <button
                                        onClick={() => processWithAI(ticket)}
                                        disabled={processingId !== null}
                                        className="ml-6 flex items-center gap-2 bg-blue-600 text-white px-5 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-blue-500/20 hover:bg-blue-700 transition-all scale-95 group-hover:scale-100 disabled:opacity-50"
                                    >
                                        {processingId === ticket.id ? <Sparkles className="w-3 h-3 animate-pulse" /> : 'Triagem IA'}
                                    </button>
                                </div>
                            ))
                        ) : (
                            <div className="p-8 text-center glass-card border-dashed border-2 opacity-50">
                                <p className="text-[10px] font-black uppercase text-slate-400">Sem tickets novos</p>
                            </div>
                        )}
                    </section>

                    {handledTickets.length > 0 && (
                        <section className="space-y-4">
                            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2 mb-4">
                                <CheckCircle2 className="w-3 h-3 text-emerald-500" /> Tickets em Atividade ({handledTickets.length})
                            </h3>
                            <div className="space-y-3">
                                {handledTickets.map(ticket => (
                                    <div key={ticket.id} className="glass-card p-4 bg-slate-50/50 border-slate-200">
                                        <div className="flex items-center justify-between mb-4">
                                            <div className="flex items-center gap-4">
                                                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                                                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-[9px] font-black text-slate-400">{ticket.number}</span>
                                                        <h5 className="text-[11px] font-black text-slate-700 uppercase">{ticket.subject}</h5>
                                                        {ticket.status === 'closed' && (
                                                            <span className="text-[8px] font-black bg-slate-900 text-white px-1.5 py-0.5 rounded uppercase">Encerrado</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-4">
                                                {ticket.status !== 'closed' && (
                                                    <>
                                                        <button
                                                            onClick={() => toggleWorkSession(ticket.id)}
                                                            className={`flex items-center gap-2 text-[8px] font-black px-4 py-2 rounded-xl uppercase tracking-widest transition-all ${workSessions[ticket.id] ? 'bg-rose-500 text-white' : 'bg-emerald-600 text-white'}`}
                                                        >
                                                            {workSessions[ticket.id] ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                                                            {workSessions[ticket.id] ? 'Parar' : 'Começar'}
                                                        </button>
                                                        <button
                                                            onClick={() => closeTicketRemote(ticket.id)}
                                                            disabled={processingId === ticket.id}
                                                            className="text-[8px] font-black text-slate-400 hover:text-red-500 uppercase px-3 py-1.5"
                                                        >
                                                            Fechar Ticket
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </div>

                                        {ticket.status !== 'closed' && (
                                            <div className="mt-4 pl-12 flex gap-2">
                                                <div className="relative flex-1">
                                                    <MessageSquare className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                                                    <input
                                                        type="text"
                                                        value={ticketComments[ticket.id] || ''}
                                                        onChange={(e) => setTicketComments(prev => ({ ...prev, [ticket.id]: e.target.value }))}
                                                        placeholder="Adicionar comentário ao ticket..."
                                                        className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-[10px] outline-none focus:border-blue-500 transition-all font-medium"
                                                    />
                                                </div>
                                                <button
                                                    onClick={() => handleSendComment(ticket.id)}
                                                    disabled={!ticketComments[ticket.id]?.trim() || processingId === ticket.id}
                                                    className="bg-slate-900 text-white p-2.5 rounded-xl disabled:opacity-20 transition-all"
                                                >
                                                    <Send className="w-4 h-4" />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            </div>
        </div>
    );
};

export default OSTicketIntegration;
