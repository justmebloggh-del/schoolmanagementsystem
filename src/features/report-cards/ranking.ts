// Standard competition ranking ("1224"): equal scores share the same
// position, and the next position skips ahead by the number of ties.
// Pure functions operating on data the caller has already fetched (which is
// itself RLS-scoped) — no direct DB access here, per this app's convention
// of not using SQL views/window functions for cross-row computation.

export interface SubjectScoreRow {
  studentId: string;
  subjectId: string;
  finalScore: number;
}

function rank(entries: { id: string; value: number }[]): Map<string, number> {
  const sorted = [...entries].sort((a, b) => b.value - a.value);
  const positions = new Map<string, number>();
  let position = 0;
  let previousValue: number | null = null;
  let seen = 0;
  for (const entry of sorted) {
    seen += 1;
    if (entry.value !== previousValue) {
      position = seen;
      previousValue = entry.value;
    }
    positions.set(entry.id, position);
  }
  return positions;
}

// subjectId -> (studentId -> position)
export function computeSubjectPositions(rows: SubjectScoreRow[]): Map<string, Map<string, number>> {
  const bySubject = new Map<string, { id: string; value: number }[]>();
  for (const row of rows) {
    const list = bySubject.get(row.subjectId) ?? [];
    list.push({ id: row.studentId, value: row.finalScore });
    bySubject.set(row.subjectId, list);
  }

  const result = new Map<string, Map<string, number>>();
  for (const [subjectId, entries] of bySubject) {
    result.set(subjectId, rank(entries));
  }
  return result;
}

export interface OverallResult {
  positions: Map<string, number>;
  averages: Map<string, number>;
  classSize: number;
}

// Overall position ranks each student by their average final_score across
// whatever subjects they have a recorded score for.
export function computeOverallPositions(rows: SubjectScoreRow[]): OverallResult {
  const byStudent = new Map<string, number[]>();
  for (const row of rows) {
    const list = byStudent.get(row.studentId) ?? [];
    list.push(row.finalScore);
    byStudent.set(row.studentId, list);
  }

  const averages = new Map<string, number>();
  const entries: { id: string; value: number }[] = [];
  for (const [studentId, scores] of byStudent) {
    const average = Math.round((scores.reduce((sum, s) => sum + s, 0) / scores.length) * 100) / 100;
    averages.set(studentId, average);
    entries.push({ id: studentId, value: average });
  }

  return { positions: rank(entries), averages, classSize: byStudent.size };
}
