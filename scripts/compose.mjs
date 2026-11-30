import { spawnSync } from "node:child_process";

export function runCompose(args, options = {}) {
  const hasPlugin = spawnSync("docker", ["compose", "version"], { stdio: "ignore" }).status === 0;
  return hasPlugin
    ? spawnSync("docker", ["compose", ...args], options)
    : spawnSync("docker-compose", args, options);
}
