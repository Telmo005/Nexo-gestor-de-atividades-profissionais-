
import React from 'react';
import { Task } from '../types';
import { PRIORITY_COLORS } from '../constants';
import { Calendar, Trash2, Edit2, ArrowRightLeft, Users, Paperclip, ArrowRight } from 'lucide-react';

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onMove: (task: Task) => void;
}

const TaskCard: React.FC<TaskCardProps> = ({ task, onEdit, onDelete, onMove }) => {
  const handleDragStart = (e: React.DragEvent<HTMLDivElement>) => {
    e.dataTransfer.setData('taskId', task.id);
    e.dataTransfer.effectAllowed = 'move';
    const target = e.currentTarget;
    target.style.opacity = '0.4';
  };

  const handleDragEnd = (e: React.DragEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    target.style.opacity = '1';
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return null;
    return new Date(dateStr).toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit' });
  };

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition-all group relative flex flex-col h-full cursor-grab active:cursor-grabbing"
    >
      <div className="flex justify-between items-start mb-3">
        <span className={`text-[9px] font-black px-2 py-0.5 rounded-lg uppercase tracking-wider ${PRIORITY_COLORS[task.priority]}`}>
          {task.priority}
        </span>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={() => onMove(task)} className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-blue-600 transition-colors" title="Mudar estado">
            <ArrowRightLeft className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => onEdit(task)} className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-blue-600 transition-colors">
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => onDelete(task.id)} className="p-1.5 hover:bg-red-50 rounded-lg text-red-400 transition-colors">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <h3 className="font-bold text-slate-900 text-sm mb-1.5 line-clamp-2 leading-tight">{task.title}</h3>
      <p className="text-[11px] text-slate-600 line-clamp-2 mb-4 font-medium">{task.description}</p>

      <div className="flex flex-wrap gap-2 mb-4">
        {task.owner && (
          <div className="flex items-center gap-1.5 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg">
            <div className="w-4 h-4 rounded-full bg-blue-600 flex items-center justify-center text-white text-[8px] font-black">
              {task.owner[0].toUpperCase()}
            </div>
            <span className="text-[9px] text-blue-700 font-black uppercase tracking-tight">Owner</span>
          </div>
        )}
        {task.areaManager && (
          <div className="flex items-center gap-1.5 bg-purple-50 border border-purple-200 px-2.5 py-1 rounded-lg">
            <div className="w-4 h-4 rounded-full bg-purple-600 flex items-center justify-center text-white text-[8px] font-black">
              {task.areaManager[0].toUpperCase()}
            </div>
            <span className="text-[9px] text-purple-700 font-black uppercase tracking-tight">Área</span>
          </div>
        )}
        {task.stakeholders?.length > 0 && (
          <div className="flex items-center gap-1 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-lg text-[9px] text-slate-700 font-black uppercase tracking-tighter">
            <Users className="w-3 h-3" />
            <span>{task.stakeholders[0]}{task.stakeholders.length > 1 ? ` +${task.stakeholders.length - 1}` : ''}</span>
          </div>
        )}
        {task.attachments?.length > 0 && (
          <div className="flex items-center gap-1 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-lg text-[9px] text-blue-600 font-black uppercase tracking-tighter">
            <Paperclip className="w-3 h-3" />
            <span>{task.attachments.length}</span>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between mt-auto pt-3 border-t border-slate-100">
        <div className="flex items-center text-[10px] font-bold text-slate-400 gap-1.5">
          <Calendar className="w-3 h-3" />
          {task.startDate ? (
            <div className="flex items-center gap-1">
              <span>{formatDate(task.startDate)}</span>
              <ArrowRight className="w-2.5 h-2.5 opacity-30" />
              <span>{formatDate(task.endDate) || '...'}</span>
            </div>
          ) : (
            <span>{formatDate(task.endDate) || 'Sem data'}</span>
          )}
        </div>
      </div>
    </div>
  );
};

export default TaskCard;
