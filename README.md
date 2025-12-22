# WaypointEmbedBot

A small Discord bot that turns JourneyMap waypoint share strings into clean embeds with rendered images.

This is not a plug-and-play SaaS thing. It’s a self-hosted bot meant to run on your own server.

## Prerequisites

You’ll need a Linux server with SSH access, Node.js or Bun, `fontconfig`, and at least one sans-serif font installed.

Ubuntu Server does not ship with fonts by default. Make sure at least one font is installed, otherwise text rendering will fail.

A minimal setup is `fonts-dejavu-core` or `fonts-liberation`. Alternatively, you can bundle a font with the bot and load it explicitly.

## Deployment

The deployment workflow consists of packaging the bot locally, copying the archive to the server, extracting it, setting environment variables, and starting the process.

### 1. Package locally

From the project root, run `./tools/package.sh`. This creates an archive in `out/` named:

```
waypointembedbot-<timestamp>-<hash>.tar.gz
```

### 2. Copy to the server

Copy the archive to your server. Adjust paths and user as needed:

```
rsync -azv --progress \
  out/waypointembedbot-<timestamp>-<hash>.tar.gz \
  <USER>@<IP_ADDR>:/opt/bots/waypointembedbot/
```

File ownership can be adjusted here or after extraction, depending on your setup.

### 3. Extract on the server

On the server:

```
cd /opt/bots/waypointembedbot

tar -xzf waypointembedbot-<timestamp>-<hash>.tar.gz
```

This creates a versioned directory matching the archive name.

### 4. Environment variables

Inside the extracted directory, create a `.env` file:

```
DISCORD_TOKEN=your_bot_token
DISCORD_CLIENT_ID=your_client_id
```

Optional:

```
LOG_LEVEL=info
```

### 5. Run the bot

Change into the extracted directory:

```
cd waypointembedbot-<timestamp>-<hash>
```

#### Using Bun

```
bun install --frozen-lockfile --production
bun run dist/index.js
```

#### Using Node.js

```
npm ci
node dist/index.js
```

## Expected output

On successful startup, you should see something like:

```
[dotenv@17.2.3] injecting env (2) from .env
[INF::index] Ready! Logged in as JourneyCord#7005
[INF::Command] Started refreshing 1 application (/) commands.
[INF::Command] Successfully reloaded 1 application (/) commands.
```

If the “Ready!” line does not appear, startup failed earlier in the process.

## Notes

Fonts are required on headless servers. Versioned deployments make rollbacks easier, so keeping older directories can be useful if disk space allows.

The bot is intended to run behind a process manager such as pm2 or systemd, but configuring that is left to your discretion.
