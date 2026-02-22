# ⚡ Quick Start Guide - Nexo

**Tempo estimado**: 15-20 minutos  
**Dificuldade**: Fácil

---

## 🎯 Objetivo

Colocar a aplicação funcionando com Supabase em menos de 20 minutos.

---

## ✅ Checklist Rápido

### Pré-requisitos (2 min)
- [ ] Node.js instalado (versão 18+)
- [ ] Navegador moderno (Chrome, Firefox, Edge)
- [ ] Conta Google (para login)

### Setup Supabase (8 min)
- [ ] Criar conta no Supabase
- [ ] Criar novo projeto
- [ ] Executar schema SQL
- [ ] Copiar credenciais

### Configurar App (3 min)
- [ ] Atualizar .env.local
- [ ] Atualizar App.tsx
- [ ] Instalar dependências

### Testar (5 min)
- [ ] Executar aplicação
- [ ] Fazer login
- [ ] Criar projeto
- [ ] Criar tarefa

---

## 📝 Passo a Passo

### 1️⃣ Criar Projeto no Supabase (5 min)

1. Acesse: https://app.supabase.com
2. Clique em **"New Project"**
3. Preencha:
   - **Name**: `nexo` (ou qualquer nome)
   - **Database Password**: Crie uma senha forte (anote!)
   - **Region**: `South America (São Paulo)` ou mais próximo
4. Clique em **"Create new project"**
5. ⏳ Aguarde 2-3 minutos enquanto cria

### 2️⃣ Executar Schema SQL (2 min)

1. No dashboard do Supabase, clique em **"SQL Editor"** (ícone de código)
2. Clique em **"New query"**
3. Abra o arquivo `supabase/schema.sql` deste projeto
4. **Copie TODO o conteúdo** (Ctrl+A, Ctrl+C)
5. **Cole** no SQL Editor (Ctrl+V)
6. Clique em **"Run"** (ou Ctrl+Enter)
7. ✅ Aguarde aparecer "Success. No rows returned"

### 3️⃣ Copiar Credenciais (1 min)

1. No dashboard, vá em **"Settings"** (ícone de engrenagem)
2. Clique em **"API"**
3. Copie:
   - **Project URL** (exemplo: `https://abcdefgh.supabase.co`)
   - **anon public** key (chave longa começando com `eyJ...`)

### 4️⃣ Configurar Variáveis de Ambiente (1 min)

1. Abra o arquivo `.env.local` na raiz do projeto
2. Substitua os valores:

```env
# Supabase Configuration
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=SUA-CHAVE-ANON-AQUI
```

3. Salve o arquivo (Ctrl+S)

### 5️⃣ Atualizar App.tsx (1 min)

1. Abra o arquivo `App.tsx`
2. Encontre a linha (deve estar no topo):
   ```typescript
   import { db } from './db';
   ```
3. Substitua por:
   ```typescript
   import { supabaseDB as db } from './supabaseDB';
   ```
4. Adicione dentro do componente App, logo após os estados:
   ```typescript
   useEffect(() => {
     db.init();
   }, []);
   ```
5. Salve o arquivo (Ctrl+S)

### 6️⃣ Instalar Dependências (se ainda não fez) (2 min)

Abra o terminal na pasta do projeto e execute:

```bash
npm install
```

### 7️⃣ Executar a Aplicação (1 min)

No terminal, execute:

```bash
npm run dev
```

Aguarde aparecer:
```
  VITE v6.x.x  ready in XXX ms

  ➜  Local:   http://localhost:5173/
```

### 8️⃣ Configurar Google OAuth (OPCIONAL - 5 min)

**Nota**: Por enquanto, você pode pular esta etapa e usar a aplicação sem login. Mas para produção, é necessário.

1. No Supabase, vá em **"Authentication"** → **"Providers"**
2. Encontre **"Google"** e clique em **"Enable"**
3. Siga as instruções para criar OAuth no Google Cloud Console
4. Cole as credenciais no Supabase

Detalhes completos em: `MIGRATION_GUIDE.md` seção 5

### 9️⃣ Testar a Aplicação (3 min)

1. Abra o navegador em `http://localhost:5173`
2. Você deve ver a aplicação carregando
3. Teste criar um projeto:
   - Clique em "Projects" no menu
   - Clique em "Novo Projeto"
   - Preencha os dados
   - Clique em "Criar"
4. Teste criar uma tarefa:
   - Clique em "Backlog"
   - Clique em "Nova Tarefa"
   - Preencha os dados
   - Clique em "Criar"
5. Verifique no Supabase:
   - Vá em **"Table Editor"**
   - Clique em **"projects"**
   - Você deve ver seu projeto!

---

## 🎉 Pronto!

Se tudo funcionou, você agora tem:
- ✅ Aplicação rodando localmente
- ✅ Banco de dados na nuvem (Supabase)
- ✅ Dados sincronizados
- ✅ Backup automático
- ✅ Escalabilidade ilimitada

---

## 🐛 Problemas Comuns

### Erro: "Invalid API key"
**Solução**: Verifique se copiou corretamente a chave do Supabase. Deve começar com `eyJ...`

### Erro: "Failed to fetch"
**Solução**: 
1. Verifique se o Supabase URL está correto
2. Verifique sua conexão com internet
3. Verifique se executou o schema SQL

### Aplicação não carrega
**Solução**:
1. Verifique se executou `npm install`
2. Verifique se não há erros no terminal
3. Abra o Console do navegador (F12) e veja os erros

### Dados não aparecem
**Solução**:
1. Abra o Console do navegador (F12)
2. Vá na aba "Network"
3. Veja se há erros nas requisições
4. Verifique se atualizou o App.tsx corretamente

### "Row Level Security" error
**Solução**: Por enquanto, você pode desabilitar RLS para testes:
1. No Supabase, vá em **"Table Editor"**
2. Clique em cada tabela
3. Vá em **"RLS"** (Row Level Security)
4. Clique em **"Disable RLS"**

**⚠️ ATENÇÃO**: Só faça isso em desenvolvimento! Em produção, mantenha RLS ativado.

---

## 📚 Próximos Passos

Agora que está funcionando:

1. **Leia a documentação completa**: `README.md`
2. **Configure Google OAuth**: `MIGRATION_GUIDE.md`
3. **Explore as funcionalidades**: Dashboard, Kanban, Requirements, etc.
4. **Customize**: Cores, nome da aplicação, etc.
5. **Deploy**: Vercel, Netlify, etc.

---

## 🆘 Precisa de Ajuda?

- **Documentação Supabase**: https://supabase.com/docs
- **Documentação React**: https://react.dev
- **Discord Supabase**: https://discord.supabase.com

---

## ✨ Dicas

### Atalhos Úteis
- `Ctrl+Shift+I` - Abrir DevTools
- `Ctrl+Shift+R` - Reload sem cache
- `F12` - Console do navegador

### Comandos Úteis
```bash
npm run dev      # Executar em desenvolvimento
npm run build    # Build para produção
npm run preview  # Preview do build
```

### Verificar Dados no Supabase
1. Dashboard → **"Table Editor"**
2. Selecione a tabela
3. Veja os dados em tempo real

### Limpar Dados de Teste
```sql
-- No SQL Editor do Supabase
DELETE FROM tasks;
DELETE FROM projects;
DELETE FROM comments;
-- etc...
```

---

**🚀 Boa sorte e bom desenvolvimento!**

Se tudo funcionou, considere dar uma ⭐ no projeto!
