import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { build } from "tsup";

const rootDir = path.join(import.meta.dir, "..");
const distDir = path.join(rootDir, "dist");
const assetsDir = path.join(rootDir, "assets");
const distAssetsDir = path.join(distDir, "assets");

console.log("[build] Cleaning dist...");
rmSync(distDir, { recursive: true, force: true });
mkdirSync(distDir, { recursive: true });

console.log("[build] Bundling with tsup...");
await build({
  entry: [path.join(rootDir, "src", "index.ts")],
  outDir: distDir,
  format: ["esm"],
  target: "node18",
  platform: "node",
  clean: true,
  dts: false,
});

console.log("[build] Copying assets...");
if (existsSync(assetsDir)) {
  rmSync(distAssetsDir, { recursive: true, force: true });
  mkdirSync(distAssetsDir, { recursive: true });
  cpSync(assetsDir, distAssetsDir, { recursive: true });
}

console.log("[build] Done.");
