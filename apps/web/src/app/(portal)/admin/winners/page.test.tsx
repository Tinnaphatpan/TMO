import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const get = vi.fn();
vi.mock("@/lib/api-client", async (orig) => ({
  ...(await orig<typeof import("@/lib/api-client")>()),
  api: {
    get: (...a: unknown[]) => get(...a),
  },
}));

vi.mock("@/hooks/use-queue-stream", () => ({
  useQueueStream: vi.fn(),
}));

vi.mock("lottie-react", () => ({
  LottieSvg: () => <div data-testid="lottie-svg-mock" />,
}));

vi.mock("canvas-confetti", () => ({
  default: vi.fn(),
}));

import {
  computeTopIndividualWinners,
  computeTopSchoolWinners,
  type ScoreRowInput,
} from "./_components/winner-ranking";
import AdminWinnersPage from "./page";

const SAMPLE_ROWS: ScoreRowInput[] = [
  {
    schoolName: "โรงเรียนมหิดลวิทยานุสรณ์",
    schoolCode: "MWIT",
    studentCode: "MWIT-01",
    studentName: "นายธนกฤต อัศวเมธี",
    problemNumber: 1,
    value: 10,
  },
  {
    schoolName: "โรงเรียนมหิดลวิทยานุสรณ์",
    schoolCode: "MWIT",
    studentCode: "MWIT-01",
    studentName: "นายธนกฤต อัศวเมธี",
    problemNumber: 2,
    value: 10,
  },
  {
    schoolName: "ศูนย์ สอวน. มจธ.",
    schoolCode: "SK-KMUTT",
    studentCode: "SK-KMUTT-01",
    studentName: "นายภูมิภัทร วัฒนากูล",
    problemNumber: 1,
    value: 9.5,
  },
  {
    schoolName: "ศูนย์ สอวน. มจธ.",
    schoolCode: "SK-KMUTT",
    studentCode: "SK-KMUTT-01",
    studentName: "นายภูมิภัทร วัฒนากูล",
    problemNumber: 2,
    value: 9.0,
  },
  {
    schoolName: "ศูนย์ สอวน. ม.เชียงใหม่",
    schoolCode: "CMU",
    studentCode: "CMU-02",
    studentName: "น.ส.พิมพ์ชนก ศิริวงศ์",
    problemNumber: 1,
    value: 8.5,
  },
  {
    schoolName: "ศูนย์ สอวน. ม.ขอนแก่น",
    schoolCode: "KKU",
    studentCode: "KKU-01",
    studentName: "นายกิตติพงศ์ ใจดี",
    problemNumber: 1,
    value: 7.0,
  },
];

describe("winner-ranking aggregation", () => {
  it("aggregates individual scores across problems and returns Top 3 without per-problem details", () => {
    const top3 = computeTopIndividualWinners(SAMPLE_ROWS);
    expect(top3).toHaveLength(3);
    expect(top3.map((w) => [w.rank, w.code, w.totalScore])).toEqual([
      [1, "MWIT-01", 20],
      [2, "SK-KMUTT-01", 18.5],
      [3, "CMU-02", 8.5],
    ]);
    for (const w of top3) {
      expect("problems" in w).toBe(false);
    }
  });

  it("aggregates centre totals and returns Top 3 centres", () => {
    const topSchools = computeTopSchoolWinners(SAMPLE_ROWS);
    expect(topSchools).toHaveLength(3);
    expect(topSchools.map((s) => [s.rank, s.code, s.totalScore])).toEqual([
      [1, "MWIT", 20],
      [2, "SK-KMUTT", 18.5],
      [3, "CMU", 8.5],
    ]);
  });
});

describe("AdminWinnersPage ceremony flow", () => {
  beforeEach(() => {
    get.mockReset();
    get.mockImplementation(async (url: string) => {
      if (url === "/admin/scores") return { data: SAMPLE_ROWS };
      if (url === "/admin/dashboard") return { data: { scoringLocked: false } };
      return { data: [] };
    });
  });

  it("steps through full-screen spotlight (Rank 3 -> Rank 2 -> Rank 1) and assembles onto the 3-step podium without showing per-problem scores", async () => {
    render(<AdminWinnersPage />);

    // Standby scene appears once scores load, plus unlocked warning
    expect(await screen.findByText("ระบบยังไม่ล็อกการให้คะแนน — แนะนำให้ล็อกคะแนนก่อนฉายประกาศผลจริง")).toBeInTheDocument();
    const startBtn = await screen.findByRole("button", { name: "เริ่มประกาศรางวัล (อันดับที่ 3)" });

    // Step 1: Full-screen Spotlight #3
    await userEvent.click(startBtn);
    expect(await screen.findByText("น.ส.พิมพ์ชนก ศิริวงศ์")).toBeInTheDocument();
    expect(screen.queryByText(/ข้อ 1/)).toBeNull();

    // Step 2: Full-screen Spotlight #2
    await userEvent.click(screen.getByRole("button", { name: "ถัดไป: ประกาศอันดับที่ 2 →" }));
    expect(await screen.findByText("นายภูมิภัทร วัฒนากูล")).toBeInTheDocument();

    // Step 3: Full-screen Spotlight #1 (Champion)
    await userEvent.click(screen.getByRole("button", { name: "ถัดไป: ลุ้นแชมป์อันดับที่ 1 →" }));
    expect(await screen.findByText("นายธนกฤต อัศวเมธี")).toBeInTheDocument();

    // Step 4: Assemble all 3 winners onto the Podium (wait for AnimatePresence exit -> enter)
    await userEvent.click(screen.getByRole("button", { name: "รวมผู้ชนะทั้ง 3 บนแท่น Podium →" }));
    expect(await screen.findByText("นายภูมิภัทร วัฒนากูล", {}, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getByText("นายธนกฤต อัศวเมธี")).toBeInTheDocument();
    expect(screen.getByText("น.ส.พิมพ์ชนก ศิริวงศ์")).toBeInTheDocument();
  });

  it("allows hiding total scores and switching to rehearsal mode when live scores are empty", async () => {
    get.mockImplementation(async (url: string) => {
      if (url === "/admin/scores") return { data: [] };
      if (url === "/admin/dashboard") return { data: { scoringLocked: true } };
      return { data: [] };
    });

    render(<AdminWinnersPage />);
    const rehearsalBtn = await screen.findByRole("button", { name: "เปิดโหมดซ้อมคิวเวที" });
    await userEvent.click(rehearsalBtn);

    expect(await screen.findByText(/กำลังแสดงข้อมูลจำลองสำหรับซ้อมคิวขึ้นเวที/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "เริ่มประกาศรางวัล (อันดับที่ 3)" }));
    expect(await screen.findByTestId("spotlight-total-score")).toBeInTheDocument();

    // Toggle score off
    await userEvent.click(screen.getByRole("button", { name: "คะแนนรวม: แสดง" }));
    expect(screen.queryByTestId("spotlight-total-score")).toBeNull();
  });
});
