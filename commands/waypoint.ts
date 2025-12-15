import path from "node:path";
import { AttachmentBuilder, EmbedBuilder, SlashCommandBuilder, SlashCommandSubcommandBuilder, type ChatInputCommandInteraction } from "discord.js";
import type { Command } from "../Command";
import { createLogger } from "../utils/logger";

const logger = createLogger("waypointCommand");

type DimensionKey = "minecraft:overworld" | "minecraft:the_nether" | "minecraft:the_end";

interface Waypoint {
    name?: string;
    x: number;
    y: number;
    z: number;
    dimension: DimensionKey;
}

const dimensionBackgrounds: Record<DimensionKey, string> = {
    "minecraft:overworld": "overworld_bg.png",
    "minecraft:the_nether": "nether_bg.png",
    "minecraft:the_end": "end_bg.png",
};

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

function parseJourneymapShareString(shareString: string): Waypoint {
    const trimmed = shareString.trim();
    const body = trimmed.match(/^\[(.*)]$/)?.[1];

    if (!body) {
        throw new Error("Share string must be wrapped in '[' and ']'.");
    }

    const matches = body.matchAll(/\s*(\w+)\s*:\s*(?:"([^"]+)"|([-+]?\d+(?:\.\d+)?|[\w:.-]+))\s*/g);
    const parsed: Partial<Waypoint> = {};

    for (const match of matches) {
        const key = match[1]?.toLowerCase();
        const value = match[2] ?? match[3];

        if (!key || value === undefined) continue;

        switch (key) {
            case "name":
                parsed.name = value;
                break;
            case "x":
            case "y":
            case "z": {
                const numericValue = Number(value);

                if (Number.isNaN(numericValue)) {
                    throw new Error(`Coordinate '${key}' is not a number.`);
                }

                parsed[key] = numericValue;
                break;
            }
            case "dim":
                if (!Object.hasOwn(dimensionBackgrounds, value)) {
                    throw new Error(`Unknown dimension '${value}'.`);
                }

                parsed.dimension = value as DimensionKey;
                break;
            default:
                logger.logDebug(`Ignoring unknown key '${key}' in JourneyMap string.`);
        }
    }

    if (parsed.x === undefined || parsed.y === undefined || parsed.z === undefined || parsed.dimension === undefined) {
        throw new Error("Share string must include x, y, z, and dim.");
    }

    return parsed as Waypoint;
}

function formatShareString(waypoint: Waypoint): string {
    const parts = [
        waypoint.name ? `name:"${waypoint.name}"` : undefined,
        `x:${waypoint.x}`,
        `y:${waypoint.y}`,
        `z:${waypoint.z}`,
        `dim:${waypoint.dimension}`,
    ].filter(Boolean) as string[];

    return `[${parts.join(", ")}]`;
}

function getBackgroundAttachment(dimension: DimensionKey): { attachment: AttachmentBuilder; filename: string; } {
    const filename = dimensionBackgrounds[dimension];
    const backgroundPath = path.join(process.cwd(), "assets", filename);

    return {
        attachment: new AttachmentBuilder(backgroundPath).setName(filename),
        filename,
    };
}

function buildWaypointResponse(waypoint: Waypoint) {
    const { attachment, filename } = getBackgroundAttachment(waypoint.dimension);
    const embed = new EmbedBuilder()
        .setTitle(waypoint.name ?? "Waypoint")
        .setDescription([
            `Coordinates: x:${waypoint.x}, y:${waypoint.y}, z:${waypoint.z}`,
            `Dimension: ${waypoint.dimension}`,
            `Share: ${formatShareString(waypoint)}`,
        ].join("\n"))
        .setImage(`attachment://${filename}`);

    return {
        embeds: [embed],
        files: [attachment],
    };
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

            await interaction.reply(buildWaypointResponse(waypoint));
        } catch (error) {
            logger.logWarn("Unable to build waypoint response.", error);

            await interaction.reply({
                content: "I couldn't understand that waypoint. Please use a JourneyMap share string like `[x:26, y:76, z:-34, dim:minecraft:overworld]` or fill in the manual fields.",
                ephemeral: true,
            });
        }
    }
};
