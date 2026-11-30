import { Client, type QueryResultRow } from "pg";
import { expect, type Page } from "@playwright/test";

export const password = "Sabero-test-local-2026!";
export type TestAccount = "admin" | "scrum" | "developer" | "outsider";
export const email = (account: TestAccount) => `qa-${account}@example.test`;

export async function signInThroughBrowser(page: Page, account: TestAccount) {
  await page.goto("/sign-in");
  await page.getByLabel("Correo electrónico").fill(email(account));
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page).toHaveURL(/\/profile$/);
}

export async function queryAsDeveloper<Row extends QueryResultRow>(statement: string, parameters: unknown[] = []) {
  const client = new Client({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  });
  await client.connect();
  try {
    await client.query("begin");
    await client.query("set local role authenticated");
    await client.query("select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000003', true)");
    const { rows } = await client.query<Row>(statement, parameters);
    return rows;
  } finally {
    await client.end();
  }
}
