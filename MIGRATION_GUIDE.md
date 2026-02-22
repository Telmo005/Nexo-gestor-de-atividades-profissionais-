# Guia de Migração para Supabase

## 📋 Visão Geral

Este guia explica como migrar a aplicação de IndexedDB (armazenamento local) para Supabase (banco de dados na nuvem).

## 🚀 Passo 1: Criar Projeto no Supabase

1. Acesse [https://app.supabase.com](https://app.supabase.com)
2. Crie uma conta ou faça login
3. Clique em "New Project"
4. Preencha os dados:
   - **Nome do Projeto**: Nexo (ou o nome que escolher)
   - **Database Password**: Crie uma senha forte
   - **Region**: Escolha a região mais próxima (ex: South America - São Paulo)
5. Clique em "Create new project"
6. Aguarde alguns minutos enquanto o projeto é criado

## 🔑 Passo 2: Obter Credenciais

1. No dashboard do seu projeto, vá em **Settings** → **API**
2. Copie as seguintes informações:
   - **Project URL** (algo como: `https://xxxxx.supabase.co`)
   - **anon/public key** (chave pública)

3. Abra o arquivo `.env.local` na raiz do projeto
4. Substitua os valores:
   ```env
   VITE_SUPABASE_URL=https://seu-projeto.supabase.co
   VITE_SUPABASE_ANON_KEY=sua-chave-anon-aqui
   ```

## 🗄️ Passo 3: Executar o Schema SQL

1. No dashboard do Supabase, vá em **SQL Editor**
2. Clique em "New Query"
3. Abra o arquivo `supabase/schema.sql` deste projeto
4. Copie TODO o conteúdo do arquivo
5. Cole no SQL Editor do Supabase
6. Clique em "Run" (ou pressione Ctrl+Enter)
7. Aguarde a execução (pode levar alguns segundos)
8. Verifique se não há erros

## ✅ Passo 4: Verificar Tabelas Criadas

1. No dashboard, vá em **Table Editor**
2. Você deve ver todas as tabelas criadas:
   - ✅ users
   - ✅ projects
   - ✅ project_members
   - ✅ tasks
   - ✅ subtasks
   - ✅ requirements
   - ✅ test_cases
   - ✅ risks
   - ✅ comments
   - ✅ alerts
   - ✅ command_notes
   - ✅ attachments
   - ✅ history_entries

## 🔐 Passo 5: Configurar Autenticação Google

1. No dashboard do Supabase, vá em **Authentication** → **Providers**
2. Encontre "Google" e clique em "Enable"
3. Você precisará criar um projeto no Google Cloud Console:
   - Acesse [https://console.cloud.google.com](https://console.cloud.google.com)
   - Crie um novo projeto ou selecione um existente
   - Vá em **APIs & Services** → **Credentials**
   - Clique em "Create Credentials" → "OAuth 2.0 Client ID"
   - Configure:
     - Application type: Web application
     - Authorized JavaScript origins: `https://seu-projeto.supabase.co`
     - Authorized redirect URIs: `https://seu-projeto.supabase.co/auth/v1/callback`
   - Copie o **Client ID** e **Client Secret**
4. Cole as credenciais no Supabase e salve

## 🔄 Passo 6: Atualizar o Código da Aplicação

### Opção A: Usar Supabase (Recomendado)

Já criamos o arquivo `supabaseDB.ts` que substitui o `db.ts` atual.

1. Abra `App.tsx`
2. Substitua a importação:
   ```typescript
   // ANTES
   import { db } from './db';
   
   // DEPOIS
   import { supabaseDB as db } from './supabaseDB';
   ```

### Opção B: Manter Compatibilidade com IndexedDB

Se quiser manter ambas as opções, você pode criar um sistema de fallback.

## 📊 Passo 7: Migrar Dados Existentes (Opcional)

Se você já tem dados no IndexedDB e quer migrá-los para o Supabase:

1. Execute a aplicação com o código antigo
2. Abra o Console do navegador (F12)
3. Execute este script para exportar os dados:

```javascript
// Exportar dados do IndexedDB
const exportData = async () => {
  const db = await indexedDB.open('NexoDB', 6);
  const data = {};
  
  const stores = ['tasks', 'projects', 'commands', 'comments', 'alerts'];
  
  for (const storeName of stores) {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const items = await store.getAll();
    data[storeName] = items;
  }
  
  console.log('Dados exportados:', data);
  // Copie este objeto e salve em um arquivo JSON
};

exportData();
```

4. Salve o JSON exportado
5. Crie um script de importação para o Supabase (podemos criar isso se necessário)

## 🧪 Passo 8: Testar a Aplicação

1. Reinicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```

2. Faça login com Google
3. Teste as funcionalidades:
   - ✅ Criar projeto
   - ✅ Criar tarefa
   - ✅ Adicionar comentário
   - ✅ Criar requirement
   - ✅ Criar test case
   - ✅ Criar risk

4. Verifique no Supabase Table Editor se os dados estão sendo salvos

## 🔒 Segurança: Row Level Security (RLS)

O schema já inclui políticas de RLS que garantem:
- Usuários só veem projetos dos quais são membros
- Usuários só veem tarefas dos seus projetos
- Usuários só veem seus próprios alertas
- Proteção contra acesso não autorizado

## 📈 Próximos Passos

1. **Backup Automático**: Supabase faz backup automático
2. **Escalabilidade**: O banco suporta milhares de usuários
3. **Tempo Real**: Você pode adicionar subscriptions para updates em tempo real
4. **Analytics**: Use o Supabase Dashboard para ver estatísticas

## 🆘 Troubleshooting

### Erro: "Invalid API Key"
- Verifique se copiou corretamente a chave do Supabase
- Certifique-se de usar a chave **anon/public**, não a service_role

### Erro: "Row Level Security"
- Certifique-se de estar autenticado
- Verifique se executou todo o schema.sql

### Dados não aparecem
- Abra o Network tab do navegador
- Verifique se há erros nas requisições
- Confira o console do Supabase para logs

## 📞 Suporte

- Documentação Supabase: [https://supabase.com/docs](https://supabase.com/docs)
- Discord Supabase: [https://discord.supabase.com](https://discord.supabase.com)
