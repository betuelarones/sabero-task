import "server-only";
import { escapeIdentifier, Pool, type QueryResultRow } from "pg";
import type { Database } from "./database.types";

let pool: Pool | undefined;

export function getDatabasePool() {
  return pool ??= new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 5432),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    connectionTimeoutMillis: 5_000,
    max: 10,
  });
}

type Functions = Database["public"]["Functions"];
type FunctionName = keyof Functions;
const tableFunctions: ReadonlySet<FunctionName> = new Set([
  "create_workspace", "list_workspace_members", "list_workspace_tasks",
]);

export function databaseForUser(userId: string) {
  async function query<Row extends QueryResultRow>(statement: string, values: unknown[] = []) {
    const connection = await getDatabasePool().connect();
    try {
      await connection.query("begin");
      await connection.query("set local role authenticated");
      await connection.query("select set_config('request.jwt.claim.sub', $1, true)", [userId]);
      const { rows } = await connection.query<Row>(statement, values);
      await connection.query("commit");
      return rows;
    } catch (error) {
      await connection.query("rollback").catch(() => undefined);
      throw error;
    } finally {
      connection.release();
    }
  }

  async function rpc<Name extends FunctionName>(name: Name, args: Functions[Name]["Args"]) {
    const parameters = Object.entries(args);
    const placeholders = parameters.map(([key], index) => escapeIdentifier(key) + " => $" + (index + 1));
    const call = "public." + escapeIdentifier(name) + "(" + placeholders.join(", ") + ")";
    try {
      const values = parameters.map(([, value]) => value);
      const rows = tableFunctions.has(name)
        ? await query("select * from " + call, values)
        : (await query<{ value: unknown }>("select " + call + " as value", values))[0]?.value;
      return { data: rows as Functions[Name]["Returns"], error: null };
    } catch (error) {
      return { data: null, error };
    }
  }

  return { query, rpc };
}

export type AppDatabase = ReturnType<typeof databaseForUser>;
