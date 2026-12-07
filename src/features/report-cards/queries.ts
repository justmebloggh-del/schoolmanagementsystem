import { createClient } from "@/lib/supabase/server";
import { getGradingScales, pickGradingScaleForLevel, lookupBand } from "@/features/grading-scales/queries";
import { gradingScaleTypeForLevel } from "@/lib/ghana";
import { computeOverallPositions, computeSubjectPositions, type SubjectScoreRow } from "./ranking";

export interface ReportCardSchool {
  name: string;
  logo_url: string | null;
  motto: string | null;
  head_kg_primary_name: string | null;
  head_kg_primary_title: string;
  head_jhs_name: string | null;
  head_jhs_title: string;
  head_kg_primary_signature_url: string | null;
  head_jhs_signature_url: string | null;
}

export interface ReportCardStudent {
  id: string;
  first_name: string;
  last_name: string;
  student_code: string;
  class_id: string | null;
  class: {
    id: string;
    name: string;
    level: string | null;
    class_teacher: { full_name: string; signature_url: string | null } | null;
  } | null;
}

export interface ReportCardSubjectRow {
  subjectId: string;
  subjectName: string;
  classScore1: number | null;
  classScore2: number | null;
  classScore3: number | null;
  classScore4: number | null;
  classTotal: number;
  classTotalFlagged: boolean;
  examScore: number | null;
  finalScore: number;
  grade: string | null;
  remark: string | null;
  position: number | null;
}

export interface ReportCardData {
  student: ReportCardStudent;
  school: ReportCardSchool;
  term: { id: string; name: string; academic_year: { name: string } | null };
  subjects: ReportCardSubjectRow[];
  overallAverage: number | null;
  overallPosition: number | null;
  classSize: number;
  attendance: { totalDays: number; daysPresent: number | null; daysAbsent: number | null; percent: number | null };
  remarks: { conduct: string | null; classTeacherRemark: string | null; headRemark: string | null };
  headName: string | null;
  headTitle: string;
  headSignatureUrl: string | null;
}

async function getResolvedTotalDays(
  supabase: Awaited<ReturnType<typeof createClient>>,
  termId: string,
  classId: string,
): Promise<number> {
  const { data } = await supabase
    .from("term_attendance_totals")
    .select("class_id, total_days")
    .eq("term_id", termId)
    .in("class_id", [classId])
    .returns<{ class_id: string | null; total_days: number }[]>();

  if (data && data.length > 0) return data[0].total_days;

  const { data: schoolWide } = await supabase
    .from("term_attendance_totals")
    .select("total_days")
    .eq("term_id", termId)
    .is("class_id", null)
    .maybeSingle<{ total_days: number }>();

  return schoolWide?.total_days ?? 0;
}

export async function getReportCardData({
  studentId,
  termId,
}: {
  studentId: string;
  termId: string;
}): Promise<ReportCardData | null> {
  const supabase = await createClient();

  const [{ data: student }, { data: term }] = await Promise.all([
    supabase
      .from("students")
      .select(
        "id, first_name, last_name, student_code, class_id, school_id, class:class_id(id, name, level, class_teacher:class_teacher_id(full_name, signature_url))",
      )
      .eq("id", studentId)
      .single<ReportCardStudent & { school_id: string }>(),
    supabase
      .from("terms")
      .select("id, name, academic_year:academic_year_id(name)")
      .eq("id", termId)
      .single<{ id: string; name: string; academic_year: { name: string } | null }>(),
  ]);

  if (!student || !term || !student.class_id) return null;

  const [{ data: school }, { data: classScores }, { data: remarks }, { data: attendanceRow }, scales] =
    await Promise.all([
      supabase
        .from("schools")
        .select(
          "name, logo_url, motto, head_kg_primary_name, head_kg_primary_title, head_jhs_name, head_jhs_title, head_kg_primary_signature_url, head_jhs_signature_url",
        )
        .eq("id", student.school_id)
        .single<ReportCardSchool>(),
      supabase
        .from("subject_scores")
        .select(
          "student_id, subject_id, class_score_1, class_score_2, class_score_3, class_score_4, class_total, class_total_flagged, exam_score, final_score, subject:subject_id(name)",
        )
        .eq("class_id", student.class_id)
        .eq("term_id", termId)
        .is("deleted_at", null)
        .returns<
          {
            student_id: string;
            subject_id: string;
            class_score_1: number | null;
            class_score_2: number | null;
            class_score_3: number | null;
            class_score_4: number | null;
            class_total: number;
            class_total_flagged: boolean;
            exam_score: number | null;
            final_score: number;
            subject: { name: string } | null;
          }[]
        >(),
      supabase
        .from("report_card_remarks")
        .select("conduct, class_teacher_remark, head_remark")
        .eq("student_id", studentId)
        .eq("term_id", termId)
        .maybeSingle<{ conduct: string | null; class_teacher_remark: string | null; head_remark: string | null }>(),
      supabase
        .from("student_term_attendance")
        .select("days_present")
        .eq("student_id", studentId)
        .eq("term_id", termId)
        .maybeSingle<{ days_present: number }>(),
      getGradingScales(),
    ]);

  const totalDays = await getResolvedTotalDays(supabase, termId, student.class_id);

  const scaleType = gradingScaleTypeForLevel(student.class?.level);
  const scale = pickGradingScaleForLevel(student.class?.level, scales);

  const rankingRows: SubjectScoreRow[] = (classScores ?? []).map((r) => ({
    studentId: r.student_id,
    subjectId: r.subject_id,
    finalScore: r.final_score,
  }));
  const subjectPositions = computeSubjectPositions(rankingRows);
  const overall = computeOverallPositions(rankingRows);

  const studentRows = (classScores ?? []).filter((r) => r.student_id === studentId);
  const subjects: ReportCardSubjectRow[] = studentRows
    .map((r) => {
      const band = lookupBand(scale, r.final_score);
      return {
        subjectId: r.subject_id,
        subjectName: r.subject?.name ?? "—",
        classScore1: r.class_score_1,
        classScore2: r.class_score_2,
        classScore3: r.class_score_3,
        classScore4: r.class_score_4,
        classTotal: r.class_total,
        classTotalFlagged: r.class_total_flagged,
        examScore: r.exam_score,
        finalScore: r.final_score,
        grade: band?.grade ?? null,
        remark: band?.remark ?? null,
        position: subjectPositions.get(r.subject_id)?.get(studentId) ?? null,
      };
    })
    .sort((a, b) => a.subjectName.localeCompare(b.subjectName));

  const overallAverage = overall.averages.get(studentId) ?? null;
  const overallBand = overallAverage !== null ? lookupBand(scale, overallAverage) : null;

  const daysPresent = attendanceRow?.days_present ?? null;
  const daysAbsent = daysPresent !== null ? Math.max(totalDays - daysPresent, 0) : null;
  const percent = daysPresent !== null && totalDays > 0 ? Math.round((daysPresent / totalDays) * 100) : null;

  const headName = scaleType === "jhs" ? school?.head_jhs_name ?? null : school?.head_kg_primary_name ?? null;
  const headTitle =
    (scaleType === "jhs" ? school?.head_jhs_title : school?.head_kg_primary_title) || "Headteacher";
  const headSignatureUrl =
    scaleType === "jhs" ? school?.head_jhs_signature_url ?? null : school?.head_kg_primary_signature_url ?? null;

  return {
    student,
    school: school as ReportCardSchool,
    term,
    subjects,
    overallAverage,
    overallPosition: overall.positions.get(studentId) ?? null,
    classSize: overall.classSize,
    attendance: { totalDays, daysPresent, daysAbsent, percent },
    remarks: {
      conduct: remarks?.conduct ?? null,
      classTeacherRemark: remarks?.class_teacher_remark ?? overallBand?.remark ?? null,
      headRemark: remarks?.head_remark ?? overallBand?.remark ?? null,
    },
    headName,
    headTitle,
    headSignatureUrl,
  };
}

export async function listStudentsForClassTerm(
  classId: string,
): Promise<{ id: string; first_name: string; last_name: string }[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("students")
    .select("id, first_name, last_name")
    .eq("class_id", classId)
    .eq("status", "active")
    .order("last_name")
    .returns<{ id: string; first_name: string; last_name: string }[]>();

  return data ?? [];
}
