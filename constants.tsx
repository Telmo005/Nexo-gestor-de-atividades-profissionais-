
import React from 'react';
import {
  ClipboardList,
  PlayCircle,
  Clock,
  CheckCircle2,
  AlertCircle,
  BarChart2,
  BrainCircuit,
  Plus
} from 'lucide-react';
import { TaskStatus } from './types';

export const STATUS_CONFIG = {
  [TaskStatus.TODO]: {
    label: 'To Do',
    color: 'bg-slate-900/50 border-slate-700/50 text-slate-300',
    icon: <ClipboardList className="w-5 h-5 text-slate-400" />,
    badge: 'bg-slate-800 text-slate-300'
  },
  [TaskStatus.DOING]: {
    label: 'Doing',
    color: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
    icon: <PlayCircle className="w-5 h-5 text-blue-400" />,
    badge: 'bg-blue-600 text-white'
  },
  [TaskStatus.DONE]: {
    label: 'Done',
    color: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
    icon: <CheckCircle2 className="w-5 h-5 text-emerald-400" />,
    badge: 'bg-emerald-600 text-white'
  },
  // Legacy support
  [TaskStatus.TO_RESOLVE]: {
    label: 'Para Resolver',
    color: 'bg-slate-100 border-slate-200 text-slate-700',
    icon: <ClipboardList className="w-5 h-5 text-slate-500" />,
    badge: 'bg-slate-200 text-slate-800'
  },
  [TaskStatus.IN_PROGRESS]: {
    label: 'Em Curso',
    color: 'bg-blue-50 border-blue-200 text-blue-700',
    icon: <PlayCircle className="w-5 h-5 text-blue-500" />,
    badge: 'bg-blue-100 text-blue-800'
  },
  [TaskStatus.WAITING_FEEDBACK]: {
    label: 'Aguardando Feedback',
    color: 'bg-amber-50 border-amber-200 text-amber-700',
    icon: <Clock className="w-5 h-5 text-amber-500" />,
    badge: 'bg-amber-100 text-amber-800'
  },
  [TaskStatus.RESOLVED]: {
    label: 'Resolvido',
    color: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    icon: <CheckCircle2 className="w-5 h-5 text-emerald-500" />,
    badge: 'bg-emerald-100 text-emerald-800'
  },
  [TaskStatus.REJECTED]: {
    label: 'Rejeitado',
    color: 'bg-rose-500/10 border-rose-500/30 text-rose-400',
    icon: <AlertCircle className="w-5 h-5 text-rose-400" />,
    badge: 'bg-rose-600 text-white'
  },
  [TaskStatus.BLOCKED]: {
    label: 'Bloqueado',
    color: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
    icon: <AlertCircle className="w-5 h-5 text-amber-400" />,
    badge: 'bg-amber-600 text-white'
  }
};


export const PRIORITY_COLORS = {
  LOW: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
  MEDIUM: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  HIGH: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
  CRITICAL: 'bg-rose-500/10 text-rose-400 border-rose-500/20'
};

