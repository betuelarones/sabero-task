import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const { packageManager } = JSON.parse(readFileSync("package.json", "utf8"));
const version = packageManager.split("@")[1];
const platform = "exe.linux-" + process.arch;
const lockfile = readFileSync("pnpm-lock.yaml", "utf8");
const entry = lockfile.indexOf("'@pnpm/" + platform + "@" + version + "':");
const integrity = entry < 0 ? undefined : lockfile.slice(entry, entry + 250).match(/integrity: sha512-([^}]+)/)?.[1];
if (!integrity) throw new Error("El binario de pnpm no está fijado en el lockfile.");

const response = await fetch("https://registry.npmjs.org/@pnpm/" + platform + "/-/" + platform + "-" + version + ".tgz");
if (!response.ok) throw new Error("No se pudo descargar pnpm: " + response.status);
const archive = Buffer.from(await response.arrayBuffer());
if (createHash("sha512").update(archive).digest("base64") !== integrity) {
  throw new Error("El binario de pnpm no coincide con su hash.");
}
writeFileSync("/tmp/pnpm.tgz", archive);
