import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/dashboard/page-header";
import { getCurrentStudent } from "@/features/portal/queries";

export default async function StudentProfilePage() {
  const student = await getCurrentStudent();
  if (!student) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Account not linked.</p>;
  }

  const supabase = await createClient();
  const { data: guardians } = await supabase
    .from("student_guardians")
    .select("is_primary, guardians(full_name, relationship, phone, email)")
    .eq("student_id", student.id)
    .returns<
      {
        is_primary: boolean;
        guardians: {
          full_name: string;
          relationship: string | null;
          phone: string | null;
          email: string | null;
        } | null;
      }[]
    >();

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        description="Your student record. Ask the school office to correct anything that's wrong."
      />

      {/* Digital student ID card */}
      <Card className="max-w-md">
        <CardContent className="pt-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-primary">
                Student ID Card
              </p>
              <p className="mt-2 text-lg font-semibold">
                {student.first_name} {student.last_name}
              </p>
              <p className="font-mono text-sm text-muted-foreground">{student.student_code}</p>
            </div>
            <Badge className="capitalize">{student.status}</Badge>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Class</p>
              <p>{student.class?.name ?? "Unassigned"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Admitted</p>
              <p>{student.admission_date}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Guardians</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {guardians && guardians.length > 0 ? (
            guardians.map((g, i) =>
              g.guardians ? (
                <div key={i} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span>
                    {g.guardians.full_name}
                    {g.guardians.relationship ? (
                      <span className="text-muted-foreground"> · {g.guardians.relationship}</span>
                    ) : null}
                    {g.is_primary ? (
                      <Badge variant="secondary" className="ml-2">
                        Primary
                      </Badge>
                    ) : null}
                  </span>
                  <span className="text-muted-foreground">
                    {g.guardians.phone ?? g.guardians.email ?? ""}
                  </span>
                </div>
              ) : null,
            )
          ) : (
            <p className="text-sm text-muted-foreground">No guardians on record.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
