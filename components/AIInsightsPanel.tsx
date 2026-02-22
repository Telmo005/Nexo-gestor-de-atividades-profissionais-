
import React from 'react';
import { BrainCircuit, Sparkles, AlertTriangle, Lightbulb } from 'lucide-react';
import { AIInsight } from '../types';

interface AIInsightsPanelProps {
  insight: AIInsight | null;
  loading: boolean;
  onRefresh: () => void;
}

const AIInsightsPanel: React.FC<AIInsightsPanelProps> = ({ insight, loading, onRefresh }) => {
  if (loading) {
    return (
      <div className="bg-gradient-to-br from-indigo-50 to-blue-50 rounded-2xl p-6 border border-indigo-100 animate-pulse">
        <div className="flex items-center gap-3 mb-4">
          <BrainCircuit className="w-6 h-6 text-indigo-500" />
          <div className="h-6 w-48 bg-indigo-200 rounded"></div>
        </div>
        <div className="space-y-2">
          <div className="h-4 bg-indigo-100 rounded w-full"></div>
          <div className="h-4 bg-indigo-100 rounded w-3/4"></div>
        </div>
      </div>
    );
  }

  if (!insight) return null;

  return (
    <div className="bg-gradient-to-br from-indigo-50 to-blue-50 rounded-2xl p-6 border border-indigo-100 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-white rounded-lg shadow-sm">
            <BrainCircuit className="w-6 h-6 text-indigo-600" />
          </div>
          <h2 className="text-lg font-bold text-slate-800">Insights da IA</h2>
        </div>
        <button 
          onClick={onRefresh}
          className="text-xs font-medium text-indigo-600 hover:text-indigo-800 bg-white px-3 py-1.5 rounded-full shadow-sm border border-indigo-100 transition-colors"
        >
          Atualizar Análise
        </button>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-indigo-700 font-semibold text-sm">
            <Sparkles className="w-4 h-4" /> Resumo do Status
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">{insight.summary}</p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-amber-700 font-semibold text-sm">
            <AlertTriangle className="w-4 h-4" /> Para Destravar
          </div>
          <ul className="text-sm text-slate-600 list-disc list-inside space-y-1">
            {insight.suggestions.map((s, i) => <li key={i}>{s}</li>)}
          </ul>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-emerald-700 font-semibold text-sm">
            <Lightbulb className="w-4 h-4" /> Foco do Dia
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">{insight.priorityAdvice}</p>
        </div>
      </div>
    </div>
  );
};

export default AIInsightsPanel;
