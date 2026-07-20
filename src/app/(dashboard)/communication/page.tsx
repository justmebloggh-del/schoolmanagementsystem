import { Megaphone } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/dashboard/page-header";
import type { AnnouncementAudience } from "@/types/database";
import { AnnouncementDialog } from "./announcement-dialog";
import { DeleteAnnouncementButton } from "./delete-announcement-button";

const AUDIENCE_LABEL: Record<AnnouncementAudience, string> = {
  all: "Everyone",
  staff: "Staff",
  students: "Students",
  parents: "Parents",
};

export default async function CommunicationPage() {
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
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Communication"
        description="Announcements on the school notice board."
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
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">{a.title}</h3>
                      <Badge variant="secondary">{AUDIENCE_LABEL[a.audience]}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {new Date(a.published_at).toLocaleDateString()}
                      {a.author ? ` · ${a.author.full_name}` : ""}
                    </p>
                  </div>
                  <DeleteAnnouncementButton announcementId={a.id} title={a.title} />
                </div>
                <p className="mt-3 text-sm whitespace-pre-wrap">{a.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <p className="py-10 text-center text-sm text-muted-foreground">
              No announcements yet. Publish one to reach your school.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
