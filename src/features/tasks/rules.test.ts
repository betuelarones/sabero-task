import { describe, expect, it } from "vitest";
import { canAssign, canChangeStatus, canTransition, type TaskStatus } from "./rules";

describe("task status", () => {
  const statuses = ["pending", "in_progress", "completed"] satisfies TaskStatus[];
  it.each(statuses)("allows every valid target from %s", (current) => {
    for (const next of statuses) expect(canTransition(current, next)).toBe(true);
    expect(canTransition(current, "archived")).toBe(false);
  });

  it("permits changes by a manager or the current assignee only", () => {
    expect(canChangeStatus(false, "developer", "developer")).toBe(true);
    expect(canChangeStatus(false, "developer", "other")).toBe(false);
    expect(canChangeStatus(false, "developer", null)).toBe(false);
    expect(canChangeStatus(true, "manager", "other")).toBe(true);
  });
});

describe("assignment", () => {
  it("accepts active workspace members and unassigned tasks", () => {
    expect(canAssign("current-member", ["current-member"])).toBe(true);
    expect(canAssign(null, [])).toBe(true);
    expect(canAssign("external-member", ["current-member"])).toBe(false);
  });

  it("retains a historical assignee when editing without reassigning", () => {
    expect(canAssign("former-member", [], "former-member")).toBe(true);
    expect(canAssign("former-member", [])).toBe(false);
  });
});
