import { StringSelectMenuInteraction } from 'discord.js';
import { getJiraService, IssueCustomFields } from '../services/jira';
import { getPendingIssue, deletePendingIssue } from './state';

export async function handleAssigneeSelect(interaction: StringSelectMenuInteraction): Promise<void> {
  if (interaction.customId !== 'responsavel_select') {
    return;
  }

  await interaction.deferUpdate();

  const [stateKey, assigneeId] = interaction.values[0].split(':');

  const pendingIssue = getPendingIssue(stateKey);
  if (!pendingIssue) {
    await interaction.editReply({
      content: 'Sessão expirada. Por favor, use `/criar chamado` novamente.',
      components: [],
    });
    return;
  }

  if (pendingIssue.userId !== interaction.user.id) {
    await interaction.followUp({
      content: 'Você não pode completar a criação do chamado de outra pessoa.',
      flags: ['Ephemeral' as const],
    });
    return;
  }

  if (!pendingIssue.title || !pendingIssue.description || !pendingIssue.issueType) {
    await interaction.editReply({
      content: 'Dados do chamado ausentes. Por favor, use `/criar chamado` novamente.',
      components: [],
    });
    return;
  }

  deletePendingIssue(stateKey);

  // Build custom fields from pending issue state
  const customFields: IssueCustomFields = {
    projeto: pendingIssue.projeto,
    objetivo: pendingIssue.objetivo,
    roteiro: pendingIssue.roteiro,
    atendente: pendingIssue.atendente,
  };

  try {
    const jiraService = getJiraService();
    const result = await jiraService.createIssue(
      pendingIssue.issueType,
      pendingIssue.title,
      pendingIssue.description,
      assigneeId,
      undefined,
      customFields
    );

    await interaction.editReply({
      content: `Chamado criado com sucesso!\n\n**${result.issue.key}**: ${pendingIssue.title}\n\nVeja o chamado: ${result.browseUrl}`,
      components: [],
    });
  } catch (error) {
    console.error('Erro ao criar chamado no Jira:', error);
    await interaction.editReply({
      content: `Falha ao criar chamado: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
      components: [],
    });
  }
}
