export interface ScoreRowInput {
  schoolName: string;
  schoolCode: string | null;
  studentCode: string;
  studentName: string;
  problemNumber: number;
  value: number;
}

export type PodiumRank = 1 | 2 | 3;
export type WinnerCategory = "individual" | "school";

export interface WinnerEntry {
  id: string;
  rank: PodiumRank;
  name: string;
  code: string;
  schoolName: string;
  schoolCode: string | null;
  totalScore: number;
  maxScore: number;
}

const MAX_INDIVIDUAL_SCORE = 50;

/**
 * Aggregates raw score rows per student (summing P1..P5 without exposing
 * per-problem scores) and returns the Top 3 individual winners.
 */
export function computeTopIndividualWinners(rows: ScoreRowInput[]): WinnerEntry[] {
  const byStudent = new Map<
    string,
    {
      studentCode: string;
      studentName: string;
      schoolName: string;
      schoolCode: string | null;
      totalScore: number;
    }
  >();

  for (const row of rows) {
    const key = row.studentCode.trim();
    if (!key) continue;
    const existing = byStudent.get(key);
    if (existing) {
      existing.totalScore += row.value;
    } else {
      byStudent.set(key, {
        studentCode: key,
        studentName: row.studentName,
        schoolName: row.schoolName,
        schoolCode: row.schoolCode,
        totalScore: row.value,
      });
    }
  }

  return [...byStudent.values()]
    .sort((a, b) => {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      return a.studentCode.localeCompare(b.studentCode, "en");
    })
    .slice(0, 3)
    .map((item, idx) => ({
      id: `indiv-${item.studentCode}`,
      rank: (idx + 1) as PodiumRank,
      name: item.studentName,
      code: item.studentCode,
      schoolName: item.schoolName,
      schoolCode: item.schoolCode,
      totalScore: Math.round(item.totalScore * 100) / 100,
      maxScore: MAX_INDIVIDUAL_SCORE,
    }));
}

/**
 * Aggregates raw score rows per POSN centre (total centre points across all
 * examinees, matching GetScoreboardUseCase) and returns the Top 3 centres.
 */
export function computeTopSchoolWinners(rows: ScoreRowInput[]): WinnerEntry[] {
  const bySchool = new Map<
    string,
    {
      schoolName: string;
      schoolCode: string | null;
      students: Set<string>;
      totalScore: number;
    }
  >();

  for (const row of rows) {
    const key = `${row.schoolCode ?? ""}|${row.schoolName}`;
    const existing = bySchool.get(key);
    if (existing) {
      existing.totalScore += row.value;
      existing.students.add(row.studentCode);
    } else {
      bySchool.set(key, {
        schoolName: row.schoolName,
        schoolCode: row.schoolCode,
        students: new Set([row.studentCode]),
        totalScore: row.value,
      });
    }
  }

  return [...bySchool.values()]
    .sort((a, b) => {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      return a.schoolName.localeCompare(b.schoolName, "th");
    })
    .slice(0, 3)
    .map((item, idx) => ({
      id: `school-${item.schoolCode ?? item.schoolName}`,
      rank: (idx + 1) as PodiumRank,
      name: item.schoolName,
      code: item.schoolCode ?? "TMO",
      schoolName: item.schoolCode ? `ศูนย์สอบ ${item.schoolCode}` : item.schoolName,
      schoolCode: item.schoolCode,
      totalScore: Math.round(item.totalScore * 100) / 100,
      maxScore: Math.max(1, item.students.size) * MAX_INDIVIDUAL_SCORE,
    }));
}

/** Safe rehearsal data so Admin can test stage cues & projector before real scores exist. */
export const REHEARSAL_INDIVIDUAL_WINNERS: WinnerEntry[] = [
  {
    id: "demo-indiv-1",
    rank: 1,
    name: "นายธนกฤต อัศวเมธี",
    code: "MWIT-01",
    schoolName: "โรงเรียนมหิดลวิทยานุสรณ์",
    schoolCode: "MWIT",
    totalScore: 49.0,
    maxScore: 50,
  },
  {
    id: "demo-indiv-2",
    rank: 2,
    name: "นายภูมิภัทร วัฒนากูล",
    code: "SK-KMUTT-01",
    schoolName: "ศูนย์ สอวน. มหาวิทยาลัยเทคโนโลยีพระจอมเกล้าธนบุรี",
    schoolCode: "SK-KMUTT",
    totalScore: 46.5,
    maxScore: 50,
  },
  {
    id: "demo-indiv-3",
    rank: 3,
    name: "น.ส.พิมพ์ชนก ศิริวงศ์",
    code: "CMU-02",
    schoolName: "ศูนย์ สอวน. มหาวิทยาลัยเชียงใหม่",
    schoolCode: "CMU",
    totalScore: 44.5,
    maxScore: 50,
  },
];

export const REHEARSAL_SCHOOL_WINNERS: WinnerEntry[] = [
  {
    id: "demo-school-1",
    rank: 1,
    name: "โรงเรียนมหิดลวิทยานุสรณ์",
    code: "MWIT",
    schoolName: "ศูนย์สอบ MWIT",
    schoolCode: "MWIT",
    totalScore: 280.5,
    maxScore: 300,
  },
  {
    id: "demo-school-2",
    rank: 2,
    name: "ศูนย์ สอวน. มหาวิทยาลัยเทคโนโลยีพระจอมเกล้าธนบุรี",
    code: "SK-KMUTT",
    schoolName: "ศูนย์สอบ SK-KMUTT",
    schoolCode: "SK-KMUTT",
    totalScore: 268.0,
    maxScore: 300,
  },
  {
    id: "demo-school-3",
    rank: 3,
    name: "ศูนย์ สอวน. มหาวิทยาลัยเชียงใหม่",
    code: "CMU",
    schoolName: "ศูนย์สอบ CMU",
    schoolCode: "CMU",
    totalScore: 254.5,
    maxScore: 300,
  },
];
