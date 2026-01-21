import {
  StringSelectMenuInteraction,
  ModalSubmitInteraction,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} from 'discord.js';
import { getJiraService, IssueCustomFields } from '../services/jira';
import { getPendingIssue, updatePendingIssue, deletePendingIssue } from './state';

type InteracaoEditavel = ModalSubmitInteraction | StringSelectMenuInteraction;

/**
 * Mostra a seleção do primeiro campo personalizado (Projeto) após o modal
 * Etapa 2/5
 */
export async function showProjetoSelect(
  interaction: InteracaoEditavel,
  stateKey: string,
  issueTypeId: string
): Promise<void> {
  try {
    const jiraService = getJiraService();
    const projetos = await jiraService.getProjetosOptions(issueTypeId);

    if (projetos.length === 0) {
      throw new Error('Nenhuma opção de Projeto disponível');
    }

    const options = projetos.slice(0, 25).map((opt) =>
      new StringSelectMenuOptionBuilder()
        .setLabel(opt.value.substring(0, 100))
        .setValue(`${stateKey}:${opt.id}:${encodeURIComponent(opt.value)}`)
    );

    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId('projeto_select')
      .setPlaceholder('Selecione um Projeto')
      .addOptions(options);

    const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(selectMenu);

    await interaction.editReply({
      content: `**Etapa 2/5:** Selecione um Projeto:`,
      components: [row],
    });
  } catch (error) {
    console.error('Erro ao buscar projetos:', error);
    throw error;
  }
}

/**
 * Handler para seleção de Projeto (Etapa 2)
 */
export async function handleProjetoSelect(interaction: StringSelectMenuInteraction): Promise<void> {
  await interaction.deferUpdate();

  const [stateKey, optionId, optionValue] = interaction.values[0].split(':');

  const pendingIssue = getPendingIssue(stateKey);
  if (!pendingIssue) {
    await interaction.editReply({
      content: 'Sessão expirada. Por favor, use `/novo_chamado` novamente.',
      components: [],
    });
    return;
  }

  if (pendingIssue.userId !== interaction.user.id) {
    await interaction.followUp({
      content: 'Você não pode completar a criação de chamado de outra pessoa.',
      flags: ['Ephemeral' as const],
    });
    return;
  }

  // Armazena a seleção do projeto
  updatePendingIssue(stateKey, {
    projeto: { id: optionId, value: decodeURIComponent(optionValue) },
  });

  try {
    const jiraService = getJiraService();
    const objetivos = await jiraService.getObjetivoOptions(pendingIssue.issueType!);

    if (objetivos.length === 0) {
      // Pula para Roteiro se não houver objetivos
      await showRoteiroSelect(interaction, stateKey, pendingIssue.issueType!);
      return;
    }

    const options = objetivos.slice(0, 25).map((opt) =>
      new StringSelectMenuOptionBuilder()
        .setLabel(opt.value.substring(0, 100))
        .setValue(`${stateKey}:${opt.id}:${encodeURIComponent(opt.value)}`)
    );

    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId('objetivo_select')
      .setPlaceholder('Selecione um Objetivo')
      .addOptions(options);

    const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(selectMenu);

    await interaction.editReply({
      content: `**Etapa 3/5:** Selecione um Objetivo:`,
      components: [row],
    });
  } catch (error) {
    console.error('Erro ao buscar objetivos:', error);
    await showRoteiroSelect(interaction, stateKey, pendingIssue.issueType!);
  }
}

/**
 * Handler para seleção de Objetivo (Etapa 3)
 */
export async function handleObjetivoSelect(interaction: StringSelectMenuInteraction): Promise<void> {
  await interaction.deferUpdate();

  const [stateKey, optionId, optionValue] = interaction.values[0].split(':');

  const pendingIssue = getPendingIssue(stateKey);
  if (!pendingIssue) {
    await interaction.editReply({
      content: 'Sessão expirada. Por favor, use `/novo_chamado` novamente.',
      components: [],
    });
    return;
  }

  if (pendingIssue.userId !== interaction.user.id) {
    await interaction.followUp({
      content: 'Você não pode completar a criação de chamado de outra pessoa.',
      flags: ['Ephemeral' as const],
    });
    return;
  }

  // Armazena a seleção do objetivo
  updatePendingIssue(stateKey, {
    objetivo: { id: optionId, value: decodeURIComponent(optionValue) },
  });

  await showRoteiroSelect(interaction, stateKey, pendingIssue.issueType!);
}

/**
 * Helper para mostrar seleção de Roteiro (Etapa 4)
 */
async function showRoteiroSelect(
  interaction: StringSelectMenuInteraction,
  stateKey: string,
  issueTypeId: string
): Promise<void> {
  try {
    const jiraService = getJiraService();
    const roteiros = await jiraService.getRoteiroOptions(issueTypeId);

    if (roteiros.length === 0) {
      // Pula para Atendente se não houver roteiros
      await showAtendenteSelect(interaction, stateKey, issueTypeId);
      return;
    }

    const options = roteiros.slice(0, 25).map((opt) =>
      new StringSelectMenuOptionBuilder()
        .setLabel(opt.value.substring(0, 100))
        .setValue(`${stateKey}:${opt.id}:${encodeURIComponent(opt.value)}`)
    );

    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId('roteiro_select')
      .setPlaceholder('Selecione um Roteiro')
      .addOptions(options);

    const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(selectMenu);

    await interaction.editReply({
      content: `**Etapa 4/5:** Selecione um Roteiro:`,
      components: [row],
    });
  } catch (error) {
    console.error('Erro ao buscar roteiros:', error);
    await showAtendenteSelect(interaction, stateKey, issueTypeId);
  }
}

/**
 * Handler para seleção de Roteiro (Etapa 4)
 */
export async function handleRoteiroSelect(interaction: StringSelectMenuInteraction): Promise<void> {
  await interaction.deferUpdate();

  const [stateKey, optionId, optionValue] = interaction.values[0].split(':');

  const pendingIssue = getPendingIssue(stateKey);
  if (!pendingIssue) {
    await interaction.editReply({
      content: 'Sessão expirada. Por favor, use `/novo_chamado` novamente.',
      components: [],
    });
    return;
  }

  if (pendingIssue.userId !== interaction.user.id) {
    await interaction.followUp({
      content: 'Você não pode completar a criação de chamado de outra pessoa.',
      flags: ['Ephemeral' as const],
    });
    return;
  }

  // Armazena a seleção do roteiro
  updatePendingIssue(stateKey, {
    roteiro: { id: optionId, value: decodeURIComponent(optionValue) },
  });

  await showAtendenteSelect(interaction, stateKey, pendingIssue.issueType!);
}

/**
 * Helper para mostrar seleção de Atendente Responsável (Etapa 5)
 * Busca opções do campo ao invés de usuários
 */
async function showAtendenteSelect(
  interaction: StringSelectMenuInteraction,
  stateKey: string,
  issueTypeId: string
): Promise<void> {
  try {
    const jiraService = getJiraService();
    const atendentes = await jiraService.getAtendenteOptions(issueTypeId);

    // Adiciona opção "Nenhum" no início
    const options: StringSelectMenuOptionBuilder[] = [
      new StringSelectMenuOptionBuilder()
        .setLabel('Nenhum')
        .setDescription('Sem Atendente Responsável')
        .setValue(`${stateKey}:NONE:NONE`),
    ];

    // Adiciona opções de atendentes
    atendentes.slice(0, 24).forEach((opt) => {
      options.push(
        new StringSelectMenuOptionBuilder()
          .setLabel(opt.value.substring(0, 100))
          .setValue(`${stateKey}:${opt.id}:${encodeURIComponent(opt.value)}`)
      );
    });

    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId('atendente_select')
      .setPlaceholder('Selecione o Atendente Responsável')
      .addOptions(options);

    const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(selectMenu);

    await interaction.editReply({
      content: `**Etapa 5/5:** Selecione o Atendente Responsável:`,
      components: [row],
    });
  } catch (error) {
    console.error('Erro ao buscar atendentes:', error);
    await showResponsavelSelect(interaction, stateKey);
  }
}

/**
 * Handler para seleção de Atendente Responsável (Etapa 5)
 */
export async function handleAtendenteSelect(interaction: StringSelectMenuInteraction): Promise<void> {
  await interaction.deferUpdate();

  const [stateKey, optionId, optionValue] = interaction.values[0].split(':');

  const pendingIssue = getPendingIssue(stateKey);
  if (!pendingIssue) {
    await interaction.editReply({
      content: 'Sessão expirada. Por favor, use `/novo_chamado` novamente.',
      components: [],
    });
    return;
  }

  if (pendingIssue.userId !== interaction.user.id) {
    await interaction.followUp({
      content: 'Você não pode completar a criação de chamado de outra pessoa.',
      flags: ['Ephemeral' as const],
    });
    return;
  }

  // Armazena a seleção do atendente (pula se "Nenhum" selecionado)
  if (optionId !== 'NONE') {
    updatePendingIssue(stateKey, {
      atendente: { id: optionId, value: decodeURIComponent(optionValue) },
    });
  }

  // Cria o chamado diretamente (sem responsável)
  await createIssueDirectly(interaction, stateKey);
}

/**
 * Cria o chamado diretamente sem responsável
 */
async function createIssueDirectly(
  interaction: StringSelectMenuInteraction,
  stateKey: string
): Promise<void> {
  const pendingIssue = getPendingIssue(stateKey);
  if (!pendingIssue) {
    await interaction.editReply({
      content: 'Sessão expirada. Por favor, use `/criar chamado` novamente.',
      components: [],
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
      undefined, // sem responsável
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

/**
 * Helper para mostrar seleção final de Responsável (Etapa 6)
 * @deprecated Não mais utilizado - chamado é criado sem responsável
 */
async function showResponsavelSelect(
  interaction: StringSelectMenuInteraction,
  stateKey: string
): Promise<void> {
  const pendingIssue = getPendingIssue(stateKey);
  if (!pendingIssue) {
    await interaction.editReply({
      content: 'Sessão expirada. Por favor, use `/novo_chamado` novamente.',
      components: [],
    });
    return;
  }

  try {
    const jiraService = getJiraService();
    const users = await jiraService.getAssignableUsers();

    if (users.length === 0) {
      await interaction.editReply({
        content: 'Nenhum usuário atribuível encontrado no projeto Jira.',
        components: [],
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
      content: `**Etapa 6/6:** Título: **${pendingIssue.title}**\n\nSelecione um responsável:`,
      components: [row],
    });
  } catch (error) {
    console.error('Erro ao buscar usuários atribuíveis:', error);
    await interaction.editReply({
      content: `Falha ao buscar usuários atribuíveis: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
      components: [],
    });
  }
}
