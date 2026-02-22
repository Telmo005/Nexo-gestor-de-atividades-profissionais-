
import { GoogleGenAI, Type } from "@google/genai";
import { Task, AIInsight } from "../types";

// Vite requer prefixo VITE_ para expor variáveis ao cliente
const API_KEY = (import.meta as any).env.VITE_GEMINI_API_KEY || (import.meta as any).env.GEMINI_API_KEY || '';
const MODEL_NAME = "gemini-2.0-flash";

export const getAIInsights = async (tasks: Task[]): Promise<AIInsight | null> => {
  if (tasks.length === 0) return null;

  const ai = new GoogleGenAI({ apiKey: API_KEY });
  const tasksSummary = tasks.map(t => {
    const stakeholders = t.stakeholders?.length > 0 ? ` (Responsáveis: ${t.stakeholders.join(', ')})` : '';
    const materials = t.attachments?.length > 0 ? ` [Contém ${t.attachments.length} materiais de evidência]` : '';
    return `- [${t.status}] ${t.title}: ${t.description} (Prioridade: ${t.priority})${stakeholders}${materials}`;
  }).join('\n');

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Analise as tarefas de um colaborador. Identifique bloqueios, sugira quem deve ser contactado (baseado nos responsáveis de negócio listados) e como usar os materiais de evidência para acelerar as resoluções.\n\nTarefas:\n${tasksSummary}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: "Resumo executivo do estado das atividades." },
            suggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Ações específicas envolvendo os responsáveis e evidências."
            },
            priorityAdvice: { type: Type.STRING, description: "Qual deve ser a prioridade máxima hoje e porquê." }
          },
          required: ["summary", "suggestions", "priorityAdvice"]
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    return null;
  } catch (error) {
    console.error("Erro ao obter insights da IA:", error);
    return null;
  }
};

export const optimizeTaskDescription = async (title: string, description: string, stakeholders: string[]): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: API_KEY });
  const context = stakeholders.length > 0 ? `Esta tarefa envolve os seguintes responsáveis de negócio: ${stakeholders.join(', ')}.` : '';

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Reescreva a seguinte tarefa de serviço para ser profissional e clara. Contexto: ${context}. Título: ${title}, Descrição Original: ${description}. Retorne apenas a nova descrição otimizada.`
    });
    return response.text || description;
  } catch (error) {
    return description;
  }
};

export const explainCommand = async (command: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Explique de forma técnica e concisa o que este comando faz: "${command}". Retorne uma descrição curta e útil.`
    });
    return response.text || "Não foi possível obter uma explicação.";
  } catch (error) {
    return "Erro ao processar com IA.";
  }
};

export const decomposeRequirement = async (title: string, description: string): Promise<{ title: string, description: string }[]> => {
  const ai = new GoogleGenAI({ apiKey: API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Decomponha o seguinte requisito de software em sub-tarefas técnicas menores e acionáveis. Requisito: ${title}. Descrição: ${description}. Retorne um array JSON com objetos contendo 'title' e 'description'.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING }
            },
            required: ["title", "description"]
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    return [];
  } catch (error) {
    console.error("Erro ao decompor requisito:", error);
    return [];
  }
};

export const suggestRiskMitigation = async (riskTitle: string, riskDescription: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Sugira um plano de mitigação profissional e detalhado para o seguinte risco de projeto: "${riskTitle}". Descrição do risco: "${riskDescription}". Retorne apenas o plano de mitigação formatado.`
    });
    return response.text || "Não foi possível gerar um plano de mitigação.";
  } catch (error) {
    return "Erro ao processar sugestão de mitigação.";
  }
};
export const analyzeTicketAndAssign = async (ticket: { subject: string, message: string }, users: { id: string, name: string, role: string }[]): Promise<{ assigneeId: string, priority: string, optimizedDescription: string, categorySuggestion: string } | null> => {
  const ai = new GoogleGenAI({ apiKey: API_KEY });
  const usersContext = users.map(u => `- ${u.name} (ID: ${u.id}, Função: ${u.role})`).join('\n');

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Você é um coordenador de suporte técnico avançado. Recebemos um novo ticket do osTicket e precisamos transformá-lo em uma atividade interna e atribuí-la ao colaborador mais apto.

DADOS DO TICKET:
Assunto: ${ticket.subject}
Mensagem: ${ticket.message}

COLABORADORES DISPONÍVEIS:
${usersContext}

DIRETRIZES DE ATRIBUIÇÃO:
- T24 Core Specialist: Problemas no sistema bancário, rotinas T24, Temenos.
- IT TSM: Gestão de serviços, ITIL, suporte de nível 1/2.
- Security Engineer: Acessos, firewall, vulnerabilidades, cibersegurança.
- Infrastructure & DevOps: Servidores, redes, cloud, deploy, automação.
- Database Administrator: SQL, Oracle, slow queries, backups de DB.
- Project Manager: Gestão de prazos, requisitos de negócio, coordenação.

TAREFA:
1. Analise a complexidade e urgência para definir a Prioridade (LOW, MEDIUM, HIGH, CRITICAL).
2. Otimize a descrição para que seja clara para o técnico responsável.
3. Escolha o colaborador (ID) cujas habilidades/função melhor se ajustam ao problema descrito seguindo as diretrizes acima.
4. Sugira uma categoria/área para esta tarefa (ex: "Desenvolvimento", "Infraestrutura", "Suporte").

RETORNE APENAS JSON.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            assigneeId: { type: Type.STRING, description: "O ID do colaborador escolhido." },
            priority: { type: Type.STRING, enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"] },
            optimizedDescription: { type: Type.STRING },
            categorySuggestion: { type: Type.STRING }
          },
          required: ["assigneeId", "priority", "optimizedDescription", "categorySuggestion"]
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    return null;
  } catch (error) {
    console.error("Erro na análise IA do ticket:", error);
    return null;
  }
};

