// Pure mirror of the compute_subject_score_totals() DB trigger
// (0032_subject_scores.sql), used for live preview while a teacher types.
// The DB trigger remains the source of truth for what's actually stored.

export interface RawScoreEntry {
  classScore1?: number | null;
  classScore2?: number | null;
  classScore3?: number | null;
  classScore4?: number | null;
  examScore?: number | null;
}

export interface ComputedScoreTotals {
  classTotal: number;
  classTotalFlagged: boolean;
  classScoreScaled: number;
  examScoreScaled: number;
  finalScore: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function computeSubjectScoreTotals(entry: RawScoreEntry): ComputedScoreTotals {
  const classTotal =
    (entry.classScore1 ?? 0) + (entry.classScore2 ?? 0) + (entry.classScore3 ?? 0) + (entry.classScore4 ?? 0);
  const classScoreScaled = round2((Math.min(classTotal, 60) / 60) * 50);
  const examScoreScaled = round2(((entry.examScore ?? 0) / 100) * 50);

  return {
    classTotal: round2(classTotal),
    classTotalFlagged: classTotal > 60,
    classScoreScaled,
    examScoreScaled,
    finalScore: round2(classScoreScaled + examScoreScaled),
  };
}
