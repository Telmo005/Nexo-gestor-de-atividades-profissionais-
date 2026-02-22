
import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Clock, Calendar, User, ArrowRight } from 'lucide-react';
import { Task, TaskStatus } from '../types';

interface OverdueSectionProps {
    tasks: Task[];
    onTaskClick: (task: Task) => void;
}

const OverdueSection: React.FC<OverdueSectionProps> = ({ tasks, onTaskClick }) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const overdueTasks = tasks.filter(t => {
        if (t.status === TaskStatus.RESOLVED || t.status === TaskStatus.DONE) return false;

        if (!t.endDate) return false;
        const endDate = new Date(t.endDate);
        return endDate < today;
    }).sort((a, b) => {
        // Sort by most overdue first
        return new Date(a.endDate!).getTime() - new Date(b.endDate!).getTime();
    });

    if (overdueTasks.length === 0) return null;

    const getDaysOverdue = (dateString: string) => {
        const date = new Date(dateString);
        const diffTime = Math.abs(today.getTime() - date.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays;
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="col-span-4 glass-card overflow-hidden border-l-4 border-l-red-500 bg-gradient-to-r from-red-500/5 to-transparent"
        >
            <div className="p-6">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 bg-red-500/10 rounded-xl">
                        <AlertTriangle className="text-red-500 w-6 h-6" />
                    </div>
                    <div>
                        <h3 className="text-xl font-black text-white tracking-tight">Actividades Atrasadas</h3>
                        <p className="text-red-400 text-sm font-medium uppercase tracking-widest mt-1">
                            {overdueTasks.length} {overdueTasks.length === 1 ? 'Item requer atenção' : 'Itens requerem atenção imediata'}
                        </p>
                    </div>
                </div>

                <div className="grid gap-4">
                    {overdueTasks.slice(0, 5).map((task, index) => {
                        const daysLate = getDaysOverdue(task.endDate!);

                        return (
                            <motion.div
                                key={task.id}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.1 }}
                                onClick={() => onTaskClick(task)}
                                className="group flex items-center justify-between p-4 rounded-xl bg-slate-800/40 hover:bg-slate-800/60 border border-slate-700/50 hover:border-red-500/30 transition-all cursor-pointer"
                            >
                                <div className="flex items-center gap-4 flex-1">
                                    <div className="hidden sm:flex flex-col items-center justify-center min-w-[60px] p-2 bg-red-500/10 rounded-lg border border-red-500/20">
                                        <span className="text-xs font-black text-red-400 uppercase">Atraso</span>
                                        <span className="text-lg font-black text-red-500">{daysLate}d</span>
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <h4 className="text-sm font-bold text-slate-200 truncate group-hover:text-red-400 transition-colors">
                                            {task.title}
                                        </h4>
                                        <div className="flex items-center gap-4 mt-1.5">
                                            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                                                <Calendar size={12} />
                                                <span>Prazo: {new Date(task.endDate!).toLocaleDateString('pt-PT')}</span>
                                            </div>
                                            {task.owner && (
                                                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                                                    <User size={12} />
                                                    <span>{task.owner}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-4 pl-4 border-l border-slate-700/50 ml-4">
                                    <span className={`px-2 py-1 text-[10px] font-black uppercase rounded-md tracking-wider ${task.priority === 'CRITICAL' ? 'bg-red-500 text-white' :
                                        task.priority === 'HIGH' ? 'bg-orange-500 text-white' :
                                            'bg-slate-600 text-slate-200'
                                        }`}>
                                        {task.priority}
                                    </span>
                                    <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-white transition-colors" />
                                </div>
                            </motion.div>
                        );
                    })}
                </div>
            </div>
        </motion.div>
    );
};

export default OverdueSection;
