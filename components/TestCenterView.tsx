import React, { useState, useEffect } from 'react';
import {
    CheckCircle2, XCircle, Play, Plus, Search, Filter, Beaker, Trash2, X,
    MessageSquare, ShieldCheck, ShieldAlert, Clock, User as UserIcon, Camera, ChevronRight, ChevronLeft
} from 'lucide-react';
import { TestCase, Project, Requirement, Alert, TestRun, TestStepResult, Attachment, User } from '../types';
import { supabaseDB as db } from '../supabaseDB';
import { generateUUID } from '../utils';
import { motion, AnimatePresence } from 'framer-motion';

interface TestCenterViewProps {
    onNotify?: (alert: Omit<Alert, 'id' | 'timestamp' | 'read' | 'userId'> & { userId?: string }) => void;
    testCases: TestCase[];
    projects: Project[];
    requirements: Requirement[];
    currentUser: User | null;
    userFilter?: string;
}

const TestCenterView: React.FC<TestCenterViewProps> = ({ onNotify, testCases: propTestCases, projects: propProjects, requirements: propRequirements, currentUser, userFilter }) => {
    const [testCases, setTestCases] = useState<TestCase[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [requirements, setRequirements] = useState<Requirement[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        setTestCases(propTestCases);
        setProjects(propProjects);
        setRequirements(propRequirements);
    }, [propTestCases, propProjects, propRequirements]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    // Form state
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [steps, setSteps] = useState<string[]>(['']);
    const [expectedResult, setExpectedResult] = useState('');
    const [linkedRequirementId, setLinkedRequirementId] = useState('');
    const [status, setStatus] = useState<'Draft' | 'Ready' | 'Obsolete'>('Draft');
    const [projectId, setProjectId] = useState('');

    // Execution state
    const [executingTest, setExecutingTest] = useState<TestCase | null>(null);
    const [currentStepIndex, setCurrentStepIndex] = useState(0);
    const [stepResults, setStepResults] = useState<Record<number, 'Pass' | 'Fail'>>({});
    const [stepComments, setStepComments] = useState<Record<number, string>>({});
    const [stepEvidence, setStepEvidence] = useState<Record<number, Attachment[]>>({});
    const [execNotes, setExecNotes] = useState('');
    const [isExecuting, setIsExecuting] = useState(false);

    // History state
    const [selectedTestCase, setSelectedTestCase] = useState<TestCase | null>(null);
    const [testRuns, setTestRuns] = useState<TestRun[]>([]);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);

    const handleViewHistory = async (tc: TestCase) => {
        setSelectedTestCase(tc);
        setIsHistoryOpen(true);
        try {
            const runs = await db.getAllTestRuns(tc.id);
            setTestRuns(runs);
        } catch (error) {
            console.error('Erro ao carregar execuções:', error);
        }
    };


    const handleOpenModal = () => {
        setTitle('');
        setDescription('');
        setSteps(['']);
        setExpectedResult('');
        setLinkedRequirementId('');
        setStatus('Draft');
        setProjectId(projects[0]?.id || '');
        setIsModalOpen(true);
    };

    const handleSaveTestCase = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim()) {
            alert('O título é obrigatório');
            return;
        }

        setIsSaving(true);
        try {
            const newTestCase: TestCase = {
                id: generateUUID(),
                title,
                description,
                steps: steps.filter(s => s.trim() !== ''),
                expectedResult,
                linkedRequirementId: linkedRequirementId || undefined,
                status,
                lastRunStatus: 'Not Run',
                projectId: projectId || undefined,
                history: [{ id: generateUUID(), timestamp: Date.now(), message: 'Caso de teste criado', type: 'creation' }],
                ownerId: currentUser?.id
            };

            await db.saveTestCase(newTestCase);

            // Reload test cases to get the one with generated ID
            const updatedTestCases = await db.getAllTestCases();
            setTestCases(updatedTestCases);
            setIsModalOpen(false);

            if (onNotify) {
                onNotify({
                    type: 'success',
                    title: 'Caso de Teste Registado',
                    message: `O novo teste "${title}" foi adicionado com sucesso ao projeto.`
                });
            }
        } catch (error) {
            console.error('Erro ao guardar caso de teste:', error);
            if (onNotify) {
                onNotify({
                    type: 'error',
                    title: 'Erro ao Guardar Teste',
                    message: error instanceof Error ? error.message : 'Falha ao comunicar com o servidor.'
                });
            } else {
                alert(`Erro: ${error instanceof Error ? error.message : String(error)}`);
            }
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (confirm('Eliminar este caso de teste?')) {
            try {
                await db.deleteTestCase(id);
                setTestCases(prev => prev.filter(t => t.id !== id));
                if (onNotify) {
                    onNotify({
                        type: 'info',
                        title: 'Teste Eliminado',
                        message: `O caso de teste ${id} foi removido permanentemente.`
                    });
                }
            } catch (error: any) {
                if (onNotify) {
                    onNotify({
                        type: 'error',
                        title: 'Erro ao Eliminar',
                        message: error.message || 'Falha ao remover o teste.'
                    });
                }
            }
        }
    };

    const handleRunTest = (tc: TestCase) => {
        setExecutingTest(tc);
        setCurrentStepIndex(0);
        setStepResults({});
        setStepComments({});
        setStepEvidence({});
        setExecNotes('');
        setIsExecuting(true);
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || currentStepIndex === undefined) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const newAtt = {
                id: generateUUID(),
                label: file.name,
                mimeType: file.type,
                size: file.size,
                data: event.target?.result as string
            };
            setStepEvidence(prev => ({
                ...prev,
                [currentStepIndex]: [...(prev[currentStepIndex] || []), newAtt]
            }));
        };
        reader.readAsDataURL(file);
    };

    const handleFinishExecution = async () => {
        if (!executingTest) return;

        const anyResult = Object.keys(stepResults).length > 0;
        if (!anyResult && !confirm('Nenhum passo foi marcado. Deseja finalizar mesmo assim?')) return;

        const finalStatus = Object.values(stepResults).some(r => r === 'Fail') ? 'Fail' : 'Pass';

        try {
            // Guardar a execução detalhada
            const newRun: TestRun = {
                id: generateUUID(),
                testCaseId: executingTest.id,
                projectId: executingTest.projectId || '',
                testerId: currentUser?.id || '',
                timestamp: Date.now(),
                status: finalStatus,
                stepResults: Object.entries(stepResults).map(([idx, res]) => ({
                    stepIndex: parseInt(idx),
                    status: res as 'Pass' | 'Fail',
                    comment: stepComments[parseInt(idx)] || ''
                })),
                notes: execNotes,
                evidence: Object.values(stepEvidence).flat() as Attachment[]
            };

            await db.saveTestRun(newRun);

            const updated: TestCase = {
                ...executingTest,
                lastRunStatus: finalStatus,
                lastRunId: newRun.id,
                history: [
                    ...executingTest.history,
                    {
                        id: generateUUID(),
                        timestamp: Date.now(),
                        message: `Teste executado: ${finalStatus.toUpperCase()}. ${execNotes}`,
                        type: finalStatus === 'Pass' ? 'status' : 'edit'
                    }
                ]
            };
            await db.saveTestCase(updated);
            setTestCases(prev => prev.map(t => t.id === executingTest.id ? updated : t));

            if (onNotify) {
                onNotify({
                    type: finalStatus === 'Pass' ? 'success' : 'error',
                    title: 'Execução Concluída',
                    message: `O teste "${executingTest.title}" terminou com o estado: ${finalStatus.toUpperCase()}.`
                });
            }
            setIsExecuting(false);
            setExecutingTest(null);
        } catch (error: any) {
            if (onNotify) {
                onNotify({
                    type: 'error',
                    title: 'Erro ao Gravar Execução',
                    message: error.message
                });
            }
        }
    };

    const addStep = () => {
        setSteps([...steps, '']);
    };

    const updateStep = (index: number, value: string) => {
        const newSteps = [...steps];
        newSteps[index] = value;
        setSteps(newSteps);
    };

    const removeStep = (index: number) => {
        setSteps(steps.filter((_, i) => i !== index));
    };

    const getRunStatusColor = (status?: string) => {
        switch (status) {
            case 'Pass': return 'text-emerald-400 bg-emerald-400/10';
            case 'Fail': return 'text-rose-400 bg-rose-400/10';
            case 'Blocked': return 'text-amber-400 bg-amber-400/10';
            default: return 'text-slate-400 bg-slate-400/10';
        }
    };

    if (loading) return <div className="p-10 text-center text-slate-500 font-black uppercase tracking-widest">A carregar testes...</div>;

    return (
        <>
            <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
                <div className="flex justify-between items-end">
                    <div>
                        <h2 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
                            <Beaker className="text-blue-500" /> QA Test Center
                        </h2>
                        <p className="text-slate-400 font-medium mt-1">Quality assurance, testing cycles, and defect tracking.</p>
                    </div>
                    <div className="flex gap-4">
                        <button className="bg-slate-800 border border-slate-700 hover:bg-slate-700 text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all hover:border-blue-500/50">
                            Run All Tests
                        </button>
                        <button
                            onClick={handleOpenModal}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-blue-500/20 transition-all active:scale-95 flex items-center gap-2"
                        >
                            <Plus size={18} /> New Test Case
                        </button>
                    </div>
                </div>

                <div className="glass-card p-4 flex gap-4">
                    <div className="flex-1 bg-slate-900/50 rounded-xl px-4 py-2 flex items-center gap-3 border border-slate-800 focus-within:border-blue-500/50 transition-all">
                        <Search size={16} className="text-slate-500" />
                        <input type="text" placeholder="Search test cases..." className="bg-transparent border-none outline-none text-sm text-white w-full" />
                    </div>
                    <button className="p-3 bg-slate-900 border border-slate-800 rounded-xl text-slate-400 hover:text-white transition-all"><Filter size={18} /></button>
                </div>

                <div className="grid grid-cols-1 gap-4">
                    {testCases.map(tc => (
                        <div key={tc.id} className="glass-card p-6 flex items-center gap-6 group hover:border-blue-500/30 transition-all">
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg ${tc.lastRunStatus === 'Pass' ? 'bg-emerald-500/20 text-emerald-400' :
                                tc.lastRunStatus === 'Fail' ? 'bg-rose-500/20 text-rose-400' : 'bg-slate-800 text-slate-500'
                                }`}>
                                {tc.lastRunStatus === 'Pass' ? <CheckCircle2 size={24} /> :
                                    tc.lastRunStatus === 'Fail' ? <XCircle size={24} /> : <Play size={24} />}
                            </div>

                            <div className="flex-1">
                                <div className="flex items-center gap-3 mb-1">
                                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{tc.id}</span>
                                    <h4 className="font-black text-white group-hover:text-blue-400 transition-colors uppercase tracking-tight text-sm">{tc.title}</h4>
                                </div>
                                <p className="text-xs text-slate-400 line-clamp-1">{tc.description}</p>
                            </div>

                            <div className="flex items-center gap-8">
                                <div className="text-right">
                                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Linked Requirement</p>
                                    <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">{tc.linkedRequirementId || 'None'}</p>
                                </div>

                                <div className="text-right">
                                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Last Run Status</p>
                                    <span className={`text-[9px] font-black px-2 py-0.5 rounded-lg uppercase tracking-widest ${getRunStatusColor(tc.lastRunStatus)}`}>
                                        {tc.lastRunStatus || 'Not Run'}
                                    </span>
                                </div>

                                <div className="flex gap-2">
                                    <button
                                        onClick={() => handleDelete(tc.id)}
                                        className="p-2.5 bg-slate-800 text-slate-500 rounded-xl hover:text-red-400 transition-all opacity-0 group-hover:opacity-100"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                    <button
                                        onClick={() => handleViewHistory(tc)}
                                        className="p-2.5 bg-slate-800 text-slate-500 rounded-xl hover:text-blue-400 transition-all opacity-0 group-hover:opacity-100"
                                        title="Ver Histórico de Execuções"
                                    >
                                        <Clock size={16} />
                                    </button>
                                    <button
                                        onClick={() => handleRunTest(tc)}
                                        className="p-2.5 bg-blue-600/10 text-blue-400 rounded-xl hover:bg-blue-600 hover:text-white transition-all shadow-lg active:scale-90"
                                    >
                                        <Play size={16} fill="currentColor" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                    {testCases.length === 0 && (
                        <div className="p-20 border-2 border-dashed border-slate-800 rounded-[3rem] text-center">
                            <Beaker className="w-12 h-12 text-slate-800 mx-auto mb-4" />
                            <p className="text-slate-600 font-black uppercase tracking-widest text-xs">Nenhum caso de teste registado</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xl">
                    <div className="bg-slate-900 rounded-[3rem] w-full max-w-3xl max-h-[90vh] shadow-2xl border border-slate-800 animate-in fade-in zoom-in duration-300 flex flex-col overflow-hidden">
                        <div className="px-10 pt-10 pb-6 flex justify-between items-center bg-slate-900">
                            <div className="flex items-center gap-4">
                                <div className="bg-blue-600 p-3 rounded-2xl shadow-xl shadow-blue-500/20">
                                    <Beaker className="w-6 h-6 text-white" />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-black text-white tracking-tight">Novo Caso de Teste</h2>
                                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">QA Test Center</span>
                                </div>
                            </div>
                            <button onClick={() => setIsModalOpen(false)} className="bg-slate-800 hover:bg-slate-700 p-3 rounded-2xl text-slate-400 transition-all active:scale-90">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSaveTestCase} className="flex-1 overflow-y-auto custom-scrollbar p-10 bg-slate-900 space-y-6">
                            <div>
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Título do Teste *</label>
                                <input
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    className="w-full px-6 py-4 bg-slate-800 border-2 border-transparent focus:border-blue-500/40 rounded-2xl outline-none font-bold text-white transition-all"
                                    placeholder="Ex: Validar login com credenciais corretas"
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-6">
                                <div>
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Projeto</label>
                                    <select
                                        value={projectId}
                                        onChange={(e) => setProjectId(e.target.value)}
                                        className="w-full bg-slate-800 border-2 border-transparent focus:border-blue-500/40 p-4 rounded-2xl text-xs font-black uppercase tracking-wider text-white outline-none transition-all"
                                    >
                                        <option value="">Sem projeto</option>
                                        {projects.map(p => (
                                            <option key={p.id} value={p.id}>{p.name}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Estado</label>
                                    <select
                                        value={status}
                                        onChange={(e) => setStatus(e.target.value as any)}
                                        className="w-full bg-slate-800 border-2 border-transparent focus:border-blue-500/40 p-4 rounded-2xl text-xs font-black uppercase tracking-wider text-white outline-none transition-all"
                                    >
                                        <option value="Draft">Draft</option>
                                        <option value="Ready">Ready</option>
                                        <option value="Obsolete">Obsolete</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Descrição</label>
                                <textarea
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    className="w-full px-6 py-4 bg-slate-800 border-2 border-transparent focus:border-blue-500/40 rounded-2xl outline-none text-sm font-bold text-slate-200 h-24 resize-none transition-all"
                                    placeholder="Descrição detalhada do caso de teste..."
                                />
                            </div>

                            <div>
                                <div className="flex justify-between items-center mb-3">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Passos do Teste</label>
                                    <button type="button" onClick={addStep} className="text-xs font-black text-blue-400 hover:text-blue-300 flex items-center gap-1">
                                        <Plus size={14} /> Adicionar Passo
                                    </button>
                                </div>
                                <div className="space-y-3">
                                    {steps.map((step, index) => (
                                        <div key={index} className="flex gap-2">
                                            <span className="text-slate-500 font-black text-sm mt-3">{index + 1}.</span>
                                            <input
                                                type="text"
                                                value={step}
                                                onChange={(e) => updateStep(index, e.target.value)}
                                                className="flex-1 px-4 py-3 bg-slate-800 border-2 border-transparent focus:border-blue-500/40 rounded-xl outline-none text-sm font-bold text-white transition-all"
                                                placeholder="Descrever o passo..."
                                            />
                                            {steps.length > 1 && (
                                                <button type="button" onClick={() => removeStep(index)} className="p-3 text-slate-500 hover:text-red-400 transition-all">
                                                    <X size={16} />
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Resultado Esperado</label>
                                <textarea
                                    value={expectedResult}
                                    onChange={(e) => setExpectedResult(e.target.value)}
                                    className="w-full px-6 py-4 bg-slate-800 border-2 border-transparent focus:border-blue-500/40 rounded-2xl outline-none text-sm font-bold text-slate-200 h-24 resize-none transition-all"
                                    placeholder="O que deve acontecer quando o teste passar..."
                                />
                            </div>

                            <div>
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Requisito Vinculado</label>
                                <select
                                    value={linkedRequirementId}
                                    onChange={(e) => setLinkedRequirementId(e.target.value)}
                                    className="w-full bg-slate-800 border-2 border-transparent focus:border-blue-500/40 p-4 rounded-2xl text-xs font-black uppercase tracking-wider text-white outline-none transition-all"
                                >
                                    <option value="">Nenhum requisito vinculado</option>
                                    {requirements.map(req => (
                                        <option key={req.id} value={req.id}>{req.id}: {req.title}</option>
                                    ))}
                                </select>
                            </div>
                        </form>

                        <div className="p-10 bg-slate-900 border-t border-slate-800 flex gap-4">
                            <button
                                type="submit"
                                onClick={handleSaveTestCase}
                                disabled={isSaving}
                                className="flex-1 py-5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-[1.5rem] font-black text-xs uppercase tracking-[0.2em] shadow-2xl shadow-blue-500/20 transition-all active:scale-[0.98]"
                            >
                                {isSaving ? 'A Guardar...' : 'Guardar Caso de Teste'}
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsModalOpen(false)}
                                className="px-10 py-5 bg-slate-800 border border-slate-700 hover:bg-slate-700 text-slate-300 rounded-[1.5rem] font-black text-xs uppercase tracking-[0.2em] transition-all"
                            >
                                Cancelar
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {/* Execution Modal */}
            <AnimatePresence>
                {isExecuting && executingTest && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md"
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            className="bg-slate-900 border border-slate-800 rounded-[3rem] w-full max-w-5xl h-[85vh] shadow-2xl flex flex-col overflow-hidden"
                        >
                            {/* Execution Header */}
                            <div className="p-8 bg-slate-900 border-b border-slate-800 flex justify-between items-center">
                                <div className="flex items-center gap-5">
                                    <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20">
                                        <Play className="text-white" fill="currentColor" size={24} />
                                    </div>
                                    <div>
                                        <h3 className="text-2xl font-black text-white tracking-tight leading-tight uppercase">{executingTest.title}</h3>
                                        <div className="flex items-center gap-4 mt-1">
                                            <span className="flex items-center gap-1.5 text-[10px] font-black text-slate-500 uppercase tracking-widest bg-slate-800/50 px-3 py-1 rounded-full border border-slate-700/50">
                                                <Beaker size={12} className="text-blue-400" /> Passo {currentStepIndex + 1} de {executingTest.steps.length}
                                            </span>
                                            <span className="flex items-center gap-1.5 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                                                <Clock size={12} /> {new Date().toLocaleTimeString()}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <button
                                    onClick={() => { if (confirm('Cancelar execução? O progresso será perdido.')) setIsExecuting(false); }}
                                    className="p-3 bg-slate-800 hover:bg-rose-500/20 hover:text-rose-400 rounded-2xl text-slate-500 transition-all active:scale-90"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="flex-1 flex overflow-hidden">
                                {/* Left Side: Steps Navigation */}
                                <div className="w-80 bg-slate-950/20 border-r border-slate-800 p-6 overflow-y-auto custom-scrollbar">
                                    <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-6 px-2">Fluxo do Teste</h4>
                                    <div className="space-y-2">
                                        {executingTest.steps.map((s, idx) => (
                                            <button
                                                key={idx}
                                                onClick={() => setCurrentStepIndex(idx)}
                                                className={`w-full p-4 rounded-2xl flex items-center gap-4 transition-all text-left border-2 ${currentStepIndex === idx
                                                    ? 'bg-blue-600/10 border-blue-500/40 text-blue-400 shadow-lg'
                                                    : 'bg-transparent border-transparent text-slate-500 hover:bg-slate-800/40'
                                                    }`}
                                            >
                                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-xs ${stepResults[idx] === 'Pass' ? 'bg-emerald-500 text-white' :
                                                    stepResults[idx] === 'Fail' ? 'bg-rose-500 text-white' :
                                                        'bg-slate-800'
                                                    }`}>
                                                    {stepResults[idx] === 'Pass' ? <ShieldCheck size={14} /> :
                                                        stepResults[idx] === 'Fail' ? <ShieldAlert size={14} /> :
                                                            idx + 1}
                                                </div>
                                                <div className="flex-1 flex flex-col">
                                                    <span className="text-[11px] font-bold line-clamp-1 uppercase tracking-wider">{s}</span>
                                                    {(stepEvidence[idx] || []).length > 0 && (
                                                        <span className="text-[8px] font-black text-blue-400 flex items-center gap-1 mt-0.5">
                                                            <Camera size={8} /> {stepEvidence[idx].length} EVIDÊNCIAS
                                                        </span>
                                                    )}
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Right Side: Step Result & Evidence */}
                                <div className="flex-1 p-10 overflow-y-auto custom-scrollbar bg-slate-900/30">
                                    <div className="max-w-3xl mx-auto space-y-10">
                                        {/* Current Step Display */}
                                        <div className="space-y-6">
                                            <div className="bg-slate-800/40 border border-slate-700/50 p-8 rounded-[2rem] shadow-xl">
                                                <label className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-4 block underline decoration-blue-500/30 underline-offset-8">Instrução do Passo</label>
                                                <p className="text-xl font-bold text-white leading-relaxed">{executingTest.steps[currentStepIndex]}</p>
                                            </div>

                                            <div className="flex gap-4">
                                                <button
                                                    onClick={() => setStepResults({ ...stepResults, [currentStepIndex]: 'Pass' })}
                                                    className={`flex-1 py-6 rounded-3xl font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 transition-all border-2 ${stepResults[currentStepIndex] === 'Pass'
                                                        ? 'bg-emerald-500 border-emerald-400 text-white shadow-xl shadow-emerald-500/20 scale-[1.02]'
                                                        : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-emerald-500/50 hover:text-emerald-400'
                                                        }`}
                                                >
                                                    <ShieldCheck size={20} /> Passo Sucesso
                                                </button>
                                                <button
                                                    onClick={() => setStepResults({ ...stepResults, [currentStepIndex]: 'Fail' })}
                                                    className={`flex-1 py-6 rounded-3xl font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 transition-all border-2 ${stepResults[currentStepIndex] === 'Fail'
                                                        ? 'bg-rose-500 border-rose-400 text-white shadow-xl shadow-rose-500/20 scale-[1.02]'
                                                        : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-rose-500/50 hover:text-rose-400'
                                                        }`}
                                                >
                                                    <ShieldAlert size={20} /> Passo Falhou
                                                </button>
                                            </div>
                                        </div>

                                        {/* Step Evidence & Notes */}
                                        <div className="grid grid-cols-2 gap-8">
                                            <div className="space-y-4">
                                                <div className="flex justify-between items-center">
                                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                                                        <MessageSquare size={12} /> Comentários do Passo
                                                    </label>
                                                </div>
                                                <textarea
                                                    value={stepComments[currentStepIndex] || ''}
                                                    onChange={(e) => setStepComments({ ...stepComments, [currentStepIndex]: e.target.value })}
                                                    placeholder="Observações específicas para este passo..."
                                                    className="w-full h-32 bg-slate-950/40 border border-slate-800 rounded-2xl p-5 text-sm text-slate-300 outline-none focus:border-blue-500/50 transition-all resize-none font-medium"
                                                />
                                            </div>
                                            <div className="space-y-4">
                                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                                                    <Camera size={12} /> Evidências (Step Level)
                                                </label>
                                                <div className="border-2 border-dashed border-slate-800 rounded-2xl p-6 flex flex-col items-center justify-center gap-3 bg-slate-950/20 group hover:border-blue-500/30 transition-all cursor-pointer relative overflow-hidden">
                                                    <input type="file" multiple onChange={handleFileUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
                                                    <div className="w-12 h-12 bg-slate-800 rounded-xl flex items-center justify-center text-slate-500 group-hover:bg-blue-600 group-hover:text-white transition-all">
                                                        <Plus size={20} />
                                                    </div>
                                                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Upload Screenshot</p>
                                                </div>
                                                {/* Evidence Preview List */}
                                                {(stepEvidence[currentStepIndex] || []).length > 0 && (
                                                    <div className="pt-2 flex flex-wrap gap-2">
                                                        {stepEvidence[currentStepIndex].map((ev, i) => (
                                                            <div key={ev.id} className="flex items-center gap-2 bg-slate-950/40 px-3 py-2 rounded-xl border border-slate-700/50 group">
                                                                <Camera size={12} className="text-blue-400" />
                                                                <span className="text-[9px] font-bold text-slate-400 max-w-[80px] truncate">{ev.label}</span>
                                                                <button
                                                                    onClick={() => setStepEvidence(prev => ({
                                                                        ...prev,
                                                                        [currentStepIndex]: prev[currentStepIndex].filter(x => x.id !== ev.id)
                                                                    }))}
                                                                    className="text-slate-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-all"
                                                                >
                                                                    <X size={10} />
                                                                </button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Global Notes for Run */}
                                        <div className="bg-blue-600/5 border border-blue-500/10 rounded-3xl p-8 space-y-4">
                                            <label className="text-[10px] font-black text-blue-400 uppercase tracking-widest flex items-center gap-2">
                                                <Beaker size={14} /> Resumo da Execução (Geral)
                                            </label>
                                            <textarea
                                                value={execNotes}
                                                onChange={(e) => setExecNotes(e.target.value)}
                                                placeholder="Resumo geral das condições do teste, ambiente, etc..."
                                                className="w-full h-24 bg-slate-900/50 border border-blue-500/20 rounded-2xl p-5 text-sm text-slate-200 outline-none focus:border-blue-500 transition-all resize-none shadow-inner"
                                            />


                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Execution Footer Navigation */}
                            <div className="p-8 bg-slate-950/40 border-t border-slate-800 flex justify-between items-center">
                                <button
                                    disabled={currentStepIndex === 0}
                                    onClick={() => setCurrentStepIndex(currentStepIndex - 1)}
                                    className="px-6 py-4 bg-slate-800 hover:bg-slate-700 disabled:opacity-30 rounded-2xl flex items-center gap-3 text-[10px] font-black uppercase text-slate-300 tracking-widest transition-all"
                                >
                                    <ChevronLeft size={16} /> Passo Anterior
                                </button>

                                <div className="flex gap-4">
                                    {Object.keys(stepResults).length > 0 && (
                                        <button
                                            onClick={handleFinishExecution}
                                            className="px-6 py-4 bg-slate-800 hover:bg-emerald-600/20 text-emerald-500 border border-emerald-500/20 rounded-2xl flex items-center gap-3 text-[10px] font-black uppercase tracking-widest transition-all"
                                        >
                                            Guardar Parcial <CheckCircle2 size={16} />
                                        </button>
                                    )}

                                    {currentStepIndex < executingTest.steps.length - 1 ? (
                                        <button
                                            onClick={() => setCurrentStepIndex(currentStepIndex + 1)}
                                            className="px-10 py-4 bg-blue-600 hover:bg-blue-700 rounded-2xl flex items-center gap-3 text-[10px] font-black uppercase text-white tracking-widest transition-all shadow-xl shadow-blue-500/20"
                                        >
                                            Próximo Passo <ChevronRight size={16} />
                                        </button>
                                    ) : (
                                        <button
                                            onClick={handleFinishExecution}
                                            className="px-12 py-4 bg-emerald-600 hover:bg-emerald-700 rounded-2xl flex items-center gap-3 text-[11px] font-black uppercase text-white tracking-[0.2em] transition-all shadow-xl shadow-emerald-500/30 active:scale-95"
                                        >
                                            Finalizar Execução <CheckCircle2 size={18} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}

                {isHistoryOpen && selectedTestCase && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md"
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            className="bg-slate-900 border border-slate-800 rounded-[3rem] w-full max-w-4xl h-[80vh] shadow-2xl flex flex-col overflow-hidden"
                        >
                            <div className="p-8 bg-slate-900 border-b border-slate-800 flex justify-between items-center">
                                <div className="flex items-center gap-5">
                                    <div className="w-14 h-14 bg-slate-800 rounded-2xl flex items-center justify-center border border-slate-700">
                                        <Clock className="text-blue-400" size={24} />
                                    </div>
                                    <div>
                                        <h3 className="text-2xl font-black text-white tracking-tight uppercase">Histórico: {selectedTestCase.title}</h3>
                                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-1">Total de {testRuns.length} execuções registadas</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setIsHistoryOpen(false)}
                                    className="p-3 bg-slate-800 hover:bg-slate-700 rounded-2xl text-slate-500 transition-all active:scale-90"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-10 space-y-6 custom-scrollbar">
                                {testRuns.map((run) => (
                                    <div key={run.id} className="bg-slate-800/40 border border-slate-700/50 rounded-[2rem] p-8 space-y-6">
                                        <div className="flex justify-between items-start">
                                            <div className="flex items-center gap-4">
                                                <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${run.status === 'Pass' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                                                    {run.status}
                                                </div>
                                                <span className="text-xs font-bold text-slate-400">{new Date(run.timestamp).toLocaleString()}</span>
                                            </div>
                                            <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest">{run.id}</span>
                                        </div>

                                        {run.notes && (
                                            <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-700/30">
                                                <p className="text-xs text-slate-300 font-medium italic">"{run.notes}"</p>
                                            </div>
                                        )}

                                        <div className="grid grid-cols-1 gap-3">
                                            {run.stepResults.map((step, idx) => (
                                                <div key={idx} className="flex items-start gap-4 bg-slate-900/30 p-4 rounded-xl border border-slate-800/50">
                                                    <div className={`w-6 h-6 rounded flex items-center justify-center shrink-0 text-[10px] font-black ${step.status === 'Pass' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                                                        {step.status === 'Pass' ? <ShieldCheck size={14} /> : <ShieldAlert size={14} />}
                                                    </div>
                                                    <div className="flex-1">
                                                        <p className="text-[11px] font-bold text-slate-200">Passo {step.stepIndex + 1}</p>
                                                        {step.comment && <p className="text-[10px] text-slate-500 mt-1">{step.comment}</p>}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {run.evidence && run.evidence.length > 0 && (
                                            <div className="flex flex-wrap gap-2 pt-2">
                                                {run.evidence.map((ev: any) => (
                                                    <div key={ev.id} className="flex items-center gap-2 bg-blue-500/5 px-3 py-1.5 rounded-lg border border-blue-500/10">
                                                        <Camera size={12} className="text-blue-400" />
                                                        <span className="text-[10px] font-bold text-slate-400">{ev.label}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ))}

                                {testRuns.length === 0 && (
                                    <div className="py-20 text-center opacity-30">
                                        <Clock size={40} className="mx-auto mb-4" />
                                        <p className="text-xs font-black uppercase tracking-widest">Nenhuma execução encontrada</p>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
};

export default TestCenterView;
