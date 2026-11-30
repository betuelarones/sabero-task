import { readFileSync } from "node:fs";
import { runCompose } from "./compose.mjs";

const result = runCompose([
  "exec", "-T", "db", "sh", "-c", 'psql -X -v ON_ERROR_STOP=1 -U postgres -d "$POSTGRES_DB"',
], { input: readFileSync("database/tests/workspace_permissions.test.sql"), encoding: "utf8" });

if (result.error) throw result.error;
process.stdout.write(result.stdout);
process.stderr.write(result.stderr);
const plan = result.stdout.match(/^\s*1\.\.(\d+)\s*$/m);
const passed = [...result.stdout.matchAll(/^\s*ok \d+/gm)].length;
if (result.status !== 0 || !plan || Number(plan[1]) !== passed || /^\s*not ok/m.test(result.stdout)) {
  process.exitCode = 1;
}
