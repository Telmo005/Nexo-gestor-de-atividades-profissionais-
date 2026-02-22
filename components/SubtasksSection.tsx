import React, { useState } from 'react';
import { Plus, CheckCircle2, Circle, MessageSquare, Trash2, Beaker } from 'lucide-react';
import { SubTask, Task, User, TestCase } from '../types';
import CommentsSection from './CommentsSection';
import { generateUUID } from '../utils';

interface SubtasksSectionProps {
    task: Task;
    onUpdateTask: (updatedTask: Task) => void;
    currentUser: User | null;
    testCases?: TestCase[];
    onNotify?: (alert: { type: 'info' | 'success' | 'warning' | 'error', title: string, message: string, userId: string }) => void;
}

const SubtasksSection: React.FC<SubtasksSectionProps> = ({ task, onUpdateTask, currentUser, testCases = [], onNotify }) => {
    const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
    const [activeSubTaskId, setActiveSubTaskId] = useState<string | null>(null);

    const handleAddSubtask = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newSubtaskTitle.trim()) return;

        const newSubtask: SubTask = {
            id: generateUUID(),
            title: newSubtaskTitle,
            completed: false
        };

        const updatedTask = {
            ...task,
            subtasks: [...(task.subtasks || []), newSubtask]
        };
        onUpdateTask(updatedTask);
        setNewSubtaskTitle('');

        if (onNotify && currentUser) {
            onNotify({
                type: 'info',
                title: 'Nova Subtask',
                message: `${currentUser.name} adicionou a subtask "${newSubtask.title}" em "${task.title}"`,
                userId: ''
            });
        }
    };

    const toggleSubtask = (subTaskId: string) => {
        const updatedSubtasks = task.subtasks.map(st =>
            st.id === subTaskId ? { ...st, completed: !st.completed } : st
        );
        const subtask = task.subtasks.find(s => s.id === subTaskId);
        onUpdateTask({ ...task, subtasks: updatedSubtasks });

        if (onNotify && currentUser && subtask) {
            onNotify({
                type: 'success',
                title: subtask.completed ? 'Subtask Reaberta' : 'Subtask Concluída',
                message: `${currentUser.name} marcou "${subtask.title}" como ${subtask.completed ? 'pendente' : 'concluída'}`,
                userId: ''
            });
        }
    };

    const updateSubtaskTestCase = (subTaskId: string, testCaseId: string) => {
        const updatedSubtasks = task.subtasks.map(st =>
            st.id === subTaskId ? { ...st, testCaseId: testCaseId || undefined } : st
        );
        onUpdateTask({ ...task, subtasks: updatedSubtasks });
    };

    const deleteSubtask = (subTaskId: string) => {
        const updatedSubtasks = task.subtasks.filter(st => st.id !== subTaskId);
        onUpdateTask({ ...task, subtasks: updatedSubtasks });
        if (activeSubTaskId === subTaskId) setActiveSubTaskId(null);
    };

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex gap-4">
                <input
                    type="text"
                    value={newSubtaskTitle}
                    onChange={(e) => setNewSubtaskTitle(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddSubtask(e as any)}
                    placeholder="Adicionar subtask..."
                    className="flex-1 bg-slate-800 border-2 border-transparent focus:border-blue-500/40 rounded-2xl px-6 py-4 text-sm font-bold text-white outline-none shadow-sm transition-all"
                />
                <button
                    type="button"
                    onClick={handleAddSubtask}
                    className="bg-slate-700 text-white p-4 rounded-2xl hover:bg-slate-600 transition-all shadow-lg active:scale-95"
                >
                    <Plus size={18} />
                </button>
            </div>

            <div className="space-y-4">
                {task.subtasks?.map(st => (
                    <div key={st.id} className="space-y-4">
                        <div className={`bg-slate-800/40 p-4 rounded-2xl border ${activeSubTaskId === st.id ? 'border-blue-500/50 bg-slate-800/60' : 'border-slate-700/50'} flex flex-col sm:flex-row sm:items-center justify-between gap-4 group transition-all`}>
                            <div className="flex items-center gap-4 flex-1">
                                <button onClick={() => toggleSubtask(st.id)} className="text-slate-500 hover:text-blue-400 transition-colors">
                                    {st.completed ? <CheckCircle2 className="text-emerald-500" size={20} /> : <Circle size={20} />}
                                </button>
                                <div className="flex flex-col">
                                    <span className={`text-sm font-bold ${st.completed ? 'text-slate-500 line-through' : 'text-slate-200'}`}>{st.title}</span>
                                    {st.testCaseId && (
                                        <span className="text-[9px] font-black text-blue-400 flex items-center gap-1 mt-0.5 uppercase tracking-widest">
                                            <Beaker size={10} /> Teste Vinculado: {testCases.find(tc => tc.id === st.testCaseId)?.title || st.testCaseId}
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center gap-4">
                                <div className="hidden group-hover:block animate-in fade-in zoom-in duration-200">
                                    <select
                                        value={st.testCaseId || ''}
                                        onChange={(e) => updateSubtaskTestCase(st.id, e.target.value)}
                                        className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400 focus:text-blue-400 outline-none transition-all"
                                    >
                                        <option value="">Vincular Teste</option>
                                        {testCases.map(tc => (
                                            <option key={tc.id} value={tc.id}>{tc.title}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => setActiveSubTaskId(activeSubTaskId === st.id ? null : st.id)}
                                        className={`p-2 rounded-xl transition-all flex items-center gap-2 text-[10px] font-black uppercase tracking-widest ${activeSubTaskId === st.id ? 'bg-blue-600 text-white' : 'hover:bg-slate-700 text-slate-400'}`}
                                    >
                                        <MessageSquare size={14} />
                                        <span className="hidden sm:inline">Comentários</span>
                                    </button>
                                    <button onClick={() => deleteSubtask(st.id)} className="opacity-0 group-hover:opacity-100 p-2 hover:bg-red-950/30 rounded-xl text-slate-500 hover:text-red-400 transition-all">
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            </div>
                        </div>

                        {activeSubTaskId === st.id && (
                            <div className="ml-10 p-6 bg-slate-900/50 rounded-[2rem] border border-blue-500/20 animate-in slide-in-from-top-4 duration-300">
                                <div className="flex items-center gap-3 mb-6 opacity-60">
                                    <MessageSquare size={14} />
                                    <span className="text-[10px] font-black uppercase tracking-[0.2em]">Comentários da Subtask</span>
                                </div>
                                <CommentsSection taskId={task.id} subTaskId={st.id} currentUser={currentUser} onNotify={onNotify} />
                            </div>
                        )}
                    </div>
                ))}
                {(!task.subtasks || task.subtasks.length === 0) && (
                    <div className="text-center py-10 opacity-30 border-2 border-dashed border-slate-700 rounded-[2rem]">
                        <p className="text-xs font-black uppercase tracking-widest text-slate-500">Sem subtasks ainda</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default SubtasksSection;
