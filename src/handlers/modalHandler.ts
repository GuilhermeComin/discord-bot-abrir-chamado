import {
  ModalSubmitInteraction,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} from 'discord.js';
import { getJiraService } from '../services/jira';
import { getPendingIssue, updatePendingIssue } from './state';
import { showProjetoSelect } from './customFieldHandlers';

export async function handleModalSubmit(interaction: ModalSubmitInteraction): Promise<void> {
  if (!interaction.customId.startsWith('novo_chamado_modal:')) {
    return;
  }

  const stateKey = interaction.customId.replace('novo_chamado_modal:', '');
  await interaction.deferReply({ flags: ['Ephemeral' as const] });

  const pendingIssue = getPendingIssue(stateKey);
  if (!pendingIssue) {
    await interaction.editReply({
      content: 'Sessão expirada. Por favor, use `/criar chamado` novamente.',
    });
    return;
  }

  if (pendingIssue.userId !== interaction.user.id) {
    await interaction.editReply({
      content: 'Esta não é a sua sessão.',
    });
    return;
  }

  const title = interaction.fields.getTextInputValue('titulo_chamado');
  const description = interaction.fields.getTextInputValue('descricao_chamado');

  // Update state with title and description
  updatePendingIssue(stateKey, { title, description });

  try {
    // Start the custom field selection flow
    await showProjetoSelect(interaction, stateKey, pendingIssue.issueType!);
  } catch (error) {
    console.error('Erro ao iniciar a seleção de campos personalizados:', error);
    // Fallback to direct assignee selection if custom fields fail
    const jiraService = getJiraService();
    const users = await jiraService.getAssignableUsers();

    if (users.length === 0) {
      await interaction.editReply({
        content: 'Nenhum usuário atribuível encontrado no projeto Jira.',
      });
      return;
    }

    const options = users.slice(0, 25).map((user) =>
      new StringSelectMenuOptionBuilder()
        .setLabel(user.displayName)
        .setDescription(user.emailAddress || user.accountId)
        .setValue(`${stateKey}:${user.accountId}`)
    );

    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId('responsavel_select')
      .setPlaceholder('Selecione um responsável')
      .addOptions(options);

    const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(selectMenu);

    await interaction.editReply({
      content: `**Fallback:** Título: **${title}**\n\nSelecione um responsável (campos personalizados ignorados):`,
      components: [row],
    });
  }
}
