import React from 'react';
import { motion, Reorder } from 'framer-motion';
import { Plus, MoreVertical, AlertCircle, Layers } from 'lucide-react';
import { Task, TaskStatus, TaskPriority, User } from '../types';
import { PRIORITY_COLORS } from '../constants';

interface KanbanBoardProps {
    tasks: Task[];
    users: User[];
    onTaskMove: (taskId: string, newStatus: TaskStatus) => void;
    onTaskClick: (task: Task) => void;
    onAddTask: (status: TaskStatus) => void;
}

const KanbanBoard: React.FC<KanbanBoardProps> = ({ tasks, users, onTaskMove, onTaskClick, onAddTask }) => {
    const columns = [
        { id: TaskStatus.TODO, title: 'To Do', color: 'bg-slate-500', border: 'border-slate-500/50' },
        { id: TaskStatus.DOING, title: 'Doing', color: 'bg-blue-500', border: 'border-blue-500/50' },
        { id: TaskStatus.WAITING_FEEDBACK, title: 'Testing / Feedback', color: 'bg-amber-500', border: 'border-amber-500/50' },
        { id: TaskStatus.DONE, title: 'Done', color: 'bg-emerald-500', border: 'border-emerald-500/50' },
    ];


    const getPriorityStyle = (priority: TaskPriority) => {
        switch (priority) {
            case TaskPriority.CRITICAL: return 'bg-rose-500/10 text-rose-500 border-rose-500/20';
            case TaskPriority.HIGH: return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
            case TaskPriority.MEDIUM: return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
            default: return 'bg-slate-500/10 text-slate-500 border-slate-500/20';
        }
    };

    return (
        <div className="flex gap-6 h-full overflow-x-auto pb-6 px-4 custom-scrollbar">
            {columns.map(column => (
                <div
                    key={column.id}
                    className="min-w-[320px] max-w-[350px] flex-none flex flex-col h-full"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                        const taskId = e.dataTransfer.getData('taskId');
                        if (taskId) {
                            onTaskMove(taskId, column.id);
                        }
                    }}
                >
                    <div className="flex items-center justify-between mb-6 px-2">
                        <div className="flex items-center gap-3">
                            <div className={`w-2 h-6 rounded-full ${column.color}`} />
                            <h3 className="text-sm font-black text-white uppercase tracking-[0.2em]">{column.title}</h3>
                            <span className="bg-slate-800 text-slate-400 px-2.5 py-0.5 rounded-lg text-[10px] font-black">
                                {tasks.filter(t => {
                                    if (column.id === TaskStatus.TODO) return t.status === TaskStatus.TODO || t.status === TaskStatus.TO_RESOLVE;
                                    if (column.id === TaskStatus.DOING) return t.status === TaskStatus.DOING || t.status === TaskStatus.IN_PROGRESS;
                                    if (column.id === TaskStatus.DONE) return t.status === TaskStatus.DONE || t.status === TaskStatus.RESOLVED;
                                    return t.status === column.id;
                                }).length}
                            </span>

                        </div>
                        <button
                            onClick={() => onAddTask(column.id)}
                            className="p-2 hover:bg-slate-800 rounded-xl text-slate-500 hover:text-white transition-all active:scale-90"
                        >
                            <Plus size={18} />
                        </button>
                    </div>

                    <div className="flex-1 space-y-4 overflow-y-auto pr-2 custom-scrollbar">
                        {tasks.filter(t => {
                            if (column.id === TaskStatus.TODO) return t.status === TaskStatus.TODO || t.status === TaskStatus.TO_RESOLVE;
                            if (column.id === TaskStatus.DOING) return t.status === TaskStatus.DOING || t.status === TaskStatus.IN_PROGRESS;
                            if (column.id === TaskStatus.DONE) return t.status === TaskStatus.DONE || t.status === TaskStatus.RESOLVED;
                            return t.status === column.id;
                        }).map(task => (

                            <motion.div
                                key={task.id}
                                layoutId={task.id}
                                draggable
                                onDragStart={(e: React.DragEvent<HTMLDivElement>) => {
                                    e.dataTransfer.setData('taskId', task.id);
                                }}
                                onClick={() => onTaskClick(task)}
                                className="bg-slate-800/40 backdrop-blur-md border border-slate-700/50 p-6 rounded-[2rem] cursor-pointer hover:border-blue-500/50 hover:bg-slate-800/60 transition-all group relative overflow-hidden"
                                whileHover={{ y: -5 }}
                                whileTap={{ scale: 0.98 }}
                            >
                                <div className="flex justify-between items-start mb-4">
                                    <span className={`text-[8px] font-black px-2 py-0.5 rounded-lg uppercase tracking-widest border ${getPriorityStyle(task.priority)}`}>
                                        {task.priority}
                                    </span>
                                    <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest">{task.id.slice(0, 6)}</span>
                                </div>

                                <h4 className="text-sm font-black text-slate-200 mb-3 group-hover:text-blue-400 transition-colors leading-relaxed">
                                    {task.title}
                                </h4>

                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-[10px] font-black text-white overflow-hidden">
                                            {(() => {
                                                const owner = users.find(u => u.id === task.ownerId);
                                                if (owner?.avatarUrl) return <img src={owner.avatarUrl} alt={owner.name} className="w-full h-full object-cover" />;
                                                return owner ? owner.name[0].toUpperCase() : (task.owner ? task.owner[0].toUpperCase() : 'U');
                                            })()}
                                        </div>
                                        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">
                                            {task.type || 'TASK'}
                                        </span>
                                    </div>
                                    <div className="flex gap-1">
                                        {task.subtasks?.length > 0 && (
                                            <div className="flex items-center gap-1 text-[8px] font-black text-slate-600 bg-slate-900/50 px-2 py-1 rounded-lg">
                                                <Layers size={10} /> {task.subtasks.filter(s => s.completed).length}/{task.subtasks.length}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                        {tasks.filter(t => {
                            if (column.id === TaskStatus.TODO) return t.status === TaskStatus.TODO || t.status === TaskStatus.TO_RESOLVE;
                            if (column.id === TaskStatus.DOING) return t.status === TaskStatus.DOING || t.status === TaskStatus.IN_PROGRESS;
                            if (column.id === TaskStatus.DONE) return t.status === TaskStatus.DONE || t.status === TaskStatus.RESOLVED;
                            return t.status === column.id;
                        }).length === 0 && (

                                <div className="h-24 border-2 border-dashed border-slate-800 rounded-[2rem] flex items-center justify-center">
                                    <span className="text-[10px] font-black text-slate-700 uppercase tracking-widest">Vazio</span>
                                </div>
                            )}
                    </div>
                </div>
            ))}
        </div>
    );
};

export default KanbanBoard;
