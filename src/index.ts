import { Client, Events, GatewayIntentBits, } from 'discord.js';
import { commands, deployCommands, registerCommands } from './Command';
import { waypointCommand } from './commands/waypoint';
import type { WaypointEmbedBotConfiguration } from './WaypointEmbedBotConfiguration';
import { createLogger } from './utils/logger';
import { config } from 'dotenv';

const logger = createLogger("index");

config({ quiet: true });

const configuration = {
    discordToken: process.env.DISCORD_TOKEN,
    discordClientId: process.env.DISCORD_CLIENT_ID
} as WaypointEmbedBotConfiguration;

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once(Events.ClientReady, (readyClient) => {
    logger.logInfo(`Ready! Logged in as ${readyClient.user.tag}`);

    commands.set("waypoint", waypointCommand);

    registerCommands(client);
    deployCommands(configuration);
});

client.login(configuration.discordToken);
