
import React, { useState, useEffect } from 'react';
import { Layers, Plus, ChevronRight, ChevronDown, CheckCircle2, Clock, AlertCircle, Link, Beaker, ShieldAlert, Trash2, X, Save, Sparkles } from 'lucide-react';
import { Requirement, TaskPriority, Task, TestCase, Risk, Project, User } from '../types';
import { db } from '../db';
import { generateUUID } from '../utils';
import { decomposeRequirement } from '../services/geminiService';

interface RequirementsViewProps {
    tasks: Task[];
    testCases: TestCase[];
    risks: Risk[];
    projects: Project[];
    currentUser: User | null;
    onNotify?: (alert: { type: 'info' | 'success' | 'warning' | 'error', title: string, message: string, userId: string }) => void;
    requirements: Requirement[];
    userFilter?: string;
}

const RequirementsView: React.FC<RequirementsViewProps> = ({ tasks, testCases, risks, projects, currentUser, requirements: propRequirements, onNotify }) => {
    const [activeTab, setActiveTab] = useState<'matrix' | 'traceability'>('matrix');
    const [requirements, setRequirements] = useState<Requirement[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        setRequirements(propRequirements);
    }, [propRequirements]);

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [editingReq, setEditingReq] = useState<Requirement | null>(null);
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        priority: TaskPriority.MEDIUM,
        status: 'Draft' as const,
        projectId: '',
        parentId: undefined as string | undefined
    });


    useEffect(() => {
        if (projects.length > 0 && !formData.projectId) {
            setFormData(prev => ({ ...prev, projectId: projects[0].id }));
        }
    }, [projects]);

    const [expanded, setExpanded] = useState<Record<string, boolean>>({ 'REQ-1': true });

    const toggleExpand = (id: string) => {
        setExpanded(prev => ({ ...prev, [id]: !prev[id] }));
    };

    const handleDelete = async (id: string) => {
        if (confirm('Tem a certeza que deseja eliminar este requisito?')) {
            await db.deleteRequirement(id);
            setRequirements(prev => prev.filter(r => r.id !== id));
        }
    };

    const handleOpenModal = (req?: Requirement, parentId?: string) => {
        if (req) {
            setEditingReq(req);
            setFormData({
                title: req.title,
                description: req.description,
                priority: req.priority,
                status: req.status,
                projectId: req.projectId,
                parentId: req.parentId
            });
        } else {
            setEditingReq(null);
            setFormData({
                title: '',
                description: '',
                priority: TaskPriority.MEDIUM,
                status: 'Draft',
                projectId: projects[0]?.id || '',
                parentId: parentId
            });
        }
        setIsModalOpen(true);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.title || !formData.projectId || isSaving) return;

        setIsSaving(true);
        try {
            const req: Requirement = {
                id: editingReq ? editingReq.id : generateUUID(),
                ...formData,
                ownerId: currentUser?.id || ''
            };

            await db.saveRequirement(req);

            if (editingReq) {
                setRequirements(prev => prev.map(r => r.id === req.id ? req : r));
                if (onNotify && currentUser && editingReq.ownerId && editingReq.ownerId !== currentUser.id) {
                    onNotify({
                        type: 'info',
                        title: 'Requisito Atualizado',
                        message: `${currentUser.name} atualizou o requisito "${req.title}"`,
                        userId: editingReq.ownerId
                    });
                }
            } else {
                setRequirements(prev => [...prev, req]);
            }

            setIsModalOpen(false);
        } catch (error) {
            console.error('Error saving requirement:', error);
            alert('Falha ao guardar requisito.');
        } finally {
            setIsSaving(false);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'Implemented': return 'text-emerald-400 bg-emerald-400/10';
            case 'Approved': return 'text-blue-400 bg-blue-400/10';
            case 'Verified': return 'text-purple-400 bg-purple-400/10';
            default: return 'text-slate-400 bg-slate-400/10';
        }
    };

    const renderRequirement = (req: Requirement, depth = 0) => {
        const children = requirements.filter(r => r.parentId === req.id);
        const isExpanded = expanded[req.id];

        return (
            <div key={req.id} className="space-y-2">
                <div
                    className="glass-card p-4 flex items-center gap-4 group cursor-pointer hover:border-blue-500/50 transition-all"
                    style={{ marginLeft: `${depth * 24}px` }}
                    onClick={() => toggleExpand(req.id)}
                >
                    {children.length > 0 ? (
                        isExpanded ? <ChevronDown size={14} className="text-slate-500" /> : <ChevronRight size={14} className="text-slate-500" />
                    ) : <div className="w-[14px]" />}

                    <div className="flex-1">
                        <div className="flex items-center gap-3">
                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{req.id}</span>
                            <h4 className="text-sm font-black text-white group-hover:text-blue-400 transition-colors uppercase">{req.title}</h4>
                            <span className={`text-[8px] font-black px-2 py-0.5 rounded-lg uppercase ${getStatusColor(req.status)}`}>
                                {req.status}
                            </span>
                        </div>
                        {req.description && (
                            <p className="text-[10px] text-slate-500 font-medium mt-1 line-clamp-1">{req.description}</p>
                        )}
                    </div>

                    <div className="flex items-center gap-6">
                        <div className="text-right">
                            <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Priority</p>
                            <p className="text-[10px] font-bold text-white uppercase">{req.priority}</p>
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={async (e) => {
                                    e.stopPropagation();
                                    if (confirm(`Deseja decompor "${req.title}" em sub-tarefas usando IA?`)) {
                                        const parts = await decomposeRequirement(req.title, req.description);
                                        for (const part of parts) {
                                            const subReq: Requirement = {
                                                id: generateUUID(),
                                                title: part.title,
                                                description: part.description,
                                                priority: req.priority,
                                                status: 'Draft',
                                                projectId: req.projectId,
                                                parentId: req.id,
                                                ownerId: currentUser?.id || ''
                                            };
                                            await db.saveRequirement(subReq);
                                        }
                                        const data = await db.getAllRequirements();
                                        setRequirements(data);
                                        setExpanded(prev => ({ ...prev, [req.id]: true }));
                                    }
                                }}
                                className="p-2 bg-slate-800 rounded-xl text-amber-400 hover:text-amber-300 opacity-0 group-hover:opacity-100 transition-all shadow-lg"
                                title="Decompor com IA"
                            >
                                <Sparkles size={14} />
                            </button>
                            <button
                                onClick={(e) => { e.stopPropagation(); handleOpenModal(req); }}
                                className="p-2 bg-slate-800 rounded-xl text-slate-500 hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-all shadow-lg"
                                title="Editar"
                            >
                                <AlertCircle size={14} />
                            </button>
                            <button
                                onClick={(e) => { e.stopPropagation(); handleDelete(req.id); }}
                                className="p-2 bg-slate-800 rounded-xl text-slate-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all shadow-lg"
                                title="Eliminar"
                            >
                                <Trash2 size={14} />
                            </button>
                            <button
                                onClick={(e) => { e.stopPropagation(); handleOpenModal(undefined, req.id); }}
                                className="p-2 bg-slate-800 rounded-xl text-slate-400 hover:text-white opacity-0 group-hover:opacity-100 transition-all shadow-lg"
                                title="Adicionar Requisito Filho"
                            >
                                <Plus size={14} />
                            </button>
                        </div>
                    </div>
                </div>

                {isExpanded && children.map(child => renderRequirement(child, depth + 1))}
            </div>
        );
    };

    if (loading) return (
        <div className="flex flex-col items-center justify-center p-20 space-y-4">
            <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-sm font-black text-slate-500 uppercase tracking-widest">A carregar requisitos...</p>
        </div>
    );

    return (
        <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500 pb-20">
            <div className="flex justify-between items-end">
                <div>
                    <h2 className="text-3xl font-black text-white tracking-tight">Scope & Requirements</h2>
                    <p className="text-slate-400 font-medium mt-1">Hierarchical matrix and end-to-end traceability.</p>
                </div>
                <div className="flex gap-4">
                    <div className="flex gap-2 bg-slate-900 p-1.5 rounded-[1.5rem] border border-slate-800 shadow-xl">
                        <button
                            onClick={() => setActiveTab('matrix')}
                            className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'matrix' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                        >
                            Hierarchy Matrix
                        </button>
                        <button
                            onClick={() => setActiveTab('traceability')}
                            className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'traceability' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                        >
                            Traceability Matrix
                        </button>
                    </div>

                    <button
                        onClick={() => handleOpenModal()}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-500/20 transition-all active:scale-95 flex items-center gap-2"
                    >
                        <Plus size={18} /> Novo Requisito
                    </button>
                </div>
            </div>

            {activeTab === 'matrix' ? (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                        {[
                            { label: 'Total', count: requirements.length, icon: Layers, color: 'text-blue-400' },
                            { label: 'Approved', count: requirements.filter(r => r.status === 'Approved').length, icon: Clock, color: 'text-amber-400' },
                            { label: 'Implemented', count: requirements.filter(r => r.status === 'Implemented').length, icon: CheckCircle2, color: 'text-emerald-400' },
                            { label: 'Verified', count: requirements.filter(r => r.status === 'Verified').length, icon: ShieldAlert, color: 'text-purple-400' },
                        ].map((stat, i) => (
                            <div key={i} className="glass-card p-6 flex items-center gap-4 border-slate-800/50">
                                <div className={`p-3 rounded-2xl bg-slate-900 shadow-xl border border-slate-700/50 ${stat.color}`}>
                                    <stat.icon size={24} />
                                </div>
                                <div>
                                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{stat.label}</p>
                                    <p className="text-2xl font-black text-white">{stat.count}</p>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="space-y-4">
                        {requirements.filter(r => !r.parentId).map(req => renderRequirement(req))}
                        {requirements.length === 0 && (
                            <div className="p-20 border-2 border-dashed border-slate-800 rounded-[3rem] text-center bg-slate-900/40">
                                <Layers className="w-12 h-12 text-slate-800 mx-auto mb-4" />
                                <p className="text-slate-600 font-black uppercase tracking-widest text-xs">Nenhum requisito registado</p>
                                <button
                                    onClick={() => handleOpenModal()}
                                    className="mt-6 text-blue-400 font-black uppercase text-[10px] tracking-widest hover:text-blue-300 transition-colors"
                                >
                                    + Criar primeiro requisito
                                </button>
                            </div>
                        )}
                    </div>
                </>
            ) : (
                <div className="glass-card overflow-hidden rounded-[2rem] border-slate-800 shadow-2xl">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-900 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">
                                <th className="p-8 border-b border-slate-800">Requirement Path</th>
                                <th className="p-8 border-b border-slate-800 text-center">Implementation (Tasks)</th>
                                <th className="p-8 border-b border-slate-800 text-center">Verification (QA)</th>
                                <th className="p-8 border-b border-slate-800 text-center">Exposure (Risk)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800 bg-slate-900/40">
                            {requirements.map(req => {
                                const linkedTasks = tasks.filter(t => t.requirementId === req.id);
                                const linkedTests = testCases.filter(tc => tc.linkedRequirementId === req.id);
                                const linkedRisksInRange = risks.filter(rk => linkedTasks.some(lt => lt.riskId === rk.id));

                                return (
                                    <tr key={req.id} className="hover:bg-slate-800/10 transition-colors group">
                                        <td className="p-8">
                                            <span className="text-[10px] font-black text-slate-600 block mb-1 uppercase tracking-widest">{req.id}</span>
                                            <span className="text-sm font-black text-white group-hover:text-blue-400 transition-colors uppercase">{req.title}</span>
                                        </td>
                                        <td className="p-8">
                                            <div className="flex flex-col items-center gap-2">
                                                {linkedTasks.length > 0 ? linkedTasks.map(t => (
                                                    <div key={t.id} className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-400 w-full max-w-[200px]">
                                                        <CheckCircle2 size={12} className="shrink-0" />
                                                        <span className="text-[9px] font-black uppercase tracking-tight truncate">{t.title}</span>
                                                    </div>
                                                )) : (
                                                    <span className="text-[9px] text-slate-700 font-black uppercase tracking-widest px-3 py-1 bg-slate-800/50 rounded-lg">Unlinked</span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="p-8">
                                            <div className="flex flex-col items-center gap-2">
                                                {linkedTests.length > 0 ? linkedTests.map(tc => (
                                                    <div key={tc.id} className="flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 border border-blue-500/20 rounded-lg text-blue-400 w-full max-w-[200px]">
                                                        <Beaker size={12} className="shrink-0" />
                                                        <span className="text-[9px] font-black uppercase tracking-tight truncate">{tc.id}: {tc.lastRunStatus || 'No Run'}</span>
                                                    </div>
                                                )) : (
                                                    <span className="text-[9px] text-slate-700 font-black uppercase tracking-widest px-3 py-1 bg-slate-800/50 rounded-lg">No Test</span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="p-8">
                                            <div className="flex flex-col items-center gap-2">
                                                {linkedRisksInRange.length > 0 ? linkedRisksInRange.map(rk => (
                                                    <div key={rk.id} className="flex items-center gap-2 px-3 py-1.5 bg-rose-500/10 border border-rose-500/20 rounded-lg text-rose-400 w-full max-w-[200px]">
                                                        <ShieldAlert size={12} className="shrink-0" />
                                                        <span className="text-[9px] font-black uppercase tracking-tight truncate">SCORE: {rk.score}</span>
                                                    </div>
                                                )) : (
                                                    <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-800/50 rounded-lg text-slate-600">
                                                        <ShieldAlert size={12} className="shrink-0" />
                                                        <span className="text-[9px] font-black uppercase tracking-widest">SECURE</span>
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {/* CREATION/EDIT MODAL */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[1000] flex items-center justify-center p-6 bg-slate-950/90 backdrop-blur-xl">
                    <div className="bg-slate-900 rounded-[3rem] w-full max-w-2xl max-h-[90vh] shadow-2xl border border-slate-800 animate-in fade-in zoom-in duration-300 overflow-hidden flex flex-col">
                        <div className="p-10 border-b border-slate-800 flex justify-between items-center shrink-0">
                            <div className="flex items-center gap-4">
                                <div className="bg-blue-600 p-3 rounded-2xl shadow-xl shadow-blue-500/20 text-white">
                                    <Layers size={24} />
                                </div>
                                <div className="flex flex-col">
                                    <h2 className="text-2xl font-black text-white tracking-tight">
                                        {editingReq ? 'Editar Requisito' : 'Novo Requisito'}
                                    </h2>
                                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Escopo do Projeto</span>
                                </div>
                            </div>
                            <button onClick={() => setIsModalOpen(false)} className="p-3 bg-slate-800 hover:bg-slate-700 rounded-2xl text-slate-400 transition-all active:scale-95"><X size={20} /></button>
                        </div>

                        <form onSubmit={handleSave} className="flex-1 overflow-y-auto custom-scrollbar p-10 space-y-8">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="md:col-span-2">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3 ml-1">Título do Requisito</label>
                                    <input
                                        type="text"
                                        value={formData.title}
                                        onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                                        placeholder="Ex: Gestão de Inventário Offline"
                                        className="w-full px-6 py-4 bg-slate-800 border-2 border-transparent focus:border-blue-500/40 rounded-2xl outline-none text-sm font-bold text-white shadow-inner transition-all"
                                        required
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3 ml-1">Descrição Detalhada</label>
                                    <textarea
                                        value={formData.description}
                                        onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                                        className="w-full px-6 py-4 bg-slate-800 border-2 border-transparent focus:border-blue-500/40 rounded-2xl outline-none text-sm font-medium text-slate-300 h-32 resize-none transition-all"
                                        placeholder="Descreva o requisito técnico ou de negócio..."
                                    />
                                </div>

                                <div>
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3 ml-1">Prioridade</label>
                                    <select
                                        value={formData.priority}
                                        onChange={(e) => setFormData(prev => ({ ...prev, priority: e.target.value as any }))}
                                        className="w-full px-6 py-4 bg-slate-900 border-2 border-slate-800 rounded-2xl outline-none text-xs font-black uppercase text-white tracking-widest appearance-none cursor-pointer"
                                    >
                                        {Object.values(TaskPriority).map(p => <option key={p} value={p}>{p}</option>)}
                                    </select>
                                </div>

                                <div>
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3 ml-1">Estado</label>
                                    <select
                                        value={formData.status}
                                        onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as any }))}
                                        className="w-full px-6 py-4 bg-slate-900 border-2 border-slate-800 rounded-2xl outline-none text-xs font-black uppercase text-white tracking-widest appearance-none cursor-pointer"
                                    >
                                        <option value="Draft">Draft (Rascunho)</option>
                                        <option value="Requested">Requested (Solicitado)</option>
                                        <option value="Approved">Approved (Aprovado)</option>
                                        <option value="Implemented">Implemented (Implementado)</option>
                                        <option value="Verified">Verified (Verificado)</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3 ml-1">Projeto Relacionado</label>
                                    <select
                                        value={formData.projectId}
                                        onChange={(e) => setFormData(prev => ({ ...prev, projectId: e.target.value }))}
                                        className="w-full px-6 py-4 bg-slate-900 border-2 border-slate-800 rounded-2xl outline-none text-xs font-black uppercase text-white tracking-widest appearance-none cursor-pointer"
                                        required
                                    >
                                        <option value="">Selecione um Projeto</option>
                                        {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                    </select>
                                </div>

                                <div>
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3 ml-1">Requisito Pai (Opcional)</label>
                                    <select
                                        value={formData.parentId || ''}
                                        onChange={(e) => setFormData(prev => ({ ...prev, parentId: e.target.value || undefined }))}
                                        className="w-full px-6 py-4 bg-slate-900 border-2 border-slate-800 rounded-2xl outline-none text-xs font-black uppercase text-white tracking-widest appearance-none cursor-pointer"
                                    >
                                        <option value="">Nenhum (Raiz)</option>
                                        {requirements.filter(r => r.id !== editingReq?.id).map(r => (
                                            <option key={r.id} value={r.id}>{r.id}: {r.title}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </form>

                        <div className="p-10 bg-slate-900 border-t border-slate-800 flex gap-4 shrink-0">
                            <button
                                type="submit"
                                onClick={handleSave}
                                disabled={isSaving}
                                className="flex-1 py-5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-[1.5rem] font-black text-xs uppercase tracking-[0.2em] shadow-2xl shadow-blue-500/20 transition-all active:scale-95 flex items-center justify-center gap-2"
                            >
                                {isSaving ? <span className="animate-spin border-2 border-white border-t-transparent w-4 h-4 rounded-full mr-2" /> : <Save size={18} />}
                                {isSaving ? 'A Guardar...' : editingReq ? 'Confirmar Alterações' : 'Registar Requisito'}
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsModalOpen(false)}
                                className="px-10 py-5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-[1.5rem] font-black text-xs uppercase tracking-[0.2em] transition-all"
                            >
                                Cancelar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default RequirementsView;
