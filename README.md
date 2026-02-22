# 🚀 Nexo - Sistema Profissional de Gestão de Projetos e ALM

> **Sistema completo de ALM (Application Lifecycle Management)** com gestão de projetos, tarefas, requisitos, testes e riscos.

📚 **[Ver Índice Completo da Documentação](INDEX.md)** | ⚡ **[Quick Start (15 min)](QUICKSTART.md)** | 📋 **[Resumo Executivo](SUMMARY.md)**

![Version](https://img.shields.io/badge/version-2.0.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Supabase](https://img.shields.io/badge/database-Supabase-green.svg)

## ✨ Funcionalidades Principais

### 📊 Gestão de Projetos
- Criação e gestão de múltiplos projetos
- Atribuição de membros da equipe
- Cores personalizadas e chaves únicas (ex: PROJ-001)
- Dashboard com métricas em tempo real

### ✅ Gestão de Tarefas (Jira-like)
- **Backlog** completo com filtros avançados
- **Kanban Board** com drag-and-drop
- **Timeline/Gantt** para visualização temporal
- Tipos: Task, Bug, Story, Epic
- Prioridades: Low, Medium, High, Critical
- Status: TODO, DOING, DONE, BLOCKED, REJECTED
- Estimativas em Horas, Dias ou Story Points
- Subtarefas e comentários
- Anexos e histórico completo

### 📋 Requirements Management (Spira-like)
- Gestão hierárquica de requisitos
- Rastreabilidade completa (Requirements → Tasks → Tests)
- Status: Draft, Requested, Approved, Implemented, Verified
- Priorização e aprovação de requisitos

### 🧪 Test Center (Spira/Jira Test)
- Criação de casos de teste
- Passos detalhados e resultados esperados
- Vinculação com requisitos
- Status de execução: Pass, Fail, Not Run, Blocked
- Histórico de execuções

### ⚠️ Risk Register (Spira-like)
- Registro e gestão de riscos
- Matriz de probabilidade × impacto (1-5)
- Score automático de risco
- Planos de mitigação
- Status: Open, Mitigated, Closed, Occurred

### 📈 Analytics & Reports
- Velocity tracking
- Burndown charts
- Burnup charts
- Distribuição de tarefas por status/prioridade
- Exportação para Excel

### 🔔 Sistema de Alertas
- Notificações em tempo real
- Alertas de prazos
- Tarefas atrasadas destacadas

### 💬 Colaboração
- Comentários em tarefas e subtarefas
- Menções a membros da equipe
- Histórico completo de alterações

### 🎨 Design Premium
- Dark mode com glassmorphism
- Animações suaves com Framer Motion
- Interface responsiva e moderna
- Gradientes vibrantes e micro-interações

## 🛠️ Tecnologias

### Frontend
- **React 19** com TypeScript
- **Vite** para build ultrarrápido
- **Framer Motion** para animações
- **Lucide React** para ícones
- **Recharts** para gráficos
- **XLSX** para exportação Excel

### Backend & Database
- **Supabase** (PostgreSQL)
  - Autenticação Google OAuth 2.0
  - Row Level Security (RLS)
  - Real-time subscriptions
  - Backup automático
  - Escalabilidade ilimitada

### AI Integration
- **Google Gemini AI** para insights e sugestões

## 📦 Instalação

### Pré-requisitos
- Node.js 18+ 
- npm ou yarn
- Conta no Supabase (gratuita)
- Conta Google Cloud (para OAuth)

### Passo 1: Clone o repositório
```bash
git clone https://github.com/seu-usuario/nexo.git
cd nexo
```

### Passo 2: Instale as dependências
```bash
npm install
```

### Passo 3: Configure o Supabase
Siga o guia completo em [MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md)

Resumo:
1. Crie um projeto no [Supabase](https://app.supabase.com)
2. Execute o schema SQL em `supabase/schema.sql`
3. Configure Google OAuth
4. Copie as credenciais para `.env.local`

### Passo 4: Configure variáveis de ambiente
Edite `.env.local`:
```env
# Supabase
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon

# Gemini AI (opcional)
VITE_GEMINI_API_KEY=sua-chave-gemini
```

### Passo 5: Execute a aplicação
```bash
npm run dev
```

Acesse: `http://localhost:5173`

## 🏗️ Estrutura do Projeto

```
nexo/
├── components/           # Componentes React
│   ├── Dashboard.tsx    # Dashboard principal
│   ├── KanbanBoard.tsx  # Board Kanban
│   ├── TimelineView.tsx # Visualização temporal
│   ├── RequirementsView.tsx
│   ├── TestCenterView.tsx
│   ├── RiskRegisterView.tsx
│   └── ...
├── supabase/
│   └── schema.sql       # Schema completo do banco
├── supabaseClient.ts    # Cliente Supabase
├── supabaseDB.ts        # Serviço de banco de dados
├── types.ts             # TypeScript types
├── db.ts                # IndexedDB (legacy)
├── App.tsx              # Componente principal
├── index.css            # Estilos globais
└── MIGRATION_GUIDE.md   # Guia de migração

```

## 📊 Modelo de Dados

### Principais Entidades

```mermaid
erDiagram
    USER ||--o{ PROJECT : owns
    USER ||--o{ TASK : "assigned to"
    PROJECT ||--o{ TASK : contains
    PROJECT ||--o{ REQUIREMENT : contains
    REQUIREMENT ||--o{ TEST_CASE : "tested by"
    REQUIREMENT ||--o{ TASK : "implemented by"
    TASK ||--o{ SUBTASK : has
    TASK ||--o{ COMMENT : has
    TASK ||--o{ RISK : "mitigates"
```

## 🔐 Segurança

- **Row Level Security (RLS)** ativado em todas as tabelas
- Usuários só acessam dados dos seus projetos
- Autenticação via Google OAuth 2.0
- Tokens JWT gerenciados pelo Supabase
- HTTPS obrigatório em produção

## 🚀 Deploy

### Vercel (Recomendado)
```bash
npm run build
vercel --prod
```

### Netlify
```bash
npm run build
netlify deploy --prod --dir=dist
```

### Configuração de Variáveis
Não esqueça de adicionar as variáveis de ambiente no painel do serviço de deploy.

## 📈 Roadmap

- [x] Migração para Supabase
- [x] Sistema completo de ALM
- [x] Dashboard com analytics
- [x] Exportação Excel
- [ ] Real-time collaboration
- [ ] Mobile app (React Native)
- [ ] Integrações (Slack, Teams)
- [ ] API pública
- [ ] Webhooks
- [ ] Automações avançadas

## 🤝 Contribuindo

Contribuições são bem-vindas! Por favor:

1. Fork o projeto
2. Crie uma branch (`git checkout -b feature/nova-funcionalidade`)
3. Commit suas mudanças (`git commit -m 'Adiciona nova funcionalidade'`)
4. Push para a branch (`git push origin feature/nova-funcionalidade`)
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

## 👨‍💻 Autor

**Seu Nome**
- GitHub: [@seu-usuario](https://github.com/seu-usuario)
- Email: seu-email@exemplo.com

## 🙏 Agradecimentos

- [Supabase](https://supabase.com) - Backend as a Service
- [Vercel](https://vercel.com) - Hosting
- [Lucide](https://lucide.dev) - Ícones
- Comunidade Open Source

---

**⭐ Se este projeto foi útil, considere dar uma estrela!**
