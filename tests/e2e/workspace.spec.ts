import { expect, test } from "@playwright/test";
import { queryAsDeveloper, signInThroughBrowser } from "./fixtures";

test("organiza tareas, crea varias con Enter y cambia su estado según el rol", async ({ browser, page, baseURL }) => {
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
  const newGroup = scrum.getByRole("dialog", { name: "Nuevo grupo" });
  for (const name of ["Sprint 1", "Semana del 30 de noviembre"]) {
    await scrum.getByRole("button", { name: "Nuevo grupo" }).click();
    await newGroup.getByLabel("Nombre del grupo").fill(name);
    await newGroup.getByRole("button", { name: "Crear grupo" }).click();
    await expect(newGroup).not.toBeVisible();
  }

  const sprint = scrum.locator("details.task-group").filter({ has: scrum.locator("summary").filter({ hasText: "Sprint 1" }) });
  const week = scrum.locator("details.task-group").filter({ has: scrum.locator("summary").filter({ hasText: "Semana del 30 de noviembre" }) });
  const ungrouped = scrum.locator("details.task-group").filter({ has: scrum.locator("summary").filter({ hasText: "Sin grupo" }) });
  const createTrigger = sprint.getByRole("button", { name: "Añadir tarea" });
  const newTask = sprint.getByRole("form", { name: "Añadir tarea" });
  const titleField = newTask.getByRole("textbox", { name: "Título" });
  await createTrigger.click();
  await expect(titleField).toBeFocused();
  await titleField.fill("Borrador descartado");
  await scrum.keyboard.press("Escape");
  await expect(newTask).not.toBeVisible();
  await expect(createTrigger).toBeFocused();
  await expect(scrum.getByRole("rowheader", { name: "Borrador descartado" })).toHaveCount(0);

  await createTrigger.click();
  await titleField.fill("   ");
  const descriptionField = newTask.getByRole("textbox", { name: "Descripción" });
  await descriptionField.fill("Revisión antes de publicar");
  await titleField.press("Enter");
  await expect(newTask.getByRole("alert")).toBeVisible();
  await expect(titleField).toHaveValue("   ");
  await expect(descriptionField).toHaveValue("Revisión antes de publicar");

  await newTask.getByRole("combobox", { name: "Responsable" }).selectOption({ label: "Diego Dev" });
  for (const title of ["Revisar entrega", "Preparar tablero"]) {
    await titleField.fill(title);
    await titleField.press("Enter");
    await expect(sprint.getByRole("rowheader", { name: title })).toBeVisible();
    await expect(titleField).toBeEmpty();
    await expect(titleField).toBeFocused();
  }
  await titleField.press("Escape");

  await expect(sprint.locator("summary .task-count")).toHaveText("2 tareas");
  await sprint.locator("summary").click();
  await expect(sprint.getByRole("button", { name: "Revisar entrega" })).not.toBeVisible();
  await sprint.locator("summary").press("Enter");
  await expect(sprint.getByRole("button", { name: "Revisar entrega" })).toBeVisible();

  const board = sprint.getByRole("row").filter({ has: scrum.getByRole("button", { name: "Preparar tablero" }) });
  await board.getByRole("button", { name: "Acciones de la tarea" }).click();
  await board.getByLabel("Mover a grupo").selectOption({ label: "Semana del 30 de noviembre" });
  await board.getByRole("button", { name: "Mover tarea" }).click();
  await expect(sprint.getByRole("button", { name: "Preparar tablero" })).toHaveCount(0);
  await expect(week.getByRole("button", { name: "Preparar tablero" })).toBeVisible();
  await expect(sprint.locator("summary .task-count")).toHaveText("1 tarea");
  await expect(week.locator("summary .task-count")).toHaveText("1 tarea");

  await scrum.getByRole("button", { name: "Nueva tarea" }).click();
  const standalone = scrum.getByRole("dialog", { name: "Nueva tarea" });
  await standalone.getByLabel("Título").fill("Tarea sin grupo");
  await standalone.getByRole("button", { name: "Crear tarea" }).click();
  await expect(ungrouped.getByRole("button", { name: "Tarea sin grupo" })).toBeVisible();

  await ungrouped.locator("summary").getByText("Sin grupo", { exact: true }).dblclick();
  const groupName = ungrouped.getByLabel("Nombre del grupo");
  await expect(groupName).toBeFocused();
  await expect(ungrouped.locator("summary")).toBeHidden();
  await groupName.fill("Por organizar");
  await ungrouped.getByLabel("Descripción del grupo").fill("Todos los apartados");
  await groupName.press("Enter");
  const renamed = scrum.locator("details.task-group").filter({ has: scrum.locator("summary").filter({ hasText: "Por organizar" }) });
  await expect(renamed.getByRole("button", { name: "Tarea sin grupo" })).toBeVisible();
  await scrum.reload();
  await expect(renamed.getByRole("button", { name: "Tarea sin grupo" })).toBeVisible();
  await expect(renamed.locator("summary").getByText("Todos los apartados")).toBeVisible();

  await renamed.locator("summary").getByText("Por organizar", { exact: true }).click();
  await expect(renamed).not.toHaveAttribute("open", "");
  await renamed.getByRole("button", { name: "Acciones de Por organizar" }).click();
  await renamed.getByRole("button", { name: "Editar", exact: true }).click();
  await expect(renamed.getByLabel("Descripción del grupo")).toHaveValue("Todos los apartados");
  await expect(renamed.getByRole("button", { name: "Tarea sin grupo" })).not.toBeVisible();
  await renamed.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(renamed).not.toHaveAttribute("open", "");

  await scrum.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await renamed.getByRole("button", { name: "Acciones de Por organizar" }).click();
  await renamed.getByRole("button", { name: "Copiar enlace a la sección" }).click();
  await expect(renamed.getByRole("status")).toHaveText("Enlace copiado.");
  const sectionLink = await scrum.evaluate(() => navigator.clipboard.readText());
  expect(sectionLink).toBe(new URL(`${tasksPath}#grupo-sin-grupo`, baseURL).href);
  await renamed.getByRole("button", { name: "Duplicar", exact: true }).click();
  const copy = scrum.locator("details.task-group").filter({
    has: scrum.locator("summary").getByText("Por organizar (copia)", { exact: true }),
  });
  await expect(copy.getByRole("button", { name: "Tarea sin grupo" })).toBeVisible();
  await expect(copy.locator("summary").getByText("Todos los apartados")).toBeVisible();
  await scrum.keyboard.press("Escape");

  const scrumRow = scrum.getByRole("row").filter({ hasText: "Revisar entrega" });
  await scrumRow.getByRole("button", { name: "Acciones de la tarea" }).click();
  await expect(scrumRow.getByLabel("Mover a grupo").getByRole("option", { name: "Por organizar", exact: true })).toHaveCount(1);
  await scrum.keyboard.press("Escape");
  await scrumRow.getByRole("button", { name: "Revisar entrega" }).click();
  const edit = scrum.getByRole("dialog", { name: "Revisar entrega" });
  await expect(edit.getByRole("textbox", { name: "Título" })).toHaveValue("Revisar entrega");
  await expect(edit.getByRole("textbox", { name: "Descripción" })).toHaveValue("Revisión antes de publicar");
  await edit.getByRole("textbox", { name: "Descripción" }).fill("Revisión actualizada");
  await edit.getByRole("button", { name: "Guardar tarea" }).click();
  await expect(edit).not.toBeVisible();
  await expect(sprint.getByRole("button", { name: "Revisar entrega" })).toBeVisible();

  await developer.reload();
  await developer.goto(sectionLink);
  await expect(developer.locator("details:target")).toHaveAttribute("id", "grupo-sin-grupo");
  await expect(developer.getByRole("button", { name: "Nueva tarea" })).toHaveCount(0);
  expect(await developer.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  expect(await developer.locator(".metric").evaluateAll((cards) => cards.every((card) => {
    const badge = card.querySelector(".status-indicator");
    return badge !== null && badge.getBoundingClientRect().right <= card.getBoundingClientRect().right;
  }))).toBe(true);
  const developerSprint = developer.locator("details.task-group").filter({ has: developer.locator("summary").filter({ hasText: "Sprint 1" }) });
  const first = developerSprint.getByRole("row").filter({ has: developer.getByRole("button", { name: "Revisar entrega" }) });
  const second = developer.getByRole("row").filter({ has: developer.getByRole("button", { name: "Preparar tablero" }) });
  await expect(second).toBeVisible();
  await expect(second.getByText("Pendiente", { exact: true })).toBeVisible();
  await expect(second.getByRole("button", { name: /^Cambiar estado/ })).toHaveCount(0);
  await expect(developer.getByRole("button", { name: "Nuevo grupo" })).toHaveCount(0);
  await expect(developer.getByRole("button", { name: "Añadir tarea" })).toHaveCount(0);
  const renamedHeading = developer.locator("summary").filter({ hasText: "Por organizar" });
  await renamedHeading.getByText("Por organizar", { exact: true }).dblclick();
  await expect(developer.getByLabel("Nombre del grupo")).toHaveCount(0);
  const status = first.getByRole("button", { name: /^Cambiar estado/ });
  const options = first.getByRole("group", { name: "Estados de la tarea" });
  await expect(status).toHaveAttribute("data-status", "pending");
  await status.press("Enter");
  const currentOption = options.getByRole("button", { name: "Pendiente", exact: true });
  await expect(currentOption).toBeFocused();
  await expect(currentOption).toHaveAttribute("aria-pressed", "true");
  await currentOption.press("ArrowDown");
  await expect(options.getByRole("button", { name: "En progreso", exact: true })).toBeFocused();
  await developer.keyboard.press("Escape");
  await expect(options).toBeHidden();
  await expect(status).toBeFocused();
  for (const [value, label] of [["in_progress", "En progreso"], ["completed", "Completada"], ["pending", "Pendiente"]]) {
    await status.click();
    await options.getByRole("button", { name: label, exact: true }).click();
    await expect(status).toHaveAttribute("data-status", value);
    await expect(options).toBeHidden();
    await expect(developer.getByRole("dialog")).toHaveCount(0);
  }
  await first.getByRole("button", { name: "Revisar entrega" }).click();
  const detail = developer.getByRole("dialog", { name: "Revisar entrega" });
  await expect(detail.getByText("Revisión actualizada")).toBeVisible();
  await detail.getByRole("button", { name: "Cerrar ventana" }).click();
  await developer.getByRole("link", { name: "Mis tareas" }).click();
  await expect(developer.getByRole("rowheader", { name: "Preparar tablero" })).toHaveCount(0);
  const myStatus = developer.getByRole("button", { name: /^Cambiar estado/ });
  await myStatus.click();
  await developer.getByRole("group", { name: "Estados de la tarea" })
    .getByRole("button", { name: "En progreso", exact: true }).click();
  await expect(developer.locator(".task-table .status-indicator")).toHaveAttribute("data-status", "in_progress");
  await developer.goto(otherPath);
  await expect(developer.getByRole("heading", { name: "Página no disponible" })).toBeVisible();
  await developer.goto("/admin");
  await expect(developer.getByRole("heading", { name: "Página no disponible" })).toBeVisible();

  const rows = await queryAsDeveloper<{ id: string; title: string }>(
    "select id, title from public.tasks where workspace_id = $1", [workspaceId],
  );
  expect(rows).toHaveLength(4);
  const ownId = rows.find((row) => row.title === "Revisar entrega")?.id;
  const otherId = rows.find((row) => row.title === "Preparar tablero")?.id;
  if (!ownId || !otherId) throw new Error("No se encontraron las tareas de prueba.");

  await expect(queryAsDeveloper("update public.tasks set title = $1 where id = $2", ["Cambio directo", ownId]))
    .rejects.toHaveProperty("code", "42501");
  await expect(queryAsDeveloper("select public.save_task($1, $2, target_task => $3)", [workspaceId, "Cambio", ownId]))
    .rejects.toHaveProperty("code", "42501");
  await expect(queryAsDeveloper("select public.change_task_status($1, $2, 'completed')", [workspaceId, otherId]))
    .rejects.toHaveProperty("code", "42501");
  await expect(queryAsDeveloper("select public.create_task_group($1, 'Grupo ajeno')", [workspaceId]))
    .rejects.toHaveProperty("code", "42501");
  await expect(queryAsDeveloper("select public.rename_task_group($1, null, 'Grupo ajeno')", [workspaceId]))
    .rejects.toHaveProperty("code", "42501");
  await expect(queryAsDeveloper("select public.update_task_group($1, null, 'Grupo ajeno', 'Descripción')", [workspaceId]))
    .rejects.toHaveProperty("code", "42501");
  await expect(queryAsDeveloper("select public.duplicate_task_group($1, null)", [workspaceId]))
    .rejects.toHaveProperty("code", "42501");
  await expect(queryAsDeveloper("select public.move_task($1, $2, null)", [workspaceId, ownId]))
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
