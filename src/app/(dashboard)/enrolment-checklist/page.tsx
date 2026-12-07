import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/dashboard/page-header";
import { RecordDialog } from "@/components/dashboard/record-dialog";
import { ActionButton } from "@/components/dashboard/action-button";
import { activeStudentOptions } from "@/lib/students-options";
import { addChecklistItemAction, completeChecklistItemAction } from "@/features/ops/actions";

export default async function ChecklistPage() {
  const supabase = await createClient();
  const [students, { data: items }] = await Promise.all([
    activeStudentOptions(),
    supabase
      .from("enrolment_checklist_items")
      .select("id, label, done, student:student_id(id, first_name, last_name)")
      .order("created_at")
      .returns<{ id: string; label: string; done: boolean; student: { id: string; first_name: string; last_name: string } | null }[]>(),
  ]);

  const byStudent = new Map<string, { name: string; items: { id: string; label: string; done: boolean }[] }>();
  for (const i of items ?? []) {
    if (!i.student) continue;
    const entry = byStudent.get(i.student.id) ?? { name: `${i.student.first_name} ${i.student.last_name}`, items: [] };
    entry.items.push({ id: i.id, label: i.label, done: i.done });
    byStudent.set(i.student.id, entry);
  }
  const groups = [...byStudent.values()].sort((a, b) => {
    const ao = a.items.filter((x) => !x.done).length;
    const bo = b.items.filter((x) => !x.done).length;
    return bo - ao;
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Enrolment checklist"
        description="See what each new family still owes before day one: documents, fees, uniform and so on."
        actions={
          <RecordDialog
            title="Add a checklist item"
            triggerLabel="Add item"
            action={addChecklistItemAction}
            successMessage="Item added"
            fields={[
              { name: "studentId", label: "Child", type: "select", required: true, options: students, placeholder: "Select a student" },
              { name: "label", label: "Item", type: "text", required: true, placeholder: "Birth certificate, uniform, first fees..." },
            ]}
          />
        }
      />
      {groups.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">Nothing on the checklist yet.</p>
      ) : (
        groups.map((g) => {
          const open = g.items.filter((x) => !x.done).length;
          return (
            <Card key={g.name}>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>{g.name}</CardTitle>
                <Badge variant={open ? "outline" : "default"}>{open ? `${open} outstanding` : "Complete"}</Badge>
              </CardHeader>
              <CardContent>
                <ul className="divide-y">
                  {g.items.map((i) => (
                    <li key={i.id} className="flex items-center justify-between py-2 text-sm">
                      <span className={i.done ? "text-muted-foreground line-through" : ""}>{i.label}</span>
                      {!i.done && <ActionButton label="Done" action={completeChecklistItemAction.bind(null, i.id)} successMessage="Ticked off" />}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}
