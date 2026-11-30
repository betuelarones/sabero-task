import { setTimeout as delay } from "node:timers/promises";
import { expect, test } from "@playwright/test";

import { signInThroughBrowser } from "./fixtures";

test.beforeEach(() => {
  test.skip(process.env.SABERO_SESSION_TEST !== "1", "Requiere el entorno con límites de sesión reducidos.");
});

test("vence sin solicitudes y el servidor vuelve al acceso", async ({ page }) => {
  await signInThroughBrowser(page, "admin");
  await expect(page.getByRole("heading", { name: "Mi perfil" })).toBeVisible();
  await delay(17_000);
  await page.goto("/profile");
  await expect(page).toHaveURL(/\/sign-in$/);
});

test("vence al llegar al límite total aunque siga habiendo solicitudes", async ({ page }) => {
  await signInThroughBrowser(page, "admin");

  // Keep a copy of the cookie so the total limit is also exercised on the server.
  const cookie = (await page.context().cookies()).find(({ name }) => name === "sabero-local-session");
  if (!cookie) throw new Error("Falta la cookie de sesión de prueba.");

  for (let interval = 0; interval < 6; interval += 1) {
    await delay(5_000);
    await page.reload();
    await expect(page.getByRole("heading", { name: "Mi perfil" })).toBeVisible();
  }
  await delay(11_000);
  await page.context().addCookies([{ ...cookie, expires: -1 }]);
  await page.goto("/profile");
  await expect(page).toHaveURL(/\/sign-in$/);
});
