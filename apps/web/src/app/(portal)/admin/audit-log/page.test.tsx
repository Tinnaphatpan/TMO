import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const get = vi.fn();
vi.mock("@/lib/api-client", async (orig) => ({
  ...(await orig<typeof import("@/lib/api-client")>()),
  api: {
    get: (...a: unknown[]) => get(...a),
  },
}));

import AdminAuditLogPage from "./page";

const SAMPLE_PAGE = {
  total: 2,
  actors: [
    {
      userId: "u-admin",
      username: "admin",
      displayName: "ดร.วิชัย",
      role: "ADMIN" as const,
      totalCount: 1,
      scoringCount: 1,
      queueCount: 0,
      approvalCount: 0,
      identityCount: 0,
      sensitiveCount: 1,
      latestAction: "ADMIN_SCORE_OVERRIDE",
      latestAt: "2026-11-30T08:40:00Z",
    },
    {
      userId: "u-c1",
      username: "committee1",
      displayName: "ผศ.สมชาย",
      role: "COMMITTEE" as const,
      totalCount: 1,
      scoringCount: 1,
      queueCount: 0,
      approvalCount: 0,
      identityCount: 0,
      sensitiveCount: 0,
      latestAction: "SCORE_CREATED",
      latestAt: "2026-11-30T08:15:00Z",
    },
  ],
  items: [
    {
      id: "log-1",
      action: "ADMIN_SCORE_OVERRIDE",
      category: "SCORING" as const,
      severity: "CRITICAL" as const,
      entityType: "Score",
      entityId: "s-1",
      changes: [{ fieldName: "value", oldValue: "7.50", newValue: "8.50" }],
      performedBy: "u-admin",
      performedByUsername: "admin",
      performedByDisplayName: "ดร.วิชัย",
      performedByRole: "ADMIN" as const,
      createdAt: "2026-11-30T08:40:00Z",
      studentName: "นายธนภัทร",
      studentCode: "1KMUTNB",
      schoolName: "มจพ.",
      schoolCode: "KMUTNB",
      problemNumber: 2,
      targetUserName: null,
      reason: "มติที่ประชุมกรรมการกลาง",
    },
    {
      id: "log-2",
      action: "SCORE_CREATED",
      category: "SCORING" as const,
      severity: "INFO" as const,
      entityType: "Score",
      entityId: "s-2",
      changes: [{ fieldName: "value", oldValue: null, newValue: "9.00" }],
      performedBy: "u-c1",
      performedByUsername: "committee1",
      performedByDisplayName: "ผศ.สมชาย",
      performedByRole: "COMMITTEE" as const,
      createdAt: "2026-11-30T08:15:00Z",
      studentName: "น.ส.พิมพ์ชนก",
      studentCode: "2KMUTNB",
      schoolName: "มจพ.",
      schoolCode: "KMUTNB",
      problemNumber: 1,
      targetUserName: null,
      reason: null,
    },
  ],
};

beforeEach(() => {
  get.mockReset();
  get.mockResolvedValue({ data: SAMPLE_PAGE });
});

describe("AdminAuditLogPage", () => {
  it("renders actor identities and before/after values in the event table", async () => {
    render(<AdminAuditLogPage />);

    expect(await screen.findByText("ดร.วิชัย")).toBeInTheDocument();
    expect(screen.getByText("@admin")).toBeInTheDocument();
    expect(within(screen.getByRole("table")).getByText("แก้ไขคะแนนโดยผู้ดูแลระบบ")).toBeInTheDocument();
    expect(screen.getByText("เฝ้าระวัง")).toBeInTheDocument();
    expect(screen.getByText("7.5")).toBeInTheDocument();
    expect(screen.getByText("8.5")).toBeInTheDocument();

    // Expand atomic 3NF field changes
    const expandBtns = screen.getAllByRole("button", { name: "ดูฟิลด์ย่อย (1)" });
    await userEvent.click(expandBtns[0]);
    expect(screen.getByText("value")).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "ค่าเดิม" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "ค่าใหม่" })).toBeInTheDocument();
  });

  it("switches to the By-Person (Actor Breakdown) view and filters timeline when clicking a person", async () => {
    render(<AdminAuditLogPage />);
    await screen.findByText("ดร.วิชัย");

    await userEvent.click(screen.getByRole("button", { name: "รายบุคคล" }));
    const viewButtons = await screen.findAllByRole("button", { name: "ดูทั้ง 1 รายการ" });
    expect(viewButtons).toHaveLength(2);

    await userEvent.click(viewButtons[1]); // select committee1
    await waitFor(() =>
      expect(get).toHaveBeenLastCalledWith(
        "/admin/audit-log",
        expect.objectContaining({
          params: expect.objectContaining({ actor: "committee1" }),
        }),
      ),
    );
  });

  it("hides filter controls by default and keeps selected filters visible and in the CSV URL", async () => {
    const user = userEvent.setup();
    render(<AdminAuditLogPage />);
    await screen.findByText("ดร.วิชัย");

    const filter = screen.getByRole("button", { name: "ตัวกรอง" });
    expect(filter).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("combobox", { name: "หมวดหมู่" })).toBeNull();

    await user.click(filter);
    await user.selectOptions(screen.getByRole("combobox", { name: "หมวดหมู่" }), "SCORING");
    await user.click(screen.getByRole("checkbox", { name: "เฉพาะรายการเฝ้าระวัง" }));
    await waitFor(() =>
      expect(get).toHaveBeenLastCalledWith(
        "/admin/audit-log",
        expect.objectContaining({ params: { limit: 50, offset: 0, category: "SCORING", sensitive: "true" } }),
      ),
    );
    await user.click(filter);

    expect(screen.getByRole("link", { name: "ส่งออก CSV" })).toHaveAttribute(
      "href",
      "/api/bff/admin/audit-log/export?category=SCORING&sensitive=true",
    );
    await user.click(screen.getByRole("button", { name: "นำตัวกรอง คะแนนและการแก้ไข ออก" }));
    await user.click(screen.getByRole("button", { name: "ล้างตัวกรอง" }));
    expect(screen.getByRole("link", { name: "ส่งออก CSV" })).toHaveAttribute("href", "/api/bff/admin/audit-log/export");
  });
});
