import fs from "node:fs";
import path from "node:path";
import { AttachmentBuilder, EmbedBuilder } from "discord.js";
import sharp from "sharp";
import { createLogger } from "./logger";
import { dimensionBackgrounds, dimensionForegrounds, formatShareString, type Waypoint } from "./waypoint";

const logger = createLogger("waypointRenderer");
const overlayTexture = "overlay.png";
const assetsDir = path.join(process.cwd(), "dist/assets");

function escapeSvg(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

function createWaypointSvg(waypoint: Waypoint, width: number, height: number): string {
    const title = escapeSvg(waypoint.name ?? "Waypoint");
    const coords = escapeSvg(`x:${waypoint.x}, y:${waypoint.y}, z:${waypoint.z}`);

    return `
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <style>
    .title { font: 900 140px '', sans-serif; fill: #ffffff; }
    .coords { font: 600 90px '', sans-serif; fill: #e0e0e0; }
    .shadow { paint-order: stroke fill; stroke: rgba(0,0,0,0.35); stroke-width: 12px; }
  </style>
  <g text-anchor="middle">
    <text class="title shadow" x="50%" y="${height / 2 - 70}" dominant-baseline="middle">${title}</text>
    <text class="title" x="50%" y="${height / 2 - 70}" dominant-baseline="middle">${title}</text>
    <text class="coords shadow" x="50%" y="${height / 2 + 80}" dominant-baseline="middle">${coords}</text>
    <text class="coords" x="50%" y="${height / 2 + 80}" dominant-baseline="middle">${coords}</text>
  </g>
</svg>
`;
}

function filenameFromName(name?: string): string {
    return `${(name ?? "waypoint").replace(/\s+/g, "_") || "waypoint"}.png`;
}

export async function buildWaypointImage(waypoint: Waypoint): Promise<{ attachment: AttachmentBuilder; name: string; }> {
    const backgroundFilename = dimensionBackgrounds[waypoint.dimension];
    const backgroundPath = path.join(assetsDir, backgroundFilename);
    const foregroundFilename = dimensionForegrounds[waypoint.dimension];
    const overlayPath = path.join(assetsDir, foregroundFilename);

    let background;
    try {
        background = sharp(backgroundPath);
    } catch (e) {
        logger.logError(`Background texture not found. Looked at ${backgroundPath}`);
        throw e;
    }
    const metadata = await background.metadata();
    const width = metadata.width ?? 3840;
    const height = metadata.height ?? 2160;

    const composites: sharp.OverlayOptions[] = [];

    composites.push({
        input: Buffer.from(createWaypointSvg(waypoint, width, height)),
        top: 0,
        left: 0,
    });

    if (fs.existsSync(overlayPath)) {
        composites.push({
            input: overlayPath,
            tile: true,
        });
    } else {
        logger.logWarn("Overlay texture not found; continuing without overlay.");
    }

    const rendered = await background
        .composite(composites)
        .png()
        .toBuffer();

    const attachmentName = filenameFromName(waypoint.name);
    const attachment = new AttachmentBuilder(rendered, { name: attachmentName });

    return { attachment, name: attachmentName };
}

export async function buildWaypointResponse(waypoint: Waypoint) {
    const image = await buildWaypointImage(waypoint);
    const embed = new EmbedBuilder()
        .setTitle(waypoint.name ?? "Waypoint")
        .setDescription([
            `Coordinates: x:${waypoint.x}, y:${waypoint.y}, z:${waypoint.z}`,
            `Dimension: ${waypoint.dimension}`,
            `Share: ${formatShareString(waypoint)}`,
        ].join("\n"))
        .setImage(`attachment://${image.name}`);

    return {
        embeds: [embed],
        files: [image.attachment],
    };
}
