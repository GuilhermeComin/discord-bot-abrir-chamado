import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  ModalActionRowComponentBuilder,
} from 'discord.js';
import { createPendingIssue, updatePendingIssue } from '../handlers/state';

const ISSUE_TYPE_ID = process.env.JIRA_ISSUE_TYPE_ID || '10000';

export const data = new SlashCommandBuilder()
  .setName('novo_chamado')
  .setDescription('Cria um novo chamado no Jira');

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  try {
    const stateKey = createPendingIssue(interaction.user.id);
    updatePendingIssue(stateKey, { issueType: ISSUE_TYPE_ID });

    const modal = new ModalBuilder()
      .setCustomId(`novo_chamado_modal:${stateKey}`)
      .setTitle('Criar Novo Chamado');

    const titleInput = new TextInputBuilder()
      .setCustomId('titulo_chamado')
      .setLabel('Título')
      .setPlaceholder('Digite o título do chamado')
      .setStyle(TextInputStyle.Short)
      .setRequired(true)
      .setMaxLength(255);

    const descriptionInput = new TextInputBuilder()
      .setCustomId('descricao_chamado')
      .setLabel('Descrição')
      .setPlaceholder('Digite a descrição do chamado')
      .setStyle(TextInputStyle.Paragraph)
      .setRequired(true)
      .setMaxLength(4000);

    const titleRow = new ActionRowBuilder<ModalActionRowComponentBuilder>().addComponents(titleInput);
    const descriptionRow = new ActionRowBuilder<ModalActionRowComponentBuilder>().addComponents(descriptionInput);

    modal.addComponents(titleRow, descriptionRow);

    await interaction.showModal(modal);
  } catch (error) {
    console.error('Erro ao iniciar a criação do chamado:', error);
    await interaction.reply({
      content: `Falha ao iniciar a criação do chamado: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
      flags: ['Ephemeral' as const],
    });
  }
}
