import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDefaultPermissionsForRole, PERMISSION_ACTIONS } from "@tmo/contracts";

const get = vi.fn();
const post = vi.fn();
const put = vi.fn();
const patch = vi.fn();
const del = vi.fn();

vi.mock("@/lib/api-client", async (orig) => ({
  ...(await orig<typeof import("@/lib/api-client")>()),
  api: {
    get: (...a: unknown[]) => get(...a),
    post: (...a: unknown[]) => post(...a),
    put: (...a: unknown[]) => put(...a),
    patch: (...a: unknown[]) => patch(...a),
    delete: (...a: unknown[]) => del(...a),
  },
}));

import AdminMemberPermissionsPage from "./page";

const SAMPLE_MATRIX = {
  actions: PERMISSION_ACTIONS,
  users: [
    {
      id: "u-1",
      username: "staff1",
      displayName: "เจ้าหน้าที่ 1",
      role: "STAFF" as const,
      schoolId: null,
      schoolName: null,
      hasCustomPermissions: false,
      permissions: getDefaultPermissionsForRole("STAFF"),
    },
  ],
};

const PERM_ROWS = [
  {
    id: "u-1",
    username: "staff1",
    displayName: "เจ้าหน้าที่ 1",
    role: "STAFF" as const,
    schoolId: null,
    hasSignature: false,
    assignments: [{ problemNumber: 1, schoolId: null }],
  },
];

beforeEach(() => {
  get.mockReset();
  post.mockReset();
  put.mockReset();
  patch.mockReset();
  del.mockReset();
  get.mockImplementation(async (url: string) => {
    if (url === "/admin/permissions") return { data: PERM_ROWS };
    if (url === "/admin/member-permissions") return { data: SAMPLE_MATRIX };
    if (url === "/admin/schools") return { data: [] };
    return { data: [] };
  });
});

describe("Unified Users & Member Permissions Page", () => {
  it("shows read-only permission summary, View modal (eye), and Edit modal (pencil)", async () => {
    patch.mockResolvedValue({});
    put.mockResolvedValue({
      data: { permissions: { ...getDefaultPermissionsForRole("STAFF"), "queue.manage": true } },
    });

    render(<AdminMemberPermissionsPage />);

    expect(await screen.findByText("เจ้าหน้าที่ 1")).toBeInTheDocument();
    expect(screen.getByText(/ตามบทบาท/)).toBeInTheDocument();

    // Eye icon -> View modal
    await userEvent.click(screen.getByRole("button", { name: "ดูข้อมูล" }));
    const viewDialog = await screen.findByRole("dialog");
    expect(within(viewDialog).getByText(/ข้อมูลและสิทธิ์ผู้ใช้ — เจ้าหน้าที่ 1/)).toBeInTheDocument();
    await userEvent.click(within(viewDialog).getByRole("button", { name: "ยกเลิก" }));

    // Pencil icon -> Unified Edit modal (role + scope + password + granular permissions)
    await userEvent.click(screen.getByRole("button", { name: "แก้ไข" }));
    const editDialog = await screen.findByRole("dialog");
    const checkbox = within(editDialog).getByLabelText("จัดการตารางคิว");
    expect(checkbox).not.toBeChecked();

    await userEvent.click(checkbox);
    expect(checkbox).toBeChecked();

    await userEvent.click(within(editDialog).getByRole("button", { name: "บันทึก" }));
    expect(patch).toHaveBeenCalledWith("/admin/staff", {
      id: "u-1",
      assignments: [{ problemNumber: 1, schoolId: null }],
      password: undefined,
    });
    expect(put).toHaveBeenCalledWith("/admin/member-permissions/users/u-1", {
      permissions: expect.objectContaining({ "queue.manage": true }),
    });
    expect(await screen.findByText(/บันทึกสิทธิ์ของ เจ้าหน้าที่ 1 เรียบร้อยแล้ว/)).toBeInTheDocument();
  });

  it("opens Create User modal from green button and creates user with username, password & permissions", async () => {
    const createdUser = {
      id: "u-2",
      username: "newmember",
      displayName: "newmember",
      role: "STAFF" as const,
      schoolId: null,
      schoolName: null,
      hasCustomPermissions: true,
      permissions: { ...getDefaultPermissionsForRole("STAFF"), "queue.manage": true },
    };
    post.mockResolvedValue({ data: createdUser });

    render(<AdminMemberPermissionsPage />);

    const createBtn = await screen.findByRole("button", { name: "Create User" });
    await userEvent.click(createBtn);

    const dialog = await screen.findByRole("dialog");
    await userEvent.type(within(dialog).getByPlaceholderText("ชื่อผู้ใช้"), "newmember");
    await userEvent.type(
      within(dialog).getByPlaceholderText("รหัสผ่าน (≥8 ตัว)"),
      "secret1234",
    );

    await userEvent.click(within(dialog).getByLabelText("จัดการตารางคิว"));
    await userEvent.click(within(dialog).getByRole("button", { name: "Create User" }));

    expect(post).toHaveBeenCalledWith(
      "/admin/member-permissions/users",
      expect.objectContaining({
        username: "newmember",
        password: "secret1234",
        role: "STAFF",
        permissions: expect.objectContaining({ "queue.manage": true }),
      }),
    );
    expect(await screen.findByText(/สร้างผู้ใช้ newmember เรียบร้อยแล้ว/)).toBeInTheDocument();
  });
});
