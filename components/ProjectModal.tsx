
import React, { useState, useEffect } from 'react';
import { X, Folder, Palette, Check, Layout } from 'lucide-react';
import { Project } from '../types';
import { generateUUID } from '../utils';

interface ProjectModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (project: Project) => void;
    editingProject: Project | null;
}

const COLORS = [
    'bg-blue-500', 'bg-purple-500', 'bg-emerald-500', 'bg-rose-500',
    'bg-amber-500', 'bg-indigo-500', 'bg-cyan-500', 'bg-slate-500'
];

const ProjectModal: React.FC<ProjectModalProps> = ({ isOpen, onClose, onSave, editingProject }) => {
    const [name, setName] = useState('');
    const [key, setKey] = useState('');
    const [description, setDescription] = useState('');
    const [color, setColor] = useState(COLORS[0]);

    useEffect(() => {
        if (editingProject) {
            setName(editingProject.name);
            setKey(editingProject.key);
            setDescription(editingProject.description || '');
            setColor(editingProject.color || COLORS[0]);
        } else {
            setName('');
            setKey('');
            setDescription('');
            setColor(COLORS[0]);
        }
    }, [editingProject, isOpen]);

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name || !key) return;

        const project: Project = {
            id: editingProject?.id || generateUUID(),
            name,
            key: key.toUpperCase(),
            description,
            color,
            createdAt: editingProject?.createdAt || Date.now()
        };
        onSave(project);
    };

    return (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-xl">
            <div className="bg-slate-900 rounded-[3rem] w-full max-w-lg shadow-2xl border border-slate-800 animate-in fade-in zoom-in duration-300 overflow-hidden flex flex-col">
                <div className="p-10 border-b border-slate-800 flex justify-between items-center bg-slate-900 shrink-0">
                    <div className="flex items-center gap-4">
                        <div className={`p-3 rounded-2xl shadow-xl ${color.replace('bg-', 'shadow-').replace('500', '500/20')} ${color}`}>
                            <Folder className="w-6 h-6 text-white" />
                        </div>
                        <div className="flex flex-col">
                            <h2 className="text-2xl font-black text-white tracking-tight">
                                {editingProject ? 'Editar Projecto' : 'Novo Projecto'}
                            </h2>
                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-1">Estrutura de Portfolio</span>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-3 bg-slate-800 hover:bg-slate-700 rounded-2xl text-slate-400 transition-all active:scale-90">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-10 space-y-6 bg-slate-900 overflow-y-auto max-h-[70vh] custom-scrollbar">
                    <div className="grid grid-cols-3 gap-6">
                        <div className="col-span-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Nome do Projecto</label>
                            <input
                                type="text" value={name} onChange={(e) => setName(e.target.value)}
                                className="w-full px-6 py-4 bg-slate-800 border-2 border-transparent focus:border-blue-500/40 text-white rounded-2xl outline-none font-black shadow-inner"
                                placeholder="ex: Modernização UI/UX" required
                            />
                        </div>
                        <div>
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Chave (Key)</label>
                            <input
                                type="text" value={key} onChange={(e) => setKey(e.target.value)}
                                className="w-full px-6 py-4 bg-slate-800 border-2 border-transparent focus:border-blue-500/40 text-white rounded-2xl outline-none font-black text-center uppercase shadow-inner"
                                placeholder="PROJ" maxLength={5} required
                            />
                        </div>
                    </div>

                    <div>
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Descrição</label>
                        <textarea
                            value={description} onChange={(e) => setDescription(e.target.value)}
                            className="w-full px-6 py-4 bg-slate-800 border-2 border-transparent focus:border-blue-500/40 text-slate-200 rounded-2xl outline-none h-24 resize-none text-sm font-bold shadow-sm transition-all"
                            placeholder="O que este projecto abrange?"
                        />
                    </div>

                    <div>
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-4 flex items-center gap-2">
                            <Palette className="w-4 h-4" /> Identidade Visual
                        </label>
                        <div className="flex flex-wrap gap-3">
                            {COLORS.map(c => (
                                <button
                                    key={c} type="button" onClick={() => setColor(c)}
                                    className={`${c} w-10 h-10 rounded-xl transition-all flex items-center justify-center active:scale-90 ${color === c ? 'ring-4 ring-white/20 scale-110 shadow-lg' : 'opacity-60 hover:opacity-100 hover:scale-105'}`}
                                >
                                    {color === c && <Check className="w-5 h-5 text-white" />}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex gap-4 pt-4 shrink-0">
                        <button type="submit" className="flex-1 py-5 bg-blue-600 hover:bg-blue-700 text-white rounded-[1.5rem] font-black text-xs uppercase tracking-[0.2em] shadow-2xl shadow-blue-500/20 transition-all active:scale-[0.98]">Guardar Projecto</button>
                        <button type="button" onClick={onClose} className="px-8 py-5 bg-slate-800 border border-slate-700 hover:bg-slate-700 text-slate-300 rounded-[1.5rem] font-black text-xs uppercase tracking-[0.2em] transition-all">Cancelar</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ProjectModal;
