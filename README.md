# Discord Jira Bot

Bot do Discord para criar chamados no Jira com suporte a campos personalizados.

## Configuração

1. Copie `.env.example` para `.env` e preencha os valores
2. Instale as dependências: `npm install`
3. Execute o bot: `npm run dev`

## Variáveis de Ambiente

| Variável | Descrição |
|----------|-----------|
| `DISCORD_TOKEN` | Token do bot Discord |
| `DISCORD_CLIENT_ID` | ID do cliente da aplicação Discord |
| `JIRA_HOST` | Host do Jira (ex: `seusite.atlassian.net`) |
| `JIRA_EMAIL` | Email para autenticação na API do Jira |
| `JIRA_API_TOKEN` | Token da API do Jira |
| `JIRA_PROJECT_KEY` | Chave do projeto Jira (ex: `PROJETO`) |
| `JIRA_ISSUE_TYPE_ID` | ID do tipo de issue para criar chamados |

---

## Como Obter Cada ID

### DISCORD_TOKEN

1. Acesse o [Portal de Desenvolvedores do Discord](https://discord.com/developers/applications)
2. Clique em **New Application** (ou selecione uma existente)
3. Vá em **Bot** no menu lateral
4. Clique em **Reset Token** (ou **Add Bot** se for novo)
5. Copie o token

### DISCORD_CLIENT_ID

1. Acesse o [Portal de Desenvolvedores do Discord](https://discord.com/developers/applications)
2. Selecione sua aplicação
3. Vá em **General Information**
4. Copie o **Application ID** (este é o Client ID)

### Convidando o Bot para seu Servidor

1. Acesse o [Portal de Desenvolvedores do Discord](https://discord.com/developers/applications)
2. Selecione sua aplicação
3. Vá em **OAuth2** > **URL Generator**
4. Selecione os escopos: `bot`, `applications.commands`
5. Selecione as permissões do bot: `Send Messages`, `Use Slash Commands`
6. Copie a URL gerada e abra no navegador
7. Selecione o servidor e autorize

### JIRA_HOST

Seu domínio do Jira Cloud, ex: `suaempresa.atlassian.net`

Você pode encontrar na URL do navegador ao acessar o Jira.

### JIRA_EMAIL

O endereço de email associado à sua conta Atlassian.

### JIRA_API_TOKEN

1. Acesse [Tokens de API da Atlassian](https://id.atlassian.com/manage-profile/security/api-tokens)
2. Clique em **Create API token**
3. Dê um nome (ex: "Discord Bot")
4. Clique em **Create**
5. Copie o token (você não poderá vê-lo novamente)

### JIRA_PROJECT_KEY

1. Acesse seu projeto no Jira
2. Olhe a URL: `https://seusite.atlassian.net/browse/PROJETO-123`
3. A chave do projeto é o prefixo antes do número do chamado (ex: `PROJETO`)

Ou:
1. Vá em **Configurações do Projeto** > **Detalhes**
2. Encontre o campo **Chave**

### JIRA_ISSUE_TYPE_ID

#### Opção 1: Usando as Ferramentas de Desenvolvedor do Navegador

1. Acesse seu projeto no Jira
2. Clique em **Criar** para abrir o diálogo de criação de issue
3. Abra as Ferramentas de Desenvolvedor (F12)
4. Vá para a aba **Network**
5. Selecione um tipo de issue no dropdown
6. Procure uma requisição para `createmeta` ou similar
7. Na resposta, encontre o array `issueTypes` - cada um tem um campo `id`

#### Opção 2: Usando a API REST do Jira

Faça uma requisição GET para:
```
https://SEU_SITE.atlassian.net/rest/api/3/project/CHAVE_PROJETO
```

Substitua `SEU_SITE` pelo seu domínio Jira e `CHAVE_PROJETO` pela chave do seu projeto.

A resposta inclui um array `issueTypes`:
```json
{
  "issueTypes": [
    {
      "id": "10010",
      "name": "Task",
      "subtask": false
    },
    {
      "id": "10011",
      "name": "Bug",
      "subtask": false
    }
  ]
}
```

#### Opção 3: Usando cURL

```bash
curl -u seu_email@exemplo.com:SEU_API_TOKEN \
  "https://SEU_SITE.atlassian.net/rest/api/3/project/CHAVE_PROJETO" \
  | jq '.issueTypes[] | {id, name}'
```

#### Opção 4: Verificar os Logs de Inicialização do Bot

Quando o bot inicia, ele registra todos os tipos de issue disponíveis:
```
Connected to Jira project: PROJETO
Available issue types: Task, Bug, Story, Epic
```

Você pode então usar a Opção 2 ou 3 para obter o ID específico do tipo que deseja.

## Campos Personalizados

O bot suporta os seguintes campos personalizados (configurados em `src/services/jira.ts`):

- **Projetos** (`customfield_10051`)
- **Objetivo** (`customfield_10042`)
- **Roteiro** (`customfield_10043`)
- **Atendente Responsável** (`customfield_10064`)

Para encontrar os IDs dos seus campos personalizados, use a API REST do Jira:
```bash
curl -u seu_email@exemplo.com:SEU_API_TOKEN \
  "https://SEU_SITE.atlassian.net/rest/api/3/field" \
  | jq '.[] | select(.custom == true) | {id, name}'
```

