import { beforeEach, describe, expect, it, vi } from "vitest";
import { archiveTask, saveTask, updateTaskStatus } from "./actions";

const { requireWorkspace, findTask, rpc, listWorkspaceMembers } = vi.hoisted(() => ({
  requireWorkspace: vi.fn(), findTask: vi.fn(), rpc: vi.fn(), listWorkspaceMembers: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/features/workspaces/access", () => ({ requireWorkspace }));
vi.mock("./data", () => ({ findTask, listWorkspaceMembers }));

const workspaceId = "00000000-0000-0000-0000-000000000001";
const taskId = "00000000-0000-0000-0000-000000000002";

beforeEach(() => {
  vi.resetAllMocks();
  requireWorkspace.mockResolvedValue({ db: { rpc }, user: { id: "developer" }, canManageTasks: false });
});

describe("task server actions", () => {
  it("rejects editing and archiving by a developer before writing", async () => {
    expect(await saveTask(workspaceId, taskId, {}, new FormData())).toHaveProperty("error");
    expect(await archiveTask(workspaceId, taskId)).toHaveProperty("error");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("rejects changing another user's task", async () => {
    findTask.mockResolvedValue({ assignee_id: "other", status: "pending" });
    const form = new FormData();
    form.set("status", "completed");
    expect(await updateTaskStatus(workspaceId, taskId, {}, form)).toHaveProperty("error");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("rejects unavailable tasks and propagates workspace access denial", async () => {
    findTask.mockResolvedValue(null);
    expect(await updateTaskStatus(workspaceId, taskId, {}, new FormData())).toHaveProperty("error");
    requireWorkspace.mockRejectedValue(new Error("workspace unavailable"));
    await expect(updateTaskStatus(workspaceId, taskId, {}, new FormData())).rejects.toThrow("workspace unavailable");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("reopens an assigned task through the status-only operation", async () => {
    findTask.mockResolvedValue({ assignee_id: "developer", status: "completed" });
    rpc.mockResolvedValue({ error: null });
    const form = new FormData();
    form.set("status", "pending");
    form.set("title", "Ignored client field");
    expect(await updateTaskStatus(workspaceId, taskId, {}, form)).toHaveProperty("message");
    expect(rpc).toHaveBeenCalledExactlyOnceWith("change_task_status", {
      target_workspace: workspaceId, target_task: taskId, new_status: "pending",
    });
  });
});
