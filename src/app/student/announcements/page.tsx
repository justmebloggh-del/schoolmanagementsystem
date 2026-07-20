import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/dashboard/page-header";

export default async function StudentAnnouncementsPage() {
  const supabase = await createClient();
  const { data: announcements } = await supabase
    .from("announcements")
    .select("id, title, body, audience, published_at")
    .is("deleted_at", null)
    .in("audience", ["all", "students"])
    .order("published_at", { ascending: false })
    .limit(50)
    .returns<
      { id: string; title: string; body: string; audience: string; published_at: string }[]
    >();

  return (
    <div className="space-y-6">
      <PageHeader title="Announcements" description="Notices from your school." />

      {announcements && announcements.length > 0 ? (
        <div className="space-y-4">
          {announcements.map((a) => (
            <Card key={a.id}>
              <CardContent className="pt-6">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold">{a.title}</h3>
                  {a.audience === "students" ? <Badge variant="secondary">Students</Badge> : null}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {new Date(a.published_at).toLocaleDateString()}
                </p>
                <p className="mt-3 text-sm whitespace-pre-wrap">{a.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <p className="py-8 text-center text-sm text-muted-foreground">
              Nothing posted yet.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
