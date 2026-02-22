# Arquitetura e Esquema de Banco de Dados

## 1. Visão Geral (Architecture)
A aplicação segue uma arquitetura moderna baseada em:
- **Frontend**: React (Vite) com Tailwind CSS e Framer Motion para uma experiência premium e responsiva.
- **Backend**: Node.js com Express para as rotas da API.
- **Banco de Dados**: PostgreSQL, permitindo escalabilidade e suporte a multi-tenancy.
- **Autenticação**: Google OAuth 2.0 para login seguro.

## 2. Diagrama Entidade-Relacionamento (ER Diagram)

```mermaid
erDiagram
    USER ||--o{ TASK : "owns"
    USER ||--o{ TASK : "assigned_to"
    USER ||--o{ PROJECT : "manages"
    USER ||--o{ COMMENT : "writes"
    USER ||--o{ ALERT : "receives"
    
    PROJECT ||--o{ TASK : "contains"
    
    TASK ||--o{ SUBTASK : "has"
    TASK ||--o{ ATTACHMENT : "includes"
    TASK ||--o{ COMMENT : "has"
    TASK ||--o{ HISTORY_ENTRY : "tracks"

    USER {
        uuid id PK
        string google_id
        string email
        string name
        string role "PO | Scrum Master | Developer"
        string avatar_url
    }

    PROJECT {
        uuid id PK
        string name
        string key
        string description
        string color
        timestamp created_at
        uuid owner_id FK
    }

    TASK {
        uuid id PK
        uuid project_id FK
        string title
        string description
        string status "TODO | DOING | DONE"
        string priority "LOW | MEDIUM | HIGH | CRITICAL"
        string type "TASK | BUG | STORY | EPIC"
        float estimate_value
        string estimate_unit "Hours | Days | Story Points"
        float estimate_normalized "Stored in Hours"
        uuid owner_id FK "Who delegated"
        uuid assignee_id FK "Who is working"
        timestamp created_at
        date start_date
        date end_date
    }
```

## 3. Estratégia de Autenticação (Google OAuth 2.0)
1. **Fluxo**: O usuário clica em "Login com Google" no frontend.
2. **Token**: O frontend recebe um `id_token` ou `access_token` do Google.
3. **Verificação**: O token é enviado para o backend, que o valida usando a `google-auth-library`.
4. **Perfil**: Se for o primeiro acesso, o usuário é criado no banco com os dados do Google. Se já existir, a sessão é iniciada (JWT).

## 4. Multi-tenancy
A aplicação suporta múltiplos usuários de forma segura:
- Filtros automáticos em todas as consultas baseados no `owner_id` ou `assignee_id`.
- Busca de usuários por e-mail/nome centralizada para permitir delegação rápida entre membros da plataforma.

## 5. Normalização de Estimativas
As estimativas são armazenadas em duas colunas:
- `estimate_value` e `estimate_unit`: Mantém a preferência do usuário (ex: 2 dias).
- `estimate_normalized`: Converte para uma unidade base (Minutos ou Horas) no backend para cálculos de Velocity, Burndown e Burnup.
