# 🏗️ Arquitetura do Sistema - Nexo

## Diagrama de Arquitetura

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND (React)                         │
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │  Dashboard   │  │   Kanban     │  │   Timeline   │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │Requirements  │  │ Test Center  │  │Risk Register │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│                                                                  │
│  ┌────────────────────────────────────────────────────┐         │
│  │              App.tsx (Main Component)              │         │
│  └────────────────────────────────────────────────────┘         │
│                           │                                      │
│                           ▼                                      │
│  ┌────────────────────────────────────────────────────┐         │
│  │           supabaseDB.ts (Data Service)             │         │
│  └────────────────────────────────────────────────────┘         │
│                           │                                      │
└───────────────────────────┼──────────────────────────────────────┘
                            │
                            ▼
┌───────────────────────────────────────────────────────────────────┐
│                    supabaseClient.ts                              │
│                  (Supabase JS Client)                             │
└───────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌───────────────────────────────────────────────────────────────────┐
│                         SUPABASE                                  │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                    PostgreSQL Database                   │    │
│  │                                                          │    │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐  │    │
│  │  │  users   │ │ projects │ │  tasks   │ │ comments │  │    │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘  │    │
│  │                                                          │    │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐  │    │
│  │  │  risks   │ │test_cases│ │  alerts  │ │subtasks  │  │    │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘  │    │
│  │                                                          │    │
│  │  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐   │    │
│  │  │requirements  │ │ attachments  │ │   history    │   │    │
│  │  └──────────────┘ └──────────────┘ └──────────────┘   │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              Row Level Security (RLS)                    │    │
│  │  - Users can only see their projects                     │    │
│  │  - Tasks filtered by project membership                  │    │
│  │  - Alerts are user-specific                              │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                  Authentication                          │    │
│  │  - Google OAuth 2.0                                      │    │
│  │  - JWT Tokens                                            │    │
│  │  - Session Management                                    │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                  Real-time (Optional)                    │    │
│  │  - WebSocket connections                                 │    │
│  │  - Live updates                                          │    │
│  │  - Collaborative editing                                 │    │
│  └─────────────────────────────────────────────────────────┘    │
└───────────────────────────────────────────────────────────────────┘
```

## Fluxo de Dados

### 1. Autenticação
```
User → Google OAuth → Supabase Auth → JWT Token → Frontend
```

### 2. Leitura de Dados
```
Component → supabaseDB.getAllTasks() → Supabase Client → 
PostgreSQL (RLS Filter) → Data → Transform → Component State
```

### 3. Escrita de Dados
```
Component → supabaseDB.saveTask() → Transform → Supabase Client → 
PostgreSQL (RLS Check) → Triggers → Success/Error → Component
```

### 4. Real-time Updates (Futuro)
```
PostgreSQL Change → Supabase Realtime → WebSocket → 
Component Subscription → State Update → UI Refresh
```

## Camadas da Aplicação

### 1. **Presentation Layer** (Components)
- Responsável pela UI/UX
- Gerencia estado local
- Dispara ações do usuário
- Exibe dados

**Arquivos**: `components/*.tsx`

### 2. **Business Logic Layer** (Services)
- Transformação de dados
- Validações
- Regras de negócio
- Cache (futuro)

**Arquivos**: `supabaseDB.ts`, `utils.ts`

### 3. **Data Access Layer** (Client)
- Comunicação com Supabase
- Gerenciamento de conexão
- Tratamento de erros
- Retry logic (futuro)

**Arquivos**: `supabaseClient.ts`

### 4. **Database Layer** (Supabase)
- Armazenamento persistente
- Segurança (RLS)
- Triggers e functions
- Backup automático

**Arquivos**: `supabase/schema.sql`

## Segurança em Camadas

```
┌─────────────────────────────────────────────────────────┐
│ Layer 1: Frontend Validation                            │
│ - Input sanitization                                    │
│ - Type checking (TypeScript)                            │
└─────────────────────────────────────────────────────────┘
                        ▼
┌─────────────────────────────────────────────────────────┐
│ Layer 2: Authentication                                 │
│ - Google OAuth 2.0                                      │
│ - JWT Token validation                                  │
│ - Session management                                    │
└─────────────────────────────────────────────────────────┘
                        ▼
┌─────────────────────────────────────────────────────────┐
│ Layer 3: Row Level Security (RLS)                       │
│ - User can only access their data                       │
│ - Project membership checks                             │
│ - Owner/Assignee validation                             │
└─────────────────────────────────────────────────────────┘
                        ▼
┌─────────────────────────────────────────────────────────┐
│ Layer 4: Database Constraints                           │
│ - Foreign keys                                          │
│ - Check constraints                                     │
│ - NOT NULL constraints                                  │
│ - Unique constraints                                    │
└─────────────────────────────────────────────────────────┘
```

## Escalabilidade

### Horizontal Scaling
```
┌──────────┐  ┌──────────┐  ┌──────────┐
│ Frontend │  │ Frontend │  │ Frontend │
│ Instance │  │ Instance │  │ Instance │
└────┬─────┘  └────┬─────┘  └────┬─────┘
     │             │             │
     └─────────────┼─────────────┘
                   ▼
          ┌────────────────┐
          │   Supabase     │
          │  (Auto-scale)  │
          └────────────────┘
```

### Database Scaling
- **Read Replicas**: Para queries pesadas
- **Connection Pooling**: Gerenciado pelo Supabase
- **Caching**: Redis (futuro)
- **CDN**: Para assets estáticos

## Performance Optimizations

### 1. Database Level
- ✅ Índices em colunas frequentemente consultadas
- ✅ Computed columns (score, normalized_hours)
- 🔲 Materialized views (futuro)
- 🔲 Partitioning (quando necessário)

### 2. Application Level
- 🔲 React Query para cache
- 🔲 Lazy loading de componentes
- 🔲 Virtual scrolling para listas
- 🔲 Debouncing de buscas
- 🔲 Memoization de componentes

### 3. Network Level
- ✅ HTTPS
- 🔲 Compression (gzip)
- 🔲 CDN para assets
- 🔲 Service Worker (PWA)

## Monitoramento (Futuro)

```
┌─────────────────────────────────────────────────────────┐
│                    Monitoring Stack                      │
│                                                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │   Supabase   │  │    Sentry    │  │   Analytics  │  │
│  │   Dashboard  │  │ Error Track  │  │   (Google)   │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
│                                                          │
│  Metrics:                                                │
│  - Database performance                                  │
│  - API response times                                    │
│  - Error rates                                           │
│  - User engagement                                       │
└─────────────────────────────────────────────────────────┘
```

## Backup & Recovery

### Supabase Automatic Backups
- **Daily backups**: Últimos 7 dias
- **Point-in-time recovery**: Últimas 24h (plano pago)
- **Manual backups**: Via SQL dump

### Disaster Recovery Plan
1. Backup automático diário
2. Exportação mensal para storage externo
3. Teste de restore trimestral
4. Documentação de procedimentos

## Deployment Pipeline (Futuro)

```
Developer → Git Push → GitHub Actions → Tests → Build → 
Vercel/Netlify → Production
```

### Stages
1. **Development**: Local com Supabase dev
2. **Staging**: Supabase staging project
3. **Production**: Supabase production project

---

**Legenda**:
- ✅ Implementado
- 🔲 Planejado
- ▼ Fluxo de dados
- │ Conexão
