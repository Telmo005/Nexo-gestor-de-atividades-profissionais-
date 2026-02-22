# 🔐 Guia Completo - Configurar Google OAuth no Nexo

**Tempo estimado**: 10-15 minutos  
**Dificuldade**: Média

---

## 📋 Visão Geral

Este guia mostra como configurar o login com Google (OAuth 2.0) no Nexo usando Supabase.

**O que você vai fazer**:
1. Criar credenciais OAuth no Google Cloud Console
2. Configurar o Google Provider no Supabase
3. Testar o login

---

## 🎯 PARTE 1: Criar Credenciais no Google Cloud Console

### Passo 1: Acessar Google Cloud Console (2 min)

1. Acesse: **https://console.cloud.google.com**
2. Faça login com sua conta Google
3. Se for a primeira vez:
   - Aceite os Termos de Serviço
   - Selecione seu país

### Passo 2: Criar ou Selecionar Projeto (1 min)

**Opção A: Criar Novo Projeto**
1. Clique no **seletor de projetos** (topo da página)
2. Clique em **"NEW PROJECT"** (canto superior direito)
3. Preencha:
   - **Project name**: `Nexo` (ou qualquer nome)
   - **Organization**: Deixe em branco (se não tiver)
4. Clique em **"CREATE"**
5. Aguarde 10-20 segundos
6. Selecione o projeto criado

**Opção B: Usar Projeto Existente**
1. Clique no **seletor de projetos**
2. Selecione o projeto que deseja usar

### Passo 3: Configurar OAuth Consent Screen (3 min)

1. No menu lateral, vá em:
   ```
   APIs & Services → OAuth consent screen
   ```

2. Selecione **"External"** (para qualquer usuário Google)
3. Clique em **"CREATE"**

4. **Preencha o formulário**:

   **App information**:
   - **App name**: `Nexo`
   - **User support email**: Seu email
   - **App logo**: (Opcional - pode pular)

   **App domain** (Opcional - pode pular):
   - Application home page: `https://nexo.app` (ou deixe em branco)
   - Application privacy policy link: (deixe em branco)
   - Application terms of service link: (deixe em branco)

   **Authorized domains** (IMPORTANTE):
   - Clique em **"ADD DOMAIN"**
   - Digite: `supabase.co`
   - Pressione Enter

   **Developer contact information**:
   - **Email addresses**: Seu email

5. Clique em **"SAVE AND CONTINUE"**

6. **Scopes** (Permissões):
   - Clique em **"ADD OR REMOVE SCOPES"**
   - Selecione:
     - ✅ `.../auth/userinfo.email`
     - ✅ `.../auth/userinfo.profile`
     - ✅ `openid`
   - Clique em **"UPDATE"**
   - Clique em **"SAVE AND CONTINUE"**

7. **Test users** (Opcional):
   - Pode pular ou adicionar emails de teste
   - Clique em **"SAVE AND CONTINUE"**

8. **Summary**:
   - Revise as informações
   - Clique em **"BACK TO DASHBOARD"**

### Passo 4: Criar OAuth 2.0 Client ID (3 min)

1. No menu lateral, vá em:
   ```
   APIs & Services → Credentials
   ```

2. Clique em **"+ CREATE CREDENTIALS"** (topo da página)
3. Selecione **"OAuth client ID"**

4. **Preencha o formulário**:

   - **Application type**: Selecione **"Web application"**
   
   - **Name**: `Nexo Web Client`

   - **Authorized JavaScript origins**:
     - Clique em **"+ ADD URI"**
     - Cole: `https://egaxgzzpqdtrcqmxwlcj.supabase.co`
     - ⚠️ **IMPORTANTE**: Substitua pelo SEU URL do Supabase!

   - **Authorized redirect URIs**:
     - Clique em **"+ ADD URI"**
     - Cole: `https://egaxgzzpqdtrcqmxwlcj.supabase.co/auth/v1/callback`
     - ⚠️ **IMPORTANTE**: Substitua pelo SEU URL do Supabase!

5. Clique em **"CREATE"**

6. **Copie as credenciais** (IMPORTANTE!):
   - Uma janela aparecerá com:
     - **Client ID**: `123456789-abc...apps.googleusercontent.com`
     - **Client Secret**: `GOCSPX-abc123...`
   - **COPIE AMBOS** e guarde em um lugar seguro!

---

## 🔧 PARTE 2: Configurar no Supabase

### Passo 1: Acessar Configurações de Auth (1 min)

1. Acesse: **https://app.supabase.com**
2. Selecione seu projeto **Nexo**
3. No menu lateral, clique em **"Authentication"**
4. Clique em **"Providers"**

### Passo 2: Habilitar Google Provider (2 min)

1. Na lista de providers, encontre **"Google"**
2. Clique no switch para **habilitar**
3. Preencha:

   - **Client ID (for OAuth)**:
     - Cole o **Client ID** que você copiou do Google
     - Exemplo: `123456789-abc...apps.googleusercontent.com`

   - **Client Secret (for OAuth)**:
     - Cole o **Client Secret** que você copiou do Google
     - Exemplo: `GOCSPX-abc123...`

   - **Redirect URL** (já preenchido automaticamente):
     - Deve ser: `https://SEU-PROJETO.supabase.co/auth/v1/callback`
     - ⚠️ **Copie este URL** - você vai precisar dele!

4. Clique em **"Save"**

### Passo 3: Verificar Configuração (1 min)

1. Ainda em **Authentication → Providers**
2. Verifique se o Google está com status **"Enabled"** ✅
3. Se houver erro, revise as credenciais

---

## 🧪 PARTE 3: Testar o Login

### Opção 1: Testar Diretamente no Supabase (Rápido)

1. No Supabase, vá em **Authentication → Users**
2. Clique em **"Invite user"** ou **"Add user"**
3. Você verá opções de login
4. Teste o login com Google

### Opção 2: Testar na Aplicação Nexo (Recomendado)

1. Execute a aplicação:
   ```bash
   npm run dev
   ```

2. Abra no navegador: `http://localhost:5173`

3. Você verá a tela de login

4. Clique em **"Login com Google"**

5. Será redirecionado para o Google:
   - Selecione sua conta
   - Autorize o acesso
   - Será redirecionado de volta para o Nexo

6. Verifique no Supabase:
   - Vá em **Authentication → Users**
   - Seu usuário deve aparecer na lista!

---

## ✅ Checklist de Configuração

### Google Cloud Console
- [ ] Projeto criado ou selecionado
- [ ] OAuth Consent Screen configurado
- [ ] Domínio `supabase.co` adicionado
- [ ] Scopes configurados (email, profile, openid)
- [ ] OAuth Client ID criado
- [ ] Client ID copiado
- [ ] Client Secret copiado
- [ ] Authorized JavaScript origins configurado
- [ ] Authorized redirect URIs configurado

### Supabase
- [ ] Google Provider habilitado
- [ ] Client ID colado
- [ ] Client Secret colado
- [ ] Configuração salva

### Teste
- [ ] Login com Google funciona
- [ ] Usuário aparece em Authentication → Users
- [ ] Dados do usuário (nome, email) aparecem corretamente

---

## 🔍 Troubleshooting (Problemas Comuns)

### Erro: "redirect_uri_mismatch"

**Causa**: O redirect URI não está configurado corretamente no Google.

**Solução**:
1. Vá no Google Cloud Console → Credentials
2. Edite seu OAuth Client ID
3. Verifique se o **Authorized redirect URIs** está EXATAMENTE:
   ```
   https://egaxgzzpqdtrcqmxwlcj.supabase.co/auth/v1/callback
   ```
4. Salve e tente novamente

### Erro: "Access blocked: This app's request is invalid"

**Causa**: OAuth Consent Screen não está configurado corretamente.

**Solução**:
1. Vá no Google Cloud Console → OAuth consent screen
2. Verifique se o domínio `supabase.co` está em **Authorized domains**
3. Verifique se os scopes estão configurados
4. Salve e tente novamente

### Erro: "Invalid client_id or client_secret"

**Causa**: Credenciais copiadas incorretamente.

**Solução**:
1. Vá no Google Cloud Console → Credentials
2. Clique no seu OAuth Client ID
3. Copie novamente o Client ID e Client Secret
4. Cole no Supabase
5. Salve e tente novamente

### Login funciona mas usuário não aparece no Supabase

**Causa**: Pode ser um problema de RLS (Row Level Security).

**Solução**:
1. Vá no Supabase → Table Editor → `users`
2. Clique em **RLS** (Row Level Security)
3. Temporariamente, clique em **"Disable RLS"** para testar
4. Tente fazer login novamente
5. ⚠️ **Lembre-se de reativar RLS depois!**

---

## 📝 URLs de Referência

### Seu Projeto Supabase
- **URL**: `https://egaxgzzpqdtrcqmxwlcj.supabase.co`
- **Redirect URI**: `https://egaxgzzpqdtrcqmxwlcj.supabase.co/auth/v1/callback`

### Google Cloud Console
- **Console**: https://console.cloud.google.com
- **Credentials**: https://console.cloud.google.com/apis/credentials
- **OAuth Consent**: https://console.cloud.google.com/apis/credentials/consent

### Supabase
- **Dashboard**: https://app.supabase.com
- **Seu Projeto**: https://app.supabase.com/project/egaxgzzpqdtrcqmxwlcj

---

## 🎯 Próximos Passos (Opcional)

### 1. Publicar o App (Produção)

Se quiser que QUALQUER pessoa possa fazer login:

1. No Google Cloud Console → OAuth consent screen
2. Clique em **"PUBLISH APP"**
3. Confirme
4. Aguarde aprovação do Google (pode levar alguns dias)

**Enquanto não publicar**:
- Apenas você e usuários de teste podem fazer login
- Aparecerá um aviso "This app isn't verified"

### 2. Adicionar Usuários de Teste

Enquanto o app não está publicado:

1. No Google Cloud Console → OAuth consent screen
2. Vá em **"Test users"**
3. Clique em **"+ ADD USERS"**
4. Adicione emails de pessoas que podem testar
5. Salve

### 3. Configurar Outros Providers

Supabase suporta outros providers:
- GitHub
- GitLab
- Bitbucket
- Azure
- Facebook
- Twitter
- Discord
- Etc.

---

## 📚 Documentação Oficial

- **Supabase Auth**: https://supabase.com/docs/guides/auth
- **Google OAuth**: https://developers.google.com/identity/protocols/oauth2
- **Supabase Google Auth**: https://supabase.com/docs/guides/auth/social-login/auth-google

---

## ✅ Resumo Rápido

1. **Google Cloud Console**:
   - Criar projeto
   - Configurar OAuth Consent Screen
   - Criar OAuth Client ID
   - Copiar Client ID e Secret

2. **Supabase**:
   - Habilitar Google Provider
   - Colar credenciais
   - Salvar

3. **Testar**:
   - Fazer login com Google
   - Verificar usuário no Supabase

---

**Tempo total**: 10-15 minutos  
**Dificuldade**: ⭐⭐⭐ (Média)

**Boa sorte!** 🚀

Se tiver algum problema, consulte a seção **Troubleshooting** acima.
