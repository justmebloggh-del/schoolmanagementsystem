import { CalendarPlus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/dashboard/page-header";
import type { EventCategory } from "@/types/database";
import { EventDialog } from "./event-dialog";

const CATEGORY_LABEL: Record<EventCategory, string> = {
  academic: "Academic",
  exam: "Exam",
  holiday: "Holiday",
  meeting: "Meeting",
  sports: "Sports",
  other: "Other",
};

const CATEGORY_VARIANT: Record<
  EventCategory,
  "default" | "secondary" | "destructive" | "outline"
> = {
  academic: "default",
  exam: "destructive",
  holiday: "secondary",
  meeting: "outline",
  sports: "secondary",
  other: "outline",
};

export default async function CalendarPage() {
  const today = new Date().toISOString().slice(0, 10);
  const supabase = await createClient();
  const [{ data: upcoming }, { data: past }] = await Promise.all([
    supabase
      .from("school_events")
      .select("id, title, description, category, starts_on, ends_on")
      .is("deleted_at", null)
      .gte("starts_on", today)
      .order("starts_on")
      .returns<
        {
          id: string;
          title: string;
          description: string | null;
          category: EventCategory;
          starts_on: string;
          ends_on: string | null;
        }[]
      >(),
    supabase
      .from("school_events")
      .select("id, title, category, starts_on, ends_on")
      .is("deleted_at", null)
      .lt("starts_on", today)
      .order("starts_on", { ascending: false })
      .limit(10)
      .returns<
        {
          id: string;
          title: string;
          category: EventCategory;
          starts_on: string;
          ends_on: string | null;
        }[]
      >(),
  ]);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Calendar"
        description="Upcoming events across the school year."
        actions={
          <EventDialog
            trigger={
              <Button>
                <CalendarPlus className="h-4 w-4" /> New Event
              </Button>
            }
          />
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Upcoming</CardTitle>
        </CardHeader>
        <CardContent>
          {upcoming && upcoming.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {upcoming.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="whitespace-nowrap">
                      {e.starts_on}
                      {e.ends_on ? ` → ${e.ends_on}` : ""}
                    </TableCell>
                    <TableCell className="font-medium">{e.title}</TableCell>
                    <TableCell>
                      <Badge variant={CATEGORY_VARIANT[e.category]}>
                        {CATEGORY_LABEL[e.category]}
                      </Badge>
                    </TableCell>
                    <TableCell>{e.description ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Nothing scheduled yet.
            </p>
          )}
        </CardContent>
      </Card>

      {past && past.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Recent past events</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead>Category</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {past.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="whitespace-nowrap">{e.starts_on}</TableCell>
                    <TableCell className="font-medium">{e.title}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{CATEGORY_LABEL[e.category]}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
