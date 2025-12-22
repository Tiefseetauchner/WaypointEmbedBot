import { ChatInputCommandInteraction, Collection, CommandInteraction, Events, MessageFlags, REST, Routes, SharedSlashCommand, type CacheType, type Client, type SlashCommandBuilder } from "discord.js";
import type { WaypointEmbedBotConfiguration } from "./WaypointEmbedBotConfiguration";
import { createLogger } from "./utils/logger";

const logger = createLogger("Command");

export interface Command {
    data: SharedSlashCommand,
    execute: (interaction: ChatInputCommandInteraction) => Promise<void>,
}

export const commands = new Collection<string, Command>();

export async function registerCommands(client: Client): Promise<void> {
    client.on(Events.InteractionCreate, async (interaction) => {
        if (!interaction.isChatInputCommand()) return;
        const command = commands.get(interaction.commandName);

        if (!command) {
            console.error(`No command matching ${interaction.commandName} was found.`);
            return;
        }

        try {
            logger.logDebug(`User '${interaction.user.username}' executed chat command '${interaction.commandName} with Id '${interaction.id}.`);

            await command.execute(interaction);

            logger.logDebug(`Command ${interaction.id} finished successfully.`);
        } catch (error) {
            logger.logError(error);

            if (interaction.replied || interaction.deferred) {
                await interaction.followUp({
                    content: 'There was an error while executing this command!',
                    flags: MessageFlags.Ephemeral,
                });
            } else {
                await interaction.reply({
                    content: 'There was an error while executing this command!',
                    flags: MessageFlags.Ephemeral,
                });
            }
        }
    });
};

export async function deployCommands(config: WaypointEmbedBotConfiguration): Promise<void> {
    const commandList = commands.map((c) => c.data.toJSON());

    const rest = new REST().setToken(config.discordToken!);

    try {
        logger.logInfo(`Started refreshing ${commandList.length} application (/) commands.`);

        const data = await rest.put(Routes.applicationCommands(config.discordClientId!), { body: commandList }) as [];

        logger.logInfo(`Successfully reloaded ${data.length} application (/) commands.`);
    } catch (error) {
        console.error(error);
    }

}