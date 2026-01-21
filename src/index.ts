import 'dotenv/config';
import {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  Events,
  Interaction,
} from 'discord.js';
import * as createIssueCommand from './commands/createissue';
import { handleModalSubmit } from './handlers/modalHandler';
import { handleAssigneeSelect } from './handlers/selectHandler';
import {
  handleProjetoSelect,
  handleObjetivoSelect,
  handleRoteiroSelect,
  handleAtendenteSelect,
} from './handlers/customFieldHandlers';
import { getJiraService } from './services/jira';

const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
const DISCORD_CLIENT_ID = process.env.DISCORD_CLIENT_ID;

if (!DISCORD_TOKEN || !DISCORD_CLIENT_ID) {
  console.error('Missing required Discord environment variables');
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

async function registerCommands(): Promise<void> {
  const rest = new REST({ version: '10' }).setToken(DISCORD_TOKEN!);

  const commands = [
    createIssueCommand.data.toJSON(),
  ];

  try {
    console.log('Cadastrando comandos slash...');
    await rest.put(Routes.applicationCommands(DISCORD_CLIENT_ID!), {
      body: commands,
    });
    console.log('Comandos slash registrados com sucesso');
  } catch (error) {
    console.error('Falha ao registrar comandos slash:', error);
    throw error;
  }
}

async function handleInteraction(interaction: Interaction): Promise<void> {
  try {
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === 'novo_chamado') {
        await createIssueCommand.execute(interaction);
      }
    } else if (interaction.isStringSelectMenu()) {
      if (interaction.customId === 'projeto_select') {
        await handleProjetoSelect(interaction);
      } else if (interaction.customId === 'objetivo_select') {
        await handleObjetivoSelect(interaction);
      } else if (interaction.customId === 'roteiro_select') {
        await handleRoteiroSelect(interaction);
      } else if (interaction.customId === 'atendente_select') {
        await handleAtendenteSelect(interaction);
      } else if (interaction.customId === 'responsavel_select') {
        await handleAssigneeSelect(interaction);
      }
    } else if (interaction.isModalSubmit()) {
      if (interaction.customId.startsWith('novo_chamado_modal:')) {
        await handleModalSubmit(interaction);
      }
    }
  } catch (error) {
    console.error('Erro ao processar interação:', error);

    const reply = {
      content: 'Ocorreu um erro ao processar sua solicitação.',
      flags: ['Ephemeral' as const],
    };

    if (interaction.isRepliable()) {
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(reply);
      } else {
        await interaction.reply(reply);
      }
    }
  }
}

client.once(Events.ClientReady, (readyClient) => {
  console.log(`Bot está pronto! Logado como ${readyClient.user.tag}`);
});

client.on(Events.InteractionCreate, handleInteraction);

async function main(): Promise<void> {
  // Testa conexão com o Jira
  try {
    const jiraService = getJiraService();
    const issueTypes = await jiraService.getIssueTypes();
    console.log(`Conectado ao projeto Jira: ${jiraService.getProjectKey()}`);
    console.log(`Tipos de chamados disponíveis: ${issueTypes.map((t) => t.name).join(', ')}`);
  } catch (error) {
    console.error('Falha ao conectar ao Jira:', error);
    process.exit(1);
  }

  await registerCommands();
  await client.login(DISCORD_TOKEN);
}

main().catch((error) => {
  console.error('Falha ao iniciar o bot:', error);
  process.exit(1);
});
