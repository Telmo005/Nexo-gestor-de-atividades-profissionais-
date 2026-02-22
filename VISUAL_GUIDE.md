# 🎨 Nexo - Guia Visual de Branding

## Onde o nome "Nexo" aparece na aplicação

### 1. 🌐 Navegador (Tab)
```
┌─────────────────────────────────────┐
│ 🔵 Nexo - Sistema de Gestão de...  │ ← Título da aba
└─────────────────────────────────────┘
```
**Arquivo**: `index.html` linha 7

---

### 2. 📱 Sidebar (Menu Lateral)
```
┌──────────────────────────┐
│                          │
│   ╔═══╗                  │
│   ║ 🔷 ║  Nexo           │ ← Logo + Nome
│   ╚═══╝                  │
│                          │
│   📊 Dashboard           │
│   📋 Backlog             │
│   📊 Board               │
│   ...                    │
└──────────────────────────┘
```
**Arquivo**: `components/Layout.tsx` linha 69

---

### 3. 📦 Package (npm)
```json
{
  "name": "nexo",
  "version": "2.0.0"
}
```
**Arquivo**: `package.json` linha 2

---

### 4. 🗄️ Database (Comentário)
```sql
-- Nexo - Complete Database Schema for Supabase
```
**Arquivo**: `supabase/schema.sql` linha 1

---

### 5. 📚 Documentação
Todos os arquivos de documentação foram atualizados:
- ✅ README.md - "# 🚀 Nexo - Sistema..."
- ✅ QUICKSTART.md - "# ⚡ Quick Start Guide - Nexo"
- ✅ ARCHITECTURE.md - "# 🏗️ Arquitetura do Sistema - Nexo"
- ✅ MIGRATION_GUIDE.md - "Nome do Projeto: Nexo"
- ✅ BRAND.md - Documento completo sobre a marca

---

## 🎨 Estilo Visual Atual

### Logo (Sidebar)
```
┌─────────────────────────────────────┐
│                                     │
│  ╔════════════╗                     │
│  ║            ║                     │
│  ║     🔷      ║  Gradiente         │
│  ║   Layers   ║  Azul → Roxo       │
│  ║            ║                     │
│  ╚════════════╝                     │
│                                     │
│      NEXO                           │
│   (Gradiente)                       │
│                                     │
└─────────────────────────────────────┘
```

### Tipografia
- **Fonte**: Inter
- **Peso**: 800 (Extra Bold)
- **Tamanho**: 20px
- **Efeito**: Gradiente branco → cinza
- **Tracking**: -0.02em (mais apertado)

### Cores do Gradiente
```css
background: linear-gradient(to right, #fff, #94a3b8);
-webkit-background-clip: text;
-webkit-text-fill-color: transparent;
```

---

## 🎯 Sugestões de Melhorias Visuais

### Opção 1: Logo Customizado
Criar um ícone único para Nexo:
```
    ╱╲
   ╱  ╲
  ╱ N  ╲    ← "N" estilizado
 ╱______╲      representando conexão
```

### Opção 2: Ícone de Conexão
```
  ●━━━●
  ┃   ┃
  ●━━━●    ← Nós conectados
```

### Opção 3: Hexágono (Rede)
```
   ╱‾‾╲
  ╱ N  ╲
  ╲____╱   ← Hexágono = estrutura de rede
```

---

## 📐 Especificações de Design

### Cores Primárias
```
Primary Blue:   #3b82f6  ████████
Secondary Purple: #8b5cf6  ████████
Gradient:       #3b82f6 → #8b5cf6
```

### Cores de Fundo
```
Darkest:  #020617  ████████  (Fundo principal)
Dark:     #0f172a  ████████  (Cards)
Medium:   #1e293b  ████████  (Hover)
```

### Cores de Texto
```
Primary:   #f8fafc  ████████  (Branco quase puro)
Secondary: #94a3b8  ████████  (Cinza azulado)
```

---

## 🖼️ Mockups de Uso

### 1. Tela de Login (Futuro)
```
┌─────────────────────────────────────┐
│                                     │
│           ╔═══╗                     │
│           ║ 🔷 ║                     │
│           ╚═══╝                     │
│                                     │
│            NEXO                     │
│                                     │
│   Conectando Ideias,                │
│   Entregando Resultados             │
│                                     │
│   [  Login com Google  ]            │
│                                     │
└─────────────────────────────────────┘
```

### 2. Dashboard Header
```
┌─────────────────────────────────────┐
│  Nexo  |  Dashboard  |  🔔  👤      │
└─────────────────────────────────────┘
```

### 3. Email Footer
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Enviado por Nexo
Sistema de Gestão de Projetos
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

## 📱 Favicon Sugerido

### Versão Simples
```
16x16:  N
32x32:  N  (com gradiente)
```

### Versão Ícone
```
16x16:  🔷
32x32:  Layers icon
```

### Código para adicionar
```html
<!-- index.html -->
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
```

---

## 🎨 Assets para Criar

### Prioridade ALTA
- [ ] Favicon (16x16, 32x32, 192x192)
- [ ] Logo SVG vetorial
- [ ] Apple Touch Icon (180x180)

### Prioridade MÉDIA
- [ ] Open Graph image (1200x630) para redes sociais
- [ ] Screenshot da aplicação
- [ ] Banner para GitHub

### Prioridade BAIXA
- [ ] Animação de loading com logo
- [ ] Splash screen (PWA)
- [ ] Ícones para diferentes temas

---

## 🔤 Uso do Nome

### Correto ✅
- Nexo (primeira letra maiúscula)
- Sistema Nexo
- Plataforma Nexo
- Nexo ALM

### Incorreto ❌
- NEXO (tudo maiúsculo)
- nexo (tudo minúsculo)
- NeXo (camelCase)
- N.E.X.O (pontuado)

### Em Código
```typescript
// Correto
const appName = 'Nexo';

// Correto (package)
"name": "nexo"

// Correto (URL)
nexo.app
```

---

## 📣 Mensagens de Marketing

### Curta (Twitter/X)
> Nexo: Sistema completo de ALM. Conecte requisitos, tarefas, testes e riscos em uma plataforma moderna. #Nexo #ALM

### Média (LinkedIn)
> Apresentando Nexo - o sistema de gestão de projetos que conecta todo o ciclo de vida do desenvolvimento. Com rastreabilidade completa, interface moderna e backend escalável, sua equipe entrega mais com menos esforço.

### Longa (Blog)
> Nexo é mais que um gerenciador de tarefas. É um sistema completo de ALM que conecta requisitos, desenvolvimento, testes e gestão de riscos em uma única plataforma integrada. Com interface dark premium, rastreabilidade total e backend Supabase, Nexo é a escolha moderna para equipes que querem entregar software com qualidade.

---

## 🎯 Call to Actions

### Primário
- "Comece com Nexo"
- "Experimente Grátis"
- "Ver Demo"

### Secundário
- "Saiba Mais"
- "Documentação"
- "Fale Conosco"

---

## 📊 Métricas de Branding

### Objetivos
- [ ] Reconhecimento do nome em 3 meses
- [ ] 100 estrelas no GitHub
- [ ] 10 empresas usando
- [ ] Presença em 3 redes sociais

---

**Criado em**: 16/02/2026  
**Versão**: 1.0  
**Status**: 🎨 Guia Visual Completo
