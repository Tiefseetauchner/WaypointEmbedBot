import { SlashCommandBuilder, SlashCommandSubcommandBuilder, type ChatInputCommandInteraction } from "discord.js";
import type { Command } from "../Command";
import { createLogger } from "../utils/logger";
import { buildWaypointResponse } from "../utils/waypointRenderer";
import { formatShareString, parseJourneymapShareString, type DimensionKey, type Waypoint } from "../utils/waypoint";

const logger = createLogger("waypointCommand");

function createWaypointCommand() {
    return new SlashCommandBuilder()
        .setName("waypoint")
        .setDescription("Make a pretty Waypoint!")
        .addSubcommand(
            new SlashCommandSubcommandBuilder()
                .setName("journeymap")
                .setDescription("Parses a JourneyMap Share String.")
                .addStringOption(option => option.setRequired(true).setName("waypoint").setDescription("Waypoint Share String")))
        .addSubcommand(
            new SlashCommandSubcommandBuilder()
                .setName("manual")
                .setDescription("Uses manual coordinates and dimension")
                .addNumberOption(option => option.setRequired(true).setName("x").setDescription("X-coordinate of the waypoint."))
                .addNumberOption(option => option.setRequired(true).setName("y").setDescription("Y-coordinate of the waypoint."))
                .addNumberOption(option => option.setRequired(true).setName("z").setDescription("Z-coordinate of the waypoint."))
                .addStringOption(option => option
                    .setName("dimension")
                    .setDescription("Dimension in which the waypoint is located.")
                    .setChoices(
                        { name: "Overworld", value: "minecraft:overworld" },
                        { name: "Nether", value: "minecraft:the_nether" },
                        { name: "End", value: "minecraft:the_end" },
                    )
                    .setRequired(true))
                .addStringOption(option => option.setName("name").setDescription("Optional waypoint name.")));
}

function handleJourneymap(interaction: ChatInputCommandInteraction): Waypoint {
    const shareString = interaction.options.getString("waypoint", true);

    return parseJourneymapShareString(shareString);
}

function handleManual(interaction: ChatInputCommandInteraction): Waypoint {
    const x = interaction.options.getNumber("x", true);
    const y = interaction.options.getNumber("y", true);
    const z = interaction.options.getNumber("z", true);
    const dimension = (interaction.options.getString("dimension", true) ?? "minecraft:overworld") as DimensionKey;
    const name = interaction.options.getString("name") ?? undefined;

    return { x, y, z, dimension, name };
}

export const waypointCommand: Command = {
    data: createWaypointCommand(),
    execute: async (interaction) => {
        try {
            const subcommand = interaction.options.getSubcommand();
            const waypoint = subcommand === "journeymap"
                ? handleJourneymap(interaction)
                : handleManual(interaction);

            logger.logDebug(`Generated waypoint for '${interaction.user.username}': ${formatShareString(waypoint)}`);

            await interaction.reply(await buildWaypointResponse(waypoint));
        } catch (error) {
            logger.logWarn("Unable to build waypoint response.", error);

            await interaction.reply({
                content: "I couldn't understand that waypoint. Please use a JourneyMap share string like `[x:26, y:76, z:-34, dim:minecraft:overworld]` or fill in the manual fields.",
                ephemeral: true,
            });
        }
    }
};
