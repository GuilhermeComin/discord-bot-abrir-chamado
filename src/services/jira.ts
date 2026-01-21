export interface JiraUser {
  accountId: string;
  displayName: string;
  emailAddress?: string;
}

export interface JiraIssue {
  id: string;
  key: string;
  self: string;
}

export interface CreateIssueResult {
  issue: JiraIssue;
  browseUrl: string;
}

export interface JiraIssueType {
  id: string;
  name: string;
  subtask: boolean;
}

export interface CustomFieldOption {
  id: string;
  value: string;
}

export interface IssueCustomFields {
  projeto?: { id: string; value: string };
  objetivo?: { id: string; value: string };
  roteiro?: { id: string; value: string };
  atendente?: { id: string; value: string };
}

class JiraService {
  private host: string;
  private email: string;
  private apiToken: string;
  private projectKey: string;

  constructor() {
    this.host = process.env.JIRA_HOST || '';
    this.email = process.env.JIRA_EMAIL || '';
    this.apiToken = process.env.JIRA_API_TOKEN || '';
    this.projectKey = process.env.JIRA_PROJECT_KEY || '';

    if (!this.host || !this.email || !this.apiToken || !this.projectKey) {
      throw new Error('Faltando variáveis de ambiente obrigatórias do Jira (JIRA_HOST, JIRA_EMAIL, JIRA_API_TOKEN, JIRA_PROJECT_KEY)');
    }
  }

  private get authHeader(): string {
    const credentials = Buffer.from(`${this.email}:${this.apiToken}`).toString('base64');
    return `Basic ${credentials}`;
  }

  private get baseUrl(): string {
    return `https://${this.host}/rest/api/3`;
  }

  getProjectKey(): string {
    return this.projectKey;
  }

  async getAssignableUsers(): Promise<JiraUser[]> {
    const url = `${this.baseUrl}/user/assignable/search?project=${this.projectKey}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': this.authHeader,
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Falha ao buscar usuários atribuíveis: ${response.status} - ${error}`);
    }

    const users = (await response.json()) as JiraUser[];
    return users;
  }

  async getIssueTypes(): Promise<JiraIssueType[]> {
    const url = `${this.baseUrl}/project/${this.projectKey}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': this.authHeader,
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Falha ao buscar projeto: ${response.status} - ${error}`);
    }

    const projectData = (await response.json()) as { issueTypes: JiraIssueType[] };
    return projectData.issueTypes;
  }

  // Custom field IDs - descobertos via getCustomFields()
  private readonly FIELD_PROJETOS = 'customfield_10051';
  private readonly FIELD_OBJETIVO = 'customfield_10042';
  private readonly FIELD_ROTEIRO = 'customfield_10043';
  private readonly FIELD_ATENDENTE = 'customfield_10064';

  /**
   * Busca opções para um campo personalizado a partir dos metadados de criação de issue.
   */
  async getCustomFieldOptions(fieldId: string, issueTypeId: string): Promise<CustomFieldOption[]> {
    const fieldsUrl = `${this.baseUrl}/issue/createmeta/${this.projectKey}/issuetypes/${issueTypeId}`;
    const fieldsResponse = await fetch(fieldsUrl, {
      method: 'GET',
      headers: {
        'Authorization': this.authHeader,
        'Accept': 'application/json',
      },
    });

    if (!fieldsResponse.ok) {
      const error = await fieldsResponse.text();
      throw new Error(`Falha ao buscar metadados do campo: ${fieldsResponse.status} - ${error}`);
    }

    const fieldsData = (await fieldsResponse.json()) as {
      fields: Array<{
        fieldId: string;
        allowedValues?: Array<{ id: string; value: string; name?: string }>;
      }>;
    };

    const field = fieldsData.fields.find((f) => f.fieldId === fieldId);
    if (!field?.allowedValues) {
      return [];
    }

    return field.allowedValues.map((v) => ({
      id: v.id,
      value: v.value || v.name || v.id,
    }));
  }

  async getProjetosOptions(issueTypeId: string): Promise<CustomFieldOption[]> {
    return this.getCustomFieldOptions(this.FIELD_PROJETOS, issueTypeId);
  }

  async getObjetivoOptions(issueTypeId: string): Promise<CustomFieldOption[]> {
    return this.getCustomFieldOptions(this.FIELD_OBJETIVO, issueTypeId);
  }

  async getRoteiroOptions(issueTypeId: string): Promise<CustomFieldOption[]> {
    return this.getCustomFieldOptions(this.FIELD_ROTEIRO, issueTypeId);
  }

  async getAtendenteOptions(issueTypeId: string): Promise<CustomFieldOption[]> {
    return this.getCustomFieldOptions(this.FIELD_ATENDENTE, issueTypeId);
  }

  async createIssue(
    issueTypeId: string,
    title: string,
    description: string,
    assigneeId?: string,
    parentKey?: string,
    customFields?: IssueCustomFields
  ): Promise<CreateIssueResult> {
    const url = `${this.baseUrl}/issue`;

    const fields: Record<string, unknown> = {
      project: {
        key: this.projectKey,
      },
      summary: title,
      description: {
        type: 'doc',
        version: 1,
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: description,
              },
            ],
          },
        ],
      },
      issuetype: {
        id: issueTypeId,
      },
    };

    // Add custom fields if provided
    if (customFields?.projeto) {
      fields[this.FIELD_PROJETOS] = [{ value: customFields.projeto.value }];
    }

    if (customFields?.objetivo) {
      fields[this.FIELD_OBJETIVO] = [{ value: customFields.objetivo.value }];
    }

    if (customFields?.roteiro) {
      fields[this.FIELD_ROTEIRO] = { value: customFields.roteiro.value };
    }

    if (customFields?.atendente) {
      fields[this.FIELD_ATENDENTE] = [{ value: customFields.atendente.value }];
    }

    if (assigneeId) {
      fields.assignee = { accountId: assigneeId };
    }

    if (parentKey) {
      fields.parent = { key: parentKey };
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': this.authHeader,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Falha ao criar chamado: ${response.status} - ${error}`);
    }

    const issue = (await response.json()) as JiraIssue;
    const browseUrl = `https://${this.host}/browse/${issue.key}`;

    return { issue, browseUrl };
  }
}

let jiraServiceInstance: JiraService | null = null;

export function getJiraService(): JiraService {
  if (!jiraServiceInstance) {
    jiraServiceInstance = new JiraService();
  }
  return jiraServiceInstance;
}
