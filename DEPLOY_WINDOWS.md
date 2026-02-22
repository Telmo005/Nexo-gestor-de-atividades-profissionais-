# Guia de Deploy - Servidor Windows (JobFlow)

Este documento descreve as etapas necessárias para hospedar e executar a aplicação JobFlow em um ambiente Windows Server.

## 1. Pré-Requisitos

Antes de começar, certifique-se de que o servidor tenha:
*   **Node.js LTS** (Recomendado v20 ou superior) instalado.
*   **Git** instalado (para clonar o repositório, caso necessário).
*   Acesso à internet para download de pacotes.

## 2. Preparação do Projeto

1.  **Obter o Código**: Clone o repositório ou copie a pasta do projeto para o servidor (ex: `C:\inetpub\wwwroot\jobflow`).
2.  **Configurar Variáveis de Ambiente**:
    *   Certifique-se de que o arquivo `.env.local` contenha as credenciais corretas do Supabase e a API Key do Gemini.
    *   *Nota: No build de produção, estas variáveis são injetadas no bundle, portanto devem estar corretas antes de rodar o comando de build.*

3.  **Instalar Dependências**:
    Abra o PowerShell ou Prompt de Comando na pasta do projeto e execute:
    ```powershell
    npm install
    ```

4.  **Gerar o Build**:
    Execute o comando para criar a versão de produção otimizada:
    ```powershell
    npm run build
    ```
    Isso criará uma pasta chamada `dist` na raiz do projeto. Esta pasta contém todos os arquivos estáticos necessários para o site.

---

## 3. Opções de Hospedagem no Windows

### Opção A: Usando IIS (Internet Information Services) - RECOMENDADO

O IIS é o servidor web nativo do Windows. Como o JobFlow é uma aplicação React (SPA), precisamos configurar o roteamento para que o IIS redirecione todas as requisições para o `index.html`.

1.  **Habilitar o IIS**: No Gestor do Servidor (Server Manager), adicione a funcionalidade "Web Server (IIS)".
2.  **Instalar o "URL Rewrite Module"**: Baixe e instale a extensão [URL Rewrite do IIS](https://www.iis.net/downloads/microsoft/url-rewrite).
3.  **Criar o Site**:
    *   Abra o "Internet Information Services (IIS) Manager".
    *   Clique com o botão direito em "Sites" > "Add Website".
    *   **Site name**: JobFlow
    *   **Physical path**: Caminho até a pasta `dist` (ex: `C:\My Apps\gestor-de-atividades-profissionais\dist`).
    *   **Binding**: Configure a porta (ex: 80) e o hostname conforme necessário.
4.  **Configurar o Roteamento (web.config)**:
    Crie um arquivo chamado `web.config` dentro da pasta `dist` com o seguinte conteúdo:

    ```xml
    <?xml version="1.0" encoding="UTF-8"?>
    <configuration>
      <system.webServer>
        <rewrite>
          <rules>
            <rule name="React Routes" stopProcessing="true">
              <match url=".*" />
              <conditions logicalGrouping="MatchAll">
                <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
                <add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
              </conditions>
              <action type="Rewrite" url="/index.html" />
            </rule>
          </rules>
        </rewrite>
      </system.webServer>
    </configuration>
    ```

### Opção B: Usando PM2 e 'Serve' (Especializado em Node.js)

Se preferir uma abordagem baseada em Node.js sem usar IIS:

1.  **Instalar ferramentas globais**:
    ```powershell
    npm install -g serve pm2
    ```
2.  **Iniciar a aplicação**:
    ```powershell
    pm2 start serve --name "jobflow" -- -s dist -l 80
    pm2 start serve --name "jobflow" -- -s dist -l 3000
    ```
3.  **Configurar persistência (start no boot)**:
    ```powershell
    pm2 save
    pm2 startup
    ```

---

## 4. Verificação de Saúde

Após o deploy, verifique se a aplicação está acessível pelo navegador no endereço IP ou domínio configurado.
*   Tente fazer login com Google.
*   Verifique se os dados do Supabase estão carregando.
*   Teste uma funcionalidade de IA (ex: otimizar descrição) para garantir que a API Key do Gemini está funcionando.

## 5. Suporte e Logs

*   **IIS Logs**: `C:\inetpub\logs\LogFiles`.
*   **PM2 Logs**: `pm2 logs jobflow`.
*   **Console do Navegador (F12)**: Para erros de conexão com APIs externas.
