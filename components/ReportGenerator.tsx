import React from 'react';
import { Download, FileText, PieChart, CheckCircle2, AlertTriangle, Users } from 'lucide-react';
import { Task, TaskStatus, TaskType, TestCase } from '../types';
import { STATUS_CONFIG } from '../constants';
import { db } from '../db';
import * as XLSX from 'xlsx';

interface ReportGeneratorProps {
    tasks: Task[];
    testCases?: TestCase[];
}

const TYPE_LABELS: Record<TaskType, string> = {
    [TaskType.BUG]: 'Incidente',
    [TaskType.TASK]: 'Change',
    [TaskType.STORY]: 'Improve',
    [TaskType.EPIC]: 'Projeto',
    [TaskType.REQUIREMENT]: 'Requisito',
    [TaskType.TEST_CASE]: 'Caso de Teste',
    [TaskType.RISK]: 'Risco'
};

const STATUS_LABELS: Record<TaskStatus, string> = {
    [TaskStatus.RESOLVED]: 'Fechado',
    [TaskStatus.IN_PROGRESS]: 'Em processo',
    [TaskStatus.TO_RESOLVE]: 'Pendente',
    [TaskStatus.WAITING_FEEDBACK]: 'Feedback',
    [TaskStatus.TODO]: 'A Fazer',
    [TaskStatus.DOING]: 'Em Curso',
    [TaskStatus.DONE]: 'Concluído',
    [TaskStatus.REJECTED]: 'Rejeitado',
    [TaskStatus.BLOCKED]: 'Bloqueado'
};

const ReportGenerator: React.FC<ReportGeneratorProps> = ({ tasks, testCases = [] }) => {
    const exportToExcel = async () => {
        const data = await Promise.all(tasks.map(async (t, index) => {
            const comments = await db.getCommentsByTask(t.id);
            const rawComments = comments.sort((a, b) => a.timestamp - b.timestamp);

            // Calculate time spent from history/comments
            let totalMinutes = 0;
            rawComments.forEach(c => {
                const match = c.text.match(/Duração: (\d+) minutos/);
                if (match) totalMinutes += parseInt(match[1]);
            });

            const commentsText = rawComments
                .map(c => `[${new Date(c.timestamp).toLocaleString()}] ${c.authorName}: ${c.text}`)
                .join(' | ');

            const evidenceNames = (t.attachments || []).map(a => a.label).join(', ');

            const estimateText = t.estimate
                ? `${t.estimate.value} ${t.estimate.unit} (${t.estimate.normalizedValueHours}h)`
                : 'N/A';

            const linkedTest = t.testCaseId ? testCases.find(tc => tc.id === t.testCaseId) : null;
            const testStatus = linkedTest ? (linkedTest.lastRunStatus || 'Not Run') : 'N/A';

            return {
                '#': index + 1,
                'Categoria': TYPE_LABELS[t.type] || t.type,
                'Título': t.title,
                'Estado': STATUS_LABELS[t.status] || (STATUS_CONFIG[t.status]?.label || t.status),
                'Estimativa': estimateText,
                'Esforço Real (min)': totalMinutes > 0 ? totalMinutes : 'N/A',
                'Casos de Teste': linkedTest ? linkedTest.title : 'Nenhum',
                'Status do Teste': testStatus,
                'Evidências (Arquivos)': evidenceNames || 'Nenhuma',
                'Comentários/Histórico': commentsText
            };
        }));

        const worksheet = XLSX.utils.json_to_sheet(data);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Relatório de Atividades');

        const wscols = [
            { wch: 5 },  // #
            { wch: 15 }, // Categoria
            { wch: 40 }, // Título
            { wch: 15 }, // Estado
            { wch: 20 }, // Estimativa
            { wch: 20 }, // Esforço Real
            { wch: 25 }, // Casos de Teste
            { wch: 15 }, // Status do Teste
            { wch: 30 }, // Evidências
            { wch: 60 }  // Comentários
        ];
        worksheet['!cols'] = wscols;

        XLSX.writeFile(workbook, `Relatorio_Completo_${new Date().toISOString().split('T')[0]}.xlsx`);
    };

    const exportUserReports = async () => {
        const users = await db.getAllUsers();
        const workbook = XLSX.utils.book_new();

        for (const user of users) {
            const userTasks = tasks.filter(t => t.assigneeId === user.id || t.ownerId === user.id);
            if (userTasks.length === 0) continue;

            const data = await Promise.all(userTasks.map(async (t, index) => {
                const comments = await db.getCommentsByTask(t.id);
                const rawComments = comments.sort((a, b) => a.timestamp - b.timestamp);

                let totalMinutes = 0;
                rawComments.forEach(c => {
                    const match = c.text.match(/Duração: (\d+) minutos/);
                    if (match) totalMinutes += parseInt(match[1]);
                });

                return {
                    '#': index + 1,
                    'Actividade': t.title,
                    'Estado': STATUS_LABELS[t.status] || t.status,
                    'Prioridade': t.priority,
                    'Fim Previsto': t.endDate || 'N/A',
                    'Estimativa (h)': t.estimate?.normalizedValueHours || 0,
                    'Esforço Real (min)': totalMinutes,
                    'Evidências': (t.attachments || []).map(a => a.label).join(', '),
                    'Comentários Recentes': rawComments.slice(-2).map(c => c.text).join(' | ')
                };
            }));

            // Totals row
            const totalEstHours = userTasks.reduce((acc, t) => acc + (t.estimate?.normalizedValueHours || 0), 0);
            data.push({
                '#': '',
                'Actividade': 'TOTAIS',
                'Estado': '',
                'Prioridade': '',
                'Fim Previsto': '',
                'Estimativa (h)': totalEstHours,
                'Esforço Real (min)': '',
                'Evidências': '',
                'Comentários Recentes': ''
            });

            const worksheet = XLSX.utils.json_to_sheet(data);
            const sheetName = user.name.substring(0, 31).replace(/[\[\]\*\?\/\\]/g, '');
            XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
        }

        XLSX.writeFile(workbook, `Relatorio_Por_Utilizador_${new Date().toISOString().split('T')[0]}.xlsx`);
    };

    const exportTicketsToExcel = async () => {
        const ticketTasks = tasks.filter(t => t.tags?.includes('osTicket'));

        const data = await Promise.all(ticketTasks.map(async (t, index) => {
            const comments = await db.getCommentsByTask(t.id);
            const rawComments = comments.sort((a, b) => a.timestamp - b.timestamp);

            let totalMinutes = 0;
            rawComments.forEach(c => {
                const match = c.text.match(/Duração: (\d+) minutos/);
                if (match) totalMinutes += parseInt(match[1]);
            });

            const timeline = rawComments
                .map(c => `[${new Date(c.timestamp).toLocaleString()}] ${c.authorName}: ${c.text}`)
                .join('\n');

            return {
                'ID Ticket': t.id.replace('OST-', ''),
                'Assunto': t.title.replace(/\[osTicket #.*?\] /, ''),
                'Estado Atual': STATUS_LABELS[t.status] || t.status,
                'Prioridade': t.priority,
                'Esforço (min)': totalMinutes,
                'Área/Especialidade': t.tags?.find(tag => tag !== 'osTicket') || 'N/A',
                'Estimativa': t.estimate ? `${t.estimate.value} ${t.estimate.unit}` : 'N/A',
                'Evidências': (t.attachments || []).map(a => a.label).join(', '),
                'Data Criação': new Date(t.createdAt).toLocaleString(),
                'Histórico Completo': timeline
            };
        }));

        const worksheet = XLSX.utils.json_to_sheet(data);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Resumo osTicket');

        const wscols = [{ wch: 15 }, { wch: 40 }, { wch: 15 }, { wch: 15 }, { wch: 20 }, { wch: 20 }, { wch: 25 }, { wch: 20 }, { wch: 80 }];
        worksheet['!cols'] = wscols;

        XLSX.writeFile(workbook, `Relatorio_osTicket_${new Date().toISOString().split('T')[0]}.xlsx`);
    };

    const getStats = () => {
        const total = tasks.length;
        const completed = tasks.filter(t => t.status === TaskStatus.RESOLVED || t.status === TaskStatus.DONE).length;
        const inProgress = tasks.filter(t => t.status === TaskStatus.IN_PROGRESS || t.status === TaskStatus.DOING).length;
        const delayed = tasks.filter(t => t.endDate && new Date(t.endDate) < new Date() && t.status !== TaskStatus.RESOLVED && t.status !== TaskStatus.DONE).length;

        const allSubtasks = tasks.flatMap(t => t.subtasks || []);
        const totalSubtasks = allSubtasks.length;
        const completedSubtasks = allSubtasks.filter(st => st.completed).length;

        const totalTests = testCases.length;
        const passedTests = testCases.filter(tc => tc.lastRunStatus === 'Pass').length;
        const coverageRate = tasks.length > 0 ? (tasks.filter(t => t.testCaseId).length / tasks.length) * 100 : 0;

        return { total, completed, inProgress, delayed, totalSubtasks, completedSubtasks, totalTests, passedTests, coverageRate };
    };

    const stats = getStats();

    return (
        <div className="bg-white border border-slate-100 rounded-[2.5rem] p-10 shadow-xl space-y-10 animate-in fade-in zoom-in duration-500">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight">Centro de Relatórios</h2>
                    <p className="text-sm text-slate-500 font-bold mt-1 uppercase tracking-widest opacity-60">Visão analítica e exportação de dados</p>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={exportUserReports}
                        className="bg-purple-600 text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-3 hover:bg-purple-700 transition-all shadow-lg shadow-purple-900/10 active:scale-95"
                    >
                        <Users size={18} /> Por Utilizador
                    </button>
                    <button
                        onClick={exportTicketsToExcel}
                        className="bg-orange-600 text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-3 hover:bg-orange-700 transition-all shadow-lg shadow-orange-900/10 active:scale-95"
                    >
                        <PieChart size={18} /> osTicket
                    </button>
                    <button
                        onClick={exportToExcel}
                        className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-3 hover:bg-black transition-all shadow-lg shadow-slate-900/10 active:scale-95"
                    >
                        <Download size={18} /> Exportar Geral
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-blue-50/50 p-8 rounded-[2rem] border border-blue-100/50 flex flex-col">
                    <div className="bg-blue-600 w-12 h-12 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-blue-500/20">
                        <PieChart className="text-white" size={24} />
                    </div>
                    <span className="text-3xl font-black text-slate-900">{stats.total}</span>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-2">Actividades Totais</span>
                </div>

                <div className="bg-emerald-50/50 p-8 rounded-[2rem] border border-emerald-100/50 flex flex-col">
                    <div className="bg-emerald-500 w-12 h-12 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-emerald-500/20">
                        <CheckCircle2 className="text-white" size={24} />
                    </div>
                    <span className="text-3xl font-black text-slate-900">{stats.completed}</span>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-2">Concluídos</span>
                </div>

                <div className="bg-indigo-50/50 p-8 rounded-[2rem] border border-indigo-100/50 flex flex-col">
                    <div className="bg-indigo-600 w-12 h-12 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-indigo-500/20">
                        <FileText className="text-white" size={24} />
                    </div>
                    <span className="text-3xl font-black text-slate-900">{stats.totalSubtasks}</span>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-2">Subtasks Totais</span>
                </div>

                <div className="bg-rose-50/50 p-8 rounded-[2rem] border border-rose-100/50 flex flex-col">
                    <div className="bg-rose-500 w-12 h-12 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-rose-500/20">
                        <AlertTriangle className="text-white" size={24} />
                    </div>
                    <span className="text-3xl font-black text-slate-900">{stats.delayed}</span>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-2">Em atraso</span>
                </div>
            </div>

            {stats.totalSubtasks > 0 && (
                <div className="bg-slate-50/30 p-8 rounded-[2rem] border border-slate-100 mb-6">
                    <div className="flex justify-between items-center mb-4">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Progresso de Subtasks</span>
                        <span className="text-xs font-black text-slate-900">{((stats.completedSubtasks / stats.totalSubtasks) * 100).toFixed(0)}%</span>
                    </div>
                    <div className="h-4 bg-slate-200 rounded-full overflow-hidden">
                        <div
                            className="bg-indigo-600 h-full transition-all duration-1000"
                            style={{ width: `${(stats.completedSubtasks / stats.totalSubtasks) * 100}%` }}
                        />
                    </div>
                    <p className="text-[10px] text-slate-400 font-bold mt-3 uppercase tracking-wider">
                        {stats.completedSubtasks} de {stats.totalSubtasks} subtasks concluídas
                    </p>
                </div>
            )}

            {stats.totalTests > 0 && (
                <div className="bg-blue-50/30 p-8 rounded-[2rem] border border-blue-100/50">
                    <div className="flex justify-between items-center mb-4">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest text-blue-600">Qualidade & Cobertura de Testes</span>
                        <span className="text-xs font-black text-slate-900">{stats.coverageRate.toFixed(0)}% Cobertura</span>
                    </div>
                    <div className="h-4 bg-slate-200 rounded-full overflow-hidden">
                        <div
                            className="bg-blue-600 h-full transition-all duration-1000"
                            style={{ width: `${stats.coverageRate}%` }}
                        />
                    </div>
                    <div className="flex justify-between mt-3">
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                            {stats.totalTests} casos de teste definidos
                        </p>
                        <p className="text-[10px] text-emerald-600 font-black uppercase tracking-wider">
                            {stats.passedTests} aprovados (Pass)
                        </p>
                    </div>
                </div>
            )}

            <div className="pt-10 border-t border-slate-50">
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-[0.2em] mb-8">Sumário por Estado</h3>
                <div className="space-y-6">
                    {Object.values(TaskStatus).map(status => {
                        const count = tasks.filter(t => t.status === status).length;
                        const percentage = stats.total > 0 ? (count / stats.total) * 100 : 0;
                        return (
                            <div key={status} className="space-y-3">
                                <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest">
                                    <span className="text-slate-500">{STATUS_CONFIG[status]?.label || status}</span>
                                    <span className="text-slate-900">{count} ({percentage.toFixed(0)}%)</span>
                                </div>
                                <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                                    <div
                                        className={`${STATUS_CONFIG[status]?.color?.replace('text-', 'bg-') || 'bg-slate-400'} h-full transition-all duration-1000`}
                                        style={{ width: `${percentage}%` }}
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default ReportGenerator;
