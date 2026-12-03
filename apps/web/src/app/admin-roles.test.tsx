import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const get = vi.fn();
const post = vi.fn();
const patch = vi.fn();
const put = vi.fn();
const del = vi.fn();
vi.mock("@/lib/api-client", async (orig) => ({
  ...(await orig<typeof import("@/lib/api-client")>()),
  api: {
    get: (...a: unknown[]) => get(...a),
    post: (...a: unknown[]) => post(...a),
    patch: (...a: unknown[]) => patch(...a),
    put: (...a: unknown[]) => put(...a),
    delete: (...a: unknown[]) => del(...a),
  },
}));

import AdminPermissionsPage from "./(portal)/admin/committee/page";

const apiError = (message: string) =>
  Object.assign(new Error("x"), { isAxiosError: true, response: { status: 409, data: { error: message } } });

const SCHOOL_A = { id: "sch-a", name: "ศูนย์ A", code: "A" };
const SCHOOL_B = { id: "sch-b", name: "ศูนย์ B", code: "B" };
const rows = [
  { id: "c1", username: "committee1", displayName: "กรรมการ 1", role: "COMMITTEE", schoolId: null, hasSignature: true, assignments: [{ problemNumber: 1, schoolId: null }] },
  { id: "s1", username: "staff1", displayName: "เจ้าหน้าที่ 1", role: "STAFF", schoolId: null, hasSignature: false, assignments: [{ problemNumber: 2, schoolId: "sch-a" }] },
  { id: "t1", username: "leader1", displayName: "หัวหน้า 1", role: "TEAM_LEADER", schoolId: "sch-a", hasSignature: false, assignments: [] },
];

beforeEach(() => {
  for (const fn of [get, post, patch, put, del]) fn.mockReset();
  get.mockImplementation(async (url: string) => {
    if (url === "/admin/permissions") return { data: rows };
    if (url === "/admin/member-permissions") return { data: { actions: [], users: [] } };
    return { data: [SCHOOL_A, SCHOOL_B] };
  });
});

const ROLE_MENU_LABEL: Record<string, string> = {
  COMMITTEE: "กรรมการ",
  STAFF: "เจ้าหน้าที่",
  TEAM_LEADER: "หัวหน้าทีม",
  ADMIN: "ผู้ดูแลระบบ",
};

async function filterRole(roleValue: string) {
  await userEvent.click(await screen.findByRole("button", { name: "ตัวกรอง" }));
  const menu = await screen.findByRole("menu", { name: "บทบาท" });
  await userEvent.click(within(menu).getByRole("menuitemradio", { name: ROLE_MENU_LABEL[roleValue] }));
}

describe("Team leader & unified edit modal", () => {
  it("shows team leader scope and opens edit modal to re-home to another school", async () => {
    patch.mockResolvedValue({});
    put.mockResolvedValue({ data: { permissions: {} } });
    render(<AdminPermissionsPage />);
    await filterRole("TEAM_LEADER");
    expect(await screen.findByText("หัวหน้า 1")).toBeInTheDocument();
    expect(screen.getByText("ศูนย์: ศูนย์ A")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "แก้ไข" }));
    const dialog = await screen.findByRole("dialog");
    await userEvent.selectOptions(within(dialog).getByRole("combobox", { name: "ศูนย์" }), "sch-b");
    await userEvent.click(within(dialog).getByRole("button", { name: "บันทึก" }));

    expect(patch).toHaveBeenCalledWith("/admin/team-leaders", {
      id: "t1",
      schoolId: "sch-b",
      password: undefined,
    });
  });

  it("delete goes to /admin/team-leaders after a themed confirm dialog and shows a backend refusal", async () => {
    del.mockRejectedValueOnce(apiError("มีประวัติการอนุมัติอยู่"));
    const confirmSpy = vi.spyOn(window, "confirm");
    render(<AdminPermissionsPage />);
    await filterRole("TEAM_LEADER");
    await userEvent.click(await screen.findByRole("button", { name: "ลบ" }));

    expect(confirmSpy).not.toHaveBeenCalled();
    expect(del).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "ยืนยัน" }));

    expect(del).toHaveBeenCalledWith("/admin/team-leaders", { params: { id: "t1" } });
    expect(await screen.findByText("มีประวัติการอนุมัติอยู่")).toBeInTheDocument();
  });

  it("offers only non-ADMIN roles inside unified edit modal and changes role COMMITTEE -> STAFF", async () => {
    patch.mockResolvedValue({});
    put.mockResolvedValue({ data: { permissions: {} } });
    render(<AdminPermissionsPage />);
    await filterRole("COMMITTEE");
    await userEvent.click(await screen.findByRole("button", { name: "แก้ไข" }));

    const dialog = await screen.findByRole("dialog");
    const roleSelect = within(dialog).getByRole("combobox", { name: "บทบาท" });
    expect([...roleSelect.querySelectorAll("option")].map((o) => o.textContent)).toEqual([
      "กรรมการ",
      "เจ้าหน้าที่",
      "หัวหน้าทีม",
    ]);
    expect(within(roleSelect).queryByText("ผู้ดูแลระบบ")).toBeNull();

    await userEvent.selectOptions(roleSelect, "STAFF");
    await userEvent.click(within(dialog).getByRole("button", { name: "+ เพิ่มข้อ/ศูนย์" }));
    await userEvent.click(within(dialog).getByRole("button", { name: "บันทึก" }));

    expect(patch).toHaveBeenCalledWith("/admin/users/c1/role", {
      role: "STAFF",
      assignments: [{ problemNumber: 1, schoolId: null }],
    });
  });

  it("shows backend refusal inside edit modal when role change fails", async () => {
    patch.mockRejectedValueOnce(apiError("ผู้ใช้ยังถือคิวอยู่"));
    render(<AdminPermissionsPage />);
    await filterRole("COMMITTEE");
    await userEvent.click(await screen.findByRole("button", { name: "แก้ไข" }));

    const dialog = await screen.findByRole("dialog");
    await userEvent.selectOptions(within(dialog).getByRole("combobox", { name: "บทบาท" }), "STAFF");
    await userEvent.click(within(dialog).getByRole("button", { name: "+ เพิ่มข้อ/ศูนย์" }));
    await userEvent.click(within(dialog).getByRole("button", { name: "บันทึก" }));

    expect(await within(dialog).findByText("ผู้ใช้ยังถือคิวอยู่")).toBeInTheDocument();
  });
});
