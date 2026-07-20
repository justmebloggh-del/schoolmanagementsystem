import { Megaphone } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/dashboard/page-header";
import { AnnouncementDialog } from "@/app/(dashboard)/communication/announcement-dialog";
import type { AnnouncementAudience } from "@/types/database";

const AUDIENCE_LABEL: Record<AnnouncementAudience, string> = {
  all: "Everyone",
  staff: "Staff",
  students: "Students",
  parents: "Parents",
};

export default async function TeacherAnnouncementsPage() {
  const supabase = await createClient();
  const { data: announcements } = await supabase
    .from("announcements")
    .select("id, title, body, audience, published_at, author:created_by(full_name)")
    .is("deleted_at", null)
    .order("published_at", { ascending: false })
    .limit(50)
    .returns<
      {
        id: string;
        title: string;
        body: string;
        audience: AnnouncementAudience;
        published_at: string;
        author: { full_name: string } | null;
      }[]
    >();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Announcements"
        description="Post to your students or the whole school."
        actions={
          <AnnouncementDialog
            trigger={
              <Button>
                <Megaphone className="h-4 w-4" /> New Announcement
              </Button>
            }
          />
        }
      />

      {announcements && announcements.length > 0 ? (
        <div className="space-y-4">
          {announcements.map((a) => (
            <Card key={a.id}>
              <CardContent className="pt-6">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold">{a.title}</h3>
                  <Badge variant="secondary">{AUDIENCE_LABEL[a.audience]}</Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {new Date(a.published_at).toLocaleDateString()}
                  {a.author ? ` · ${a.author.full_name}` : ""}
                </p>
                <p className="mt-3 text-sm whitespace-pre-wrap">{a.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <p className="py-8 text-center text-sm text-muted-foreground">Nothing posted yet.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
