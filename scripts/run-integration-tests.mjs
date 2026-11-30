import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { runCompose } from "./compose.mjs";

const isSessionTest = process.argv[2] === "session";
const port = isSessionTest ? "56333" : "55333";
const appPort = isSessionTest ? "3401" : "3400";
const baseURL = "http://127.0.0.1:" + appPort;
const project = "sabero-test-" + randomBytes(4).toString("hex");

const env = {
  ...process.env,
  DB_NAME: "sabero_tasks",
  POSTGRES_PASSWORD: randomBytes(24).toString("hex"),
  DB_PASSWORD: randomBytes(24).toString("hex"),
  DB_PORT: port,
  APP_PORT: appPort,
  SEED_DEMO: "true",
  SESSION_MAX_SECONDS: isSessionTest ? "40" : "28800",
  SESSION_IDLE_SECONDS: isSessionTest ? "15" : "1800",
};

function compose(args) {
  const result = runCompose(["-p", project, "--env-file", ".env.example", ...args], {
    env, stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Falló Docker Compose para el entorno de pruebas ${project}.`);
}

async function waitForApp() {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const response = await fetch(baseURL + "/sign-in", { signal: AbortSignal.timeout(1000) }).catch(() => null);
    if (response?.ok) return;
    await delay(1000);
  }
  throw new Error("La aplicación de pruebas no respondió.");
}

try {
  compose(["up", "-d", "--build", "app"]);
  await waitForApp();

  const test = spawnSync(process.execPath, [
    resolve("node_modules/@playwright/test/cli.js"), "test", ...(isSessionTest ? ["session.spec.ts"] : ["workspace.spec.ts", "theme.spec.ts"]),
  ], {
    env: {
      ...env,
      DB_HOST: "127.0.0.1",
      DB_USER: "sabero_app",
      SABERO_TEST_BASE_URL: baseURL,
      SABERO_SESSION_TEST: isSessionTest ? "1" : "0",
    },
    stdio: "inherit",
  });
  if (test.error) throw test.error;
  process.exitCode = test.status ?? 1;
} finally {
  compose(["down", "--volumes"]);
}
