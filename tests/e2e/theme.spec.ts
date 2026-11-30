import { expect, test } from "@playwright/test";
import { signInThroughBrowser } from "./fixtures";

test("usa los colores y el logo del tema elegido y lo conserva al recargar", async ({ page }) => {
  await page.goto("/sign-in");
  await expect(page.getByRole("button", { name: /activar modo/i })).toHaveCount(0);
  await expect(page.getByRole("img", { name: "Sabero Tasks" })).toHaveAttribute("src", /saberotask\.png/);

  const password = page.getByLabel("Contraseña", { exact: true });
  await password.fill("contraseña para revisar");
  await expect(password).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Mostrar contraseña" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await expect(password).toHaveValue("contraseña para revisar");
  await page.getByRole("button", { name: "Ocultar contraseña" }).press("Enter");
  await expect(password).toHaveAttribute("type", "password");
  await expect(password).toHaveValue("contraseña para revisar");

  await signInThroughBrowser(page, "admin");
  const sidebar = page.getByRole("complementary");
  const profile = sidebar.getByRole("link", { name: "Mi perfil" });
  await expect(sidebar).toHaveCSS("background-color", "rgb(0, 17, 55)");
  await expect(profile).toHaveCSS("color", "rgb(244, 246, 250)");
  await expect(profile).toHaveCSS("background-color", "rgb(22, 52, 106)");
  await expect(sidebar.getByText("Espacios de trabajo", { exact: true })).toHaveCSS("color", "rgb(175, 197, 232)");
  const inactiveLink = sidebar.getByRole("link", { name: "Administración" });
  await inactiveLink.hover();
  await expect(inactiveLink).toHaveCSS("background-color", "rgb(12, 35, 80)");
  expect(await profile.evaluate((link) => getComputedStyle(link, "::before").backgroundColor)).toBe("rgb(134, 169, 255)");

  await sidebar.getByRole("button", { name: "Activar modo oscuro" }).click();
  await expect(sidebar).toHaveCSS("background-color", "rgb(8, 15, 32)");
  await expect(profile).toHaveCSS("color", "rgb(175, 197, 255)");
  await expect(profile).toHaveCSS("background-color", "rgb(27, 49, 92)");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(13, 21, 39)");
  await expect(page.getByRole("heading", { name: "Mi perfil" })).toHaveCSS("color", "rgb(244, 246, 250)");
  await expect(page.locator("section").filter({ has: page.getByRole("heading", { name: "Datos de la cuenta" }) }))
    .toHaveCSS("background-color", "rgb(19, 31, 53)");
  const logo = sidebar.getByRole("img", { name: "Sabero Tasks" });
  await expect(logo).toHaveAttribute("src", /saberodark\.png/);
  await expect(logo).toBeVisible();
  await logo.evaluate((image) => (image as HTMLImageElement).decode());

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await inactiveLink.click();
  const newWorkspace = page.getByRole("button", { name: "Nuevo espacio" });
  await expect(newWorkspace).toHaveCSS("background-color", "rgb(134, 169, 255)");
  await expect(newWorkspace).toHaveCSS("color", "rgb(8, 15, 32)");
  await newWorkspace.click();
  const dialog = page.getByRole("dialog", { name: "Crear espacio" });
  await expect(dialog).toHaveCSS("background-color", "rgb(19, 31, 53)");
  await expect(dialog.getByRole("textbox")).toHaveCSS("border-top-color", "rgb(51, 67, 95)");
  await page.keyboard.press("Escape");

  await sidebar.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("img", { name: "Sabero Tasks" })).toHaveAttribute("src", /saberodark\.png/);
  await expect(page.getByRole("button", { name: /activar modo/i })).toHaveCount(0);
  await signInThroughBrowser(page, "developer");
  await sidebar.getByRole("button", { name: "Activar modo claro" }).click();
  await page.reload();
  await expect(sidebar).toHaveCSS("background-color", "rgb(0, 17, 55)");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(244, 246, 250)");
  await expect(logo).toHaveAttribute("src", /saberotask\.png/);
});
