
import React, { useState, useEffect } from 'react';
import { AlertTriangle, Plus, ShieldAlert, Target, ShieldCheck, Trash2, X, Save } from 'lucide-react';
import { Risk, Project, Alert, User } from '../types';
import { db } from '../db';
import { suggestRiskMitigation } from '../services/geminiService';
import { generateUUID } from '../utils';

interface RiskRegisterViewProps {
    projects?: Project[];
    risks?: Risk[];
    onNotify?: (alert: Omit<Alert, 'id' | 'timestamp' | 'read' | 'userId'> & { userId?: string }) => void;
    currentUser: User | null;
    userFilter?: string;
}

const RiskRegisterView: React.FC<RiskRegisterViewProps> = ({ projects = [], risks: propRisks = [], onNotify, currentUser, userFilter }) => {
    const [risks, setRisks] = useState<Risk[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        setRisks(propRisks);
    }, [propRisks]);

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [editingRisk, setEditingRisk] = useState<Risk | null>(null);
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        probability: 3 as 1 | 2 | 3 | 4 | 5,
        impact: 3 as 1 | 2 | 3 | 4 | 5,
        status: 'Open' as const,
        projectId: '',
        mitigationPlan: ''
    });


    const handleOpenModal = (risk?: Risk) => {
        if (risk) {
            setEditingRisk(risk);
            setFormData({
                title: risk.title,
                description: risk.description,
                probability: risk.probability,
                impact: risk.impact,
                status: risk.status,
                projectId: risk.projectId || (projects[0]?.id || ''),
                mitigationPlan: risk.mitigationPlan || ''
            });
        } else {
            setEditingRisk(null);
            setFormData({
                title: '',
                description: '',
                probability: 3,
                impact: 3,
                status: 'Open',
                projectId: projects[0]?.id || '',
                mitigationPlan: ''
            });
        }
        setIsModalOpen(true);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.title || isSaving) return;

        setIsSaving(true);
        try {
            const risk: Risk = {
                id: editingRisk ? editingRisk.id : generateUUID(),
                title: formData.title,
                description: formData.description,
                probability: formData.probability,
                impact: formData.impact,
                status: formData.status || 'Open',
                projectId: formData.projectId || undefined,
                mitigationPlan: formData.mitigationPlan || '',
                score: formData.probability * formData.impact,
                ownerId: editingRisk?.ownerId || currentUser?.id
            };

            await db.saveRisk(risk);

            if (editingRisk) {
                setRisks(prev => prev.map(r => r.id === risk.id ? risk : r));
                if (onNotify) {
                    onNotify({
                        type: 'info',
                        title: 'Risco Atualizado',
                        message: `O risco "${risk.title}" foi atualizado: Estado ${risk.status}, Probabilidade ${risk.probability}, Impacto ${risk.impact}.`
                    });
                }
            } else {
                setRisks(prev => [risk, ...prev]);
                if (onNotify) {
                    onNotify({
                        type: 'success',
                        title: 'Novo Risco Identificado',
                        message: `O risco "${risk.title}" foi registado com sucesso com Score: ${risk.score}.`
                    });
                }
            }

            setIsModalOpen(false);
        } catch (error: any) {
            console.error('Error saving risk:', error);
            if (onNotify) {
                onNotify({
                    type: 'error',
                    title: 'Erro ao Guardar Risco',
                    message: error.message || 'Ocorreu um problema ao guardar os dados no servidor.'
                });
            } else {
                alert(`Falha ao guardar risco: ${error.message || 'Erro desconhecido'}`);
            }
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (confirm('Eliminar este risco?')) {
            await db.deleteRisk(id);
            setRisks(prev => prev.filter(r => r.id !== id));
        }
    };

    const getScoreColor = (score: number) => {
        if (score >= 15) return 'text-rose-500 bg-rose-500/10 border-rose-500/20';
        if (score >= 10) return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
        return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
    };

    if (loading) return <div className="p-10 text-center text-slate-500 font-black uppercase tracking-widest">A carregar riscos...</div>;

    return (
        <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500 pb-20">
            <div className="flex justify-between items-end">
                <div>
                    <h2 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
                        <ShieldAlert className="text-amber-500" /> Enterprise Risk Register
                    </h2>
                    <p className="text-slate-400 font-medium mt-1">Identify, assess, and mitigate project risks to ensure stability.</p>
                </div>
                <button
                    onClick={() => handleOpenModal()}
                    className="bg-amber-600 hover:bg-amber-700 text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-amber-500/20 transition-all active:scale-95 flex items-center gap-2"
                >
                    <Plus size={18} /> Log New Risk
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="glass-card p-8 flex flex-col items-center justify-center min-h-[300px] border-dashed border-2">
                    <Target className="w-12 h-12 text-slate-700 mb-4 opacity-20" />
                    <p className="text-slate-500 font-black uppercase tracking-widest text-xs">Risk Matrix Heatmap</p>
                    <p className="text-[10px] text-slate-600 font-bold mt-2">Visualization of Impact vs Probability</p>
                </div>

                <div className="space-y-4">
                    <div className="p-6 bg-slate-800/20 border border-slate-800 rounded-3xl">
                        <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4">Risk Summary</h4>
                        <div className="space-y-3">
                            <div className="flex justify-between items-center text-xs font-bold text-slate-300">
                                <span>High Risks</span>
                                <span className="text-rose-400">{risks.filter(r => r.score >= 15).length}</span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
                                <div className="h-full bg-rose-500" style={{ width: `${(risks.filter(r => r.score >= 15).length / (risks.length || 1)) * 100}%` }} />
                            </div>
                            <div className="flex justify-between items-center text-xs font-bold text-slate-300 pt-2">
                                <span>Mitigated Risks</span>
                                <span className="text-emerald-400">{risks.filter(r => r.status === 'Mitigated').length}</span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
                                <div className="h-full bg-emerald-500" style={{ width: `${(risks.filter(r => r.status === 'Mitigated').length / (risks.length || 1)) * 100}%` }} />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
                {risks.map(risk => (
                    <div key={risk.id} className="glass-card p-6 border-l-4 border-l-transparent hover:border-l-blue-500 transition-all group">
                        <div className="flex justify-between items-start mb-4">
                            <div className="flex items-center gap-3">
                                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{risk.id}</span>
                                <h4 className="font-black text-white text-lg tracking-tight group-hover:text-blue-400 transition-colors uppercase">{risk.title}</h4>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className={`px-4 py-2 rounded-xl border-2 font-black text-sm ${getScoreColor(risk.score)} flex items-center gap-2`}>
                                    <AlertTriangle size={14} /> Score: {risk.score}
                                </div>
                                <button
                                    onClick={(e) => { e.stopPropagation(); handleOpenModal(risk); }}
                                    className="p-2 bg-slate-800 rounded-xl text-slate-500 hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-all"
                                >
                                    <ShieldAlert size={16} />
                                </button>
                                <button
                                    onClick={() => handleDelete(risk.id)}
                                    className="p-2 bg-slate-800 rounded-xl text-slate-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </div>

                        <p className="text-sm text-slate-400 mb-6 font-medium leading-relaxed">{risk.description}</p>

                        <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-800 mb-6">
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2 text-emerald-400">
                                    <ShieldCheck size={14} />
                                    <span className="text-[10px] font-black uppercase tracking-widest">Mitigation Plan</span>
                                </div>
                                <button
                                    onClick={async () => {
                                        const suggestion = await suggestRiskMitigation(risk.title, risk.description);
                                        const updatedRisk = { ...risk, mitigationPlan: suggestion };
                                        await db.saveRisk(updatedRisk);
                                        setRisks(prev => prev.map(r => r.id === risk.id ? updatedRisk : r));
                                    }}
                                    className="flex items-center gap-1.5 text-[8px] font-black uppercase tracking-widest text-emerald-500 hover:text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-lg transition-all"
                                >
                                    Sugerir com IA
                                </button>
                            </div>
                            <p className="text-xs text-slate-300 font-medium italic">"{risk.mitigationPlan || 'Nenhum plano registado.'}"</p>
                        </div>

                        <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-slate-500">
                            <div className="flex gap-6">
                                <span>Probabilidade: <span className="text-slate-300">{risk.probability}/5</span></span>
                                <span>Impacto: <span className="text-slate-300">{risk.impact}/5</span></span>
                            </div>
                            <span className={`px-2 py-0.5 rounded-lg ${risk.status === 'Mitigated' ? 'bg-emerald-400/10 text-emerald-400' : 'bg-amber-400/10 text-amber-400'}`}>
                                {risk.status}
                            </span>
                        </div>
                    </div>
                ))}
                {risks.length === 0 && (
                    <div className="p-20 border-2 border-dashed border-slate-800 rounded-[3rem] text-center">
                        <ShieldAlert className="w-12 h-12 text-slate-800 mx-auto mb-4" />
                        <p className="text-slate-600 font-black uppercase tracking-widest text-xs">Nenhum risco registado</p>
                    </div>
                )}
            </div>

            {/* CREATION MODAL */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[1000] flex items-center justify-center p-6 bg-slate-950/90 backdrop-blur-xl">
                    <div className="bg-slate-900 rounded-[3rem] w-full max-w-2xl max-h-[90vh] shadow-2xl border border-slate-800 animate-in fade-in zoom-in duration-300 overflow-hidden flex flex-col">
                        <div className="p-10 border-b border-slate-800 flex justify-between items-center shrink-0">
                            <div className="flex items-center gap-4">
                                <div className="bg-amber-600 p-3 rounded-2xl shadow-xl shadow-amber-500/20 text-white">
                                    <AlertTriangle size={24} />
                                </div>
                                <div className="flex flex-col">
                                    <h2 className="text-2xl font-black text-white tracking-tight">
                                        {editingRisk ? 'Editar Risco' : 'Registrar Novo Risco'}
                                    </h2>
                                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Avaliação de Ameaças</span>
                                </div>
                            </div>
                            <button onClick={() => setIsModalOpen(false)} className="p-3 bg-slate-800 hover:bg-slate-700 rounded-2xl text-slate-400 transition-all active:scale-95"><X size={20} /></button>
                        </div>

                        <form onSubmit={handleSave} className="flex-1 overflow-y-auto custom-scrollbar p-10 space-y-8">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="md:col-span-2">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3 ml-1">Título do Risco</label>
                                    <input
                                        type="text"
                                        value={formData.title}
                                        onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                                        placeholder="Ex: Falha na Integração de Pagamentos"
                                        className="w-full px-6 py-4 bg-slate-800 border-2 border-transparent focus:border-amber-500/40 rounded-2xl outline-none text-sm font-bold text-white shadow-inner transition-all"
                                        required
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3 ml-1">Descrição</label>
                                    <textarea
                                        value={formData.description}
                                        onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                                        className="w-full px-6 py-4 bg-slate-800 border-2 border-transparent focus:border-amber-500/40 rounded-2xl outline-none text-sm font-medium text-slate-300 h-32 resize-none transition-all"
                                        placeholder="Descreva o cenário de risco e impacto potencial..."
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3 ml-1">Plano de Mitigação</label>
                                    <textarea
                                        value={formData.mitigationPlan}
                                        onChange={(e) => setFormData(prev => ({ ...prev, mitigationPlan: e.target.value }))}
                                        className="w-full px-6 py-4 bg-slate-800 border-2 border-transparent focus:border-amber-500/40 rounded-2xl outline-none text-sm font-medium text-slate-300 h-24 resize-none transition-all"
                                        placeholder="Como pretendemos reduzir ou eliminar este risco?"
                                    />
                                </div>

                                <div>
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3 ml-1">Probabilidade (1-5)</label>
                                    <select
                                        value={formData.probability}
                                        onChange={(e) => setFormData(prev => ({ ...prev, probability: parseInt(e.target.value) as any }))}
                                        className="w-full px-6 py-4 bg-slate-900 border-2 border-slate-800 rounded-2xl outline-none text-xs font-black uppercase text-white tracking-widest appearance-none cursor-pointer"
                                    >
                                        {[1, 2, 3, 4, 5].map(v => <option key={v} value={v}>{v}</option>)}
                                    </select>
                                </div>

                                <div>
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3 ml-1">Impacto (1-5)</label>
                                    <select
                                        value={formData.impact}
                                        onChange={(e) => setFormData(prev => ({ ...prev, impact: parseInt(e.target.value) as any }))}
                                        className="w-full px-6 py-4 bg-slate-900 border-2 border-slate-800 rounded-2xl outline-none text-xs font-black uppercase text-white tracking-widest appearance-none cursor-pointer"
                                    >
                                        {[1, 2, 3, 4, 5].map(v => <option key={v} value={v}>{v}</option>)}
                                    </select>
                                </div>

                                <div>
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3 ml-1">Estado</label>
                                    <select
                                        value={formData.status}
                                        onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as any }))}
                                        className="w-full px-6 py-4 bg-slate-900 border-2 border-slate-800 rounded-2xl outline-none text-xs font-black uppercase text-white tracking-widest appearance-none cursor-pointer"
                                    >
                                        <option value="Open">Open</option>
                                        <option value="Mitigated">Mitigated</option>
                                        <option value="Occurred">Occurred</option>
                                        <option value="Closed">Closed</option>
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
                            </div>
                        </form>

                        <div className="p-10 bg-slate-900 border-t border-slate-800 flex gap-4 shrink-0">
                            <button
                                type="submit"
                                onClick={handleSave}
                                disabled={isSaving}
                                className="flex-1 py-5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-[1.5rem] font-black text-xs uppercase tracking-[0.2em] shadow-2xl shadow-amber-500/20 transition-all active:scale-95 flex items-center justify-center gap-2"
                            >
                                {isSaving ? <span className="animate-spin border-2 border-white border-t-transparent w-4 h-4 rounded-full mr-2" /> : <Save size={18} />}
                                {isSaving ? 'A Guardar...' : editingRisk ? 'Confirmar Alterações' : 'Registar Risco'}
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

export default RiskRegisterView;
