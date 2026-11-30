import { expect, test } from "@playwright/test";
import { queryAsDeveloper, signInThroughBrowser } from "./fixtures";

test("crea un espacio y una tarea en modales, y completa el flujo de permisos", async ({ browser, page, baseURL }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/sign-in$/);

  await signInThroughBrowser(page, "admin");
  const profile = await page.goto("/profile");
  expect(profile?.headers()["cache-control"]).toContain("no-store");
  await expect(page.getByText("qa-admin@example.test")).toBeVisible();
  await page.getByLabel("Nombre", { exact: true }).fill("Ana Sabero");
  await page.getByRole("button", { name: "Guardar nombre" }).click();
  await expect(page.getByText("Nombre actualizado.")).toBeVisible();

  await page.getByRole("link", { name: "Administración" }).click();
  await page.getByRole("button", { name: "Nuevo espacio" }).click();
  const newWorkspace = page.getByRole("dialog", { name: "Crear espacio" });
  await newWorkspace.getByLabel("Nombre del espacio").fill("Equipo Alfa");
  await newWorkspace.getByRole("button", { name: "Crear espacio" }).click();
  const codeField = newWorkspace.getByLabel("Código de invitación");
  await expect(codeField).toBeVisible();
  const code = await codeField.inputValue();
  await newWorkspace.getByRole("button", { name: "Listo" }).click();
  await expect(newWorkspace).not.toBeVisible();

  const workspace = page.getByRole("article").filter({ hasText: "Equipo Alfa" });
  await workspace.getByRole("button", { name: "Gestionar integrantes" }).click();
  const membership = page.getByRole("dialog", { name: "Gestionar integrantes" });
  await membership.getByRole("combobox", { name: "Integrante", exact: true }).selectOption({ label: "Sara Scrum" });
  await membership.getByRole("combobox", { name: "Rol en el espacio" }).selectOption("scrum_master");
  await membership.getByRole("button", { name: "Guardar membresía" }).click();
  await expect(membership).not.toBeVisible();
  await expect(workspace.getByText("Sara Scrum")).toBeVisible();
  await expect(workspace.getByText("Scrum Master")).toBeVisible();

  const tasksPath = await workspace.getByRole("link", { name: "Equipo Alfa" }).getAttribute("href");
  if (!tasksPath) throw new Error("Falta el enlace del espacio.");
  const workspaceId = tasksPath.split("/")[2];

  await page.getByRole("button", { name: "Nuevo espacio" }).click();
  await newWorkspace.getByLabel("Nombre del espacio").fill("Equipo Beta");
  await newWorkspace.getByRole("button", { name: "Crear espacio" }).click();
  await newWorkspace.getByRole("button", { name: "Listo" }).click();
  const beta = page.getByRole("article").getByRole("link", { name: "Equipo Beta" });
  const otherPath = await beta.getAttribute("href");
  if (!otherPath) throw new Error("Falta el enlace del segundo espacio.");

  const outsider = page.getByRole("listitem").filter({ hasText: "Olga Externa" });
  await outsider.getByRole("button", { name: "Cambiar rol" }).click();
  const globalRole = page.getByRole("dialog", { name: "Cambiar rol global" });
  await globalRole.getByRole("combobox", { name: "Rol global" }).selectOption("super_admin");
  await globalRole.getByRole("button", { name: "Guardar rol global" }).click();
  await expect(globalRole).not.toBeVisible();
  await expect(outsider.getByText("Super Admin", { exact: true })).toBeVisible();

  const developer = await browser.newPage({ baseURL, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await signInThroughBrowser(developer, "developer");
  await developer.getByRole("navigation", { name: "Navegación principal" }).getByRole("link", { name: "Unirme a un espacio" }).click();
  await developer.getByLabel("Código de invitación").fill("incorrecto");
  await developer.getByRole("button", { name: "Unirme", exact: true }).click();
  await expect(developer.getByRole("alert").filter({ hasText: "No se pudo usar el código de invitación." }))
    .toHaveText("No se pudo usar el código de invitación.");
  await developer.getByLabel("Código de invitación").fill(code);
  await developer.getByRole("button", { name: "Unirme", exact: true }).click();
  await expect(developer).toHaveURL(new RegExp(`${tasksPath}$`));

  const scrum = await browser.newPage({ baseURL });
  await signInThroughBrowser(scrum, "scrum");
  await scrum.goto(tasksPath);
  const createTrigger = scrum.getByRole("button", { name: "Nueva tarea" });
  const newTask = scrum.getByRole("dialog", { name: "Nueva tarea" });
  await createTrigger.click();
  await newTask.getByRole("textbox", { name: "Título" }).fill("Borrador descartado");
  await scrum.keyboard.press("Escape");
  await expect(newTask).not.toBeVisible();
  await expect(createTrigger).toBeFocused();
  await expect(scrum.getByRole("rowheader", { name: "Borrador descartado" })).toHaveCount(0);

  for (const [title, assignee] of [["Revisar entrega", "Diego Dev"], ["Preparar tablero", "Sara Scrum"]]) {
    await createTrigger.click();
    await expect(newTask.getByRole("textbox", { name: "Título" })).toBeEmpty();
    await newTask.getByRole("textbox", { name: "Título" }).fill(title);
    await newTask.getByRole("combobox", { name: "Responsable" }).selectOption({ label: assignee });
    await newTask.getByRole("button", { name: "Crear tarea" }).click();
    await expect(newTask).not.toBeVisible();
    await expect(scrum.getByRole("rowheader", { name: title })).toBeVisible();
  }

  const scrumRow = scrum.getByRole("row").filter({ hasText: "Revisar entrega" });
  await scrumRow.getByRole("button", { name: "Editar tarea" }).click();
  const edit = scrum.getByRole("dialog", { name: "Editar tarea" });
  await expect(edit.getByRole("textbox", { name: "Título" })).toHaveValue("Revisar entrega");
  await edit.getByRole("textbox", { name: "Descripción" }).fill("Revisión antes de publicar");
  await edit.getByRole("button", { name: "Guardar tarea" }).click();
  await expect(edit).not.toBeVisible();
  await expect(scrumRow.getByText("Revisión antes de publicar")).toBeVisible();

  await developer.reload();
  await expect(developer.getByRole("button", { name: "Nueva tarea" })).toHaveCount(0);
  expect(await developer.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  expect(await developer.locator(".metric").evaluateAll((cards) => cards.every((card) => {
    const badge = card.querySelector(".status-indicator");
    return badge !== null && badge.getBoundingClientRect().right <= card.getBoundingClientRect().right;
  }))).toBe(true);
  const first = developer.getByRole("row").filter({ hasText: "Revisar entrega" });
  const second = developer.getByRole("row").filter({ hasText: "Preparar tablero" });
  await expect(second).toBeVisible();
  await expect(second.getByRole("button", { name: "Cambiar estado" })).toHaveCount(0);
  await expect(first.getByRole("button", { name: "Editar tarea" })).toHaveCount(0);
  for (const [value, label] of [["in_progress", "En progreso"], ["completed", "Completada"], ["pending", "Pendiente"]]) {
    await first.getByRole("button", { name: "Cambiar estado" }).click();
    const status = developer.getByRole("dialog", { name: "Cambiar estado" });
    await status.getByRole("combobox", { name: "Estado" }).selectOption(value);
    await status.getByRole("button", { name: "Guardar estado" }).click();
    await expect(status).not.toBeVisible();
    await expect(first.locator(".status-indicator")).toHaveText(label);
  }
  await developer.getByRole("link", { name: "Mis tareas" }).click();
  await expect(developer.getByRole("rowheader", { name: "Preparar tablero" })).toHaveCount(0);
  await developer.goto(otherPath);
  await expect(developer.getByRole("heading", { name: "Página no disponible" })).toBeVisible();
  await developer.goto("/admin");
  await expect(developer.getByRole("heading", { name: "Página no disponible" })).toBeVisible();

  const rows = await queryAsDeveloper<{ id: string; title: string }>(
    "select id, title from public.tasks where workspace_id = $1", [workspaceId],
  );
  expect(rows).toHaveLength(2);
  const ownId = rows.find((row) => row.title === "Revisar entrega")?.id;
  const otherId = rows.find((row) => row.title === "Preparar tablero")?.id;
  if (!ownId || !otherId) throw new Error("No se encontraron las tareas de prueba.");

  await expect(queryAsDeveloper("update public.tasks set title = $1 where id = $2", ["Cambio directo", ownId]))
    .rejects.toHaveProperty("code", "42501");
  await expect(queryAsDeveloper("select public.save_task($1, $2, target_task => $3)", [workspaceId, "Cambio", ownId]))
    .rejects.toHaveProperty("code", "42501");
  await expect(queryAsDeveloper("select public.change_task_status($1, $2, 'completed')", [workspaceId, otherId]))
    .rejects.toHaveProperty("code", "42501");

  const archived = scrum.getByRole("row").filter({ hasText: "Preparar tablero" });
  await archived.getByRole("button", { name: "Dar de baja tarea" }).click();
  await scrum.getByRole("dialog", { name: "Dar de baja tarea" }).getByRole("button", { name: "Confirmar baja de la tarea" }).click();
  await expect(archived).toHaveCount(0);
  expect(await queryAsDeveloper("select id from public.tasks where id = $1", [otherId])).toHaveLength(0);
  await expect(queryAsDeveloper("select public.change_task_status($1, $2, 'completed')", [workspaceId, otherId]))
    .rejects.toHaveProperty("code", "42501");

  await page.reload();
  await workspace.getByRole("button", { name: "Dar de baja espacio" }).click();
  await page.getByRole("dialog", { name: "Dar de baja espacio" }).getByRole("button", { name: "Confirmar baja del espacio" }).click();
  await expect(workspace).toHaveCount(0);
  await developer.goto(tasksPath);
  await expect(developer.getByRole("heading", { name: "Página no disponible" })).toBeVisible();
  expect(await queryAsDeveloper("select id from public.tasks where id = $1", [ownId])).toHaveLength(0);

  await developer.goto("/profile");
  await developer.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(developer).toHaveURL(/\/sign-in$/);
  await developer.goto("/profile");
  await expect(developer).toHaveURL(/\/sign-in$/);
});
