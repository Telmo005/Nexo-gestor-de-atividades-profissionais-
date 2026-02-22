import React, { useState, useEffect } from 'react';
import { Send, Trash2 } from 'lucide-react';
import { Comment, User } from '../types';
import { supabaseDB as db } from '../supabaseDB';
import { generateUUID } from '../utils';

interface CommentsSectionProps {
    taskId: string;
    subTaskId?: string;
    currentUser: User | null;
    onNotify?: (alert: { type: 'info' | 'success' | 'warning' | 'error', title: string, message: string, userId: string }) => void;
}

const CommentForm: React.FC<{ onAdd: (text: string) => void }> = ({ onAdd }) => {
    const [text, setText] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        if (!text.trim() || isSubmitting) return;

        setIsSubmitting(true);
        try {
            await onAdd(text);
            setText('');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="relative group">
            <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSubmit(e as any);
                    }
                }}
                placeholder="Escreva um comentário..."
                className="w-full bg-slate-800 border-2 border-transparent focus:border-blue-500/40 rounded-[1.5rem] px-6 py-4 pr-16 text-sm font-bold text-white outline-none shadow-sm transition-all resize-none h-14 min-h-[56px]"
            />
            <button
                type="button"
                onClick={handleSubmit}
                disabled={isSubmitting || !text.trim()}
                className="absolute right-2 top-2 p-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-30 text-white rounded-xl transition-all active:scale-90 shadow-lg shadow-blue-500/20"
            >
                <Send size={16} />
            </button>
        </div>
    );
};

const CommentsSection: React.FC<CommentsSectionProps> = ({ taskId, subTaskId, currentUser, onNotify }) => {
    const [comments, setComments] = useState<Comment[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const loadComments = async () => {
            setLoading(true);
            try {
                const data = await db.getCommentsByTask(taskId, subTaskId);
                setComments(data.sort((a, b) => b.timestamp - a.timestamp));
            } catch (error) {
                console.error('Falha ao carregar comentários:', error);
            } finally {
                setLoading(false);
            }
        };
        loadComments();
    }, [taskId, subTaskId]);

    const handleAddComment = async (text: string) => {
        if (!currentUser) {
            alert('Tem de estar autenticado para comentar.');
            return;
        }

        try {
            const comment: Comment = {
                id: generateUUID(),
                taskId,
                subTaskId: subTaskId || undefined,
                authorId: currentUser.id,
                authorName: currentUser.name,
                text: text,
                timestamp: Date.now()
            };

            await db.saveComment(comment);
            setComments(prev => [comment, ...prev]);

            if (onNotify) {
                onNotify({
                    type: 'info',
                    title: 'Novo Comentário',
                    message: `${currentUser.name} comentou: "${text.substring(0, 50)}${text.length > 50 ? '...' : ''}"`,
                    userId: '' // This will be handled in App.tsx to find owner/assignee
                });
            }
        } catch (error) {
            console.error('Erro ao guardar comentário:', error);
            alert('Não foi possível guardar o comentário. Por favor, tente novamente.');
        }
    };

    const handleDeleteComment = async (id: string) => {
        if (!confirm('Eliminar comentário?')) return;
        try {
            await db.deleteComment(id);
            setComments(prev => prev.filter(c => c.id !== id));
        } catch (error) {
            console.error('Erro ao apagar:', error);
        }
    };

    return (
        <div className="space-y-6">
            <CommentForm onAdd={handleAddComment} />

            <div className="space-y-6 max-h-[400px] overflow-y-auto custom-scrollbar">
                {comments.map(comment => (
                    <div key={comment.id} className="bg-slate-800/60 p-6 rounded-2xl border border-slate-700/50 hover:border-slate-600/50 transition-all group">
                        <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-black text-xs uppercase">
                                    {(comment.authorName || '?')[0]}
                                </div>
                                <div>
                                    <p className="text-sm font-black text-slate-200">{comment.authorName || 'Utilizador Desconhecido'}</p>
                                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                                        {new Date(comment.timestamp).toLocaleString('pt-PT', {
                                            day: '2-digit',
                                            month: 'short',
                                            year: 'numeric',
                                            hour: '2-digit',
                                            minute: '2-digit'
                                        })}
                                    </p>
                                </div>
                            </div>
                            {(comment.authorId === currentUser?.id) && (
                                <button
                                    onClick={() => handleDeleteComment(comment.id)}
                                    className="opacity-0 group-hover:opacity-100 p-2 hover:bg-red-950/30 rounded-lg text-slate-500 hover:text-red-400 transition-all"
                                >
                                    <Trash2 size={14} />
                                </button>
                            )}
                        </div>
                        <p className="text-sm text-slate-300 font-medium leading-relaxed whitespace-pre-wrap">{comment.text}</p>
                    </div>
                ))}

                {loading && (
                    <div className="text-center py-4">
                        <p className="text-xs font-black uppercase text-slate-500 animate-pulse">A carregar...</p>
                    </div>
                )}

                {!loading && comments.length === 0 && (
                    <div className="text-center py-10 opacity-30">
                        <p className="text-xs font-black uppercase tracking-widest text-slate-500">Sem comentários ainda</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CommentsSection;
