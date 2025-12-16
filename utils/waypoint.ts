import { createLogger } from "./logger";

export type DimensionKey = "minecraft:overworld" | "minecraft:the_nether" | "minecraft:the_end";

export interface Waypoint {
    name?: string;
    x: number;
    y: number;
    z: number;
    dimension: DimensionKey;
}

export const dimensionBackgrounds: Record<DimensionKey, string> = {
    "minecraft:overworld": "overworld_bg.png",
    "minecraft:the_nether": "nether_bg.png",
    "minecraft:the_end": "end_bg.png",
};

export const dimensionForegrounds: Record<DimensionKey, string> = {
    "minecraft:overworld": "overworld_fg.png",
    "minecraft:the_nether": "nether_fg.png",
    "minecraft:the_end": "end_fg.png",
};

const logger = createLogger("waypointUtils");

export function parseJourneymapShareString(shareString: string): Waypoint {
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

export function formatShareString(waypoint: Waypoint): string {
    const parts = [
        waypoint.name ? `name:"${waypoint.name}"` : undefined,
        `x:${waypoint.x}`,
        `y:${waypoint.y}`,
        `z:${waypoint.z}`,
        `dim:${waypoint.dimension}`,
    ].filter(Boolean) as string[];

    return `[${parts.join(", ")}]`;
}
