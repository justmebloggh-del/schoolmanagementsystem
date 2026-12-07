"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createAcademicYearAction,
  setCurrentTermAction,
  updateTermAction,
} from "@/features/academic-years/actions";

export interface TermSummary {
  id: string;
  academic_year_id: string;
  name: string;
  term_number: number;
  starts_on: string | null;
  ends_on: string | null;
  is_current: boolean;
}

export interface AcademicYearSummary {
  id: string;
  name: string;
  starts_on: string | null;
  ends_on: string | null;
  terms: TermSummary[];
}

function TermRow({ term }: { term: TermSummary }) {
  const [isPending, startTransition] = useTransition();

  function onSetCurrent() {
    startTransition(async () => {
      const result = await setCurrentTermAction(term.id);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success(`${term.name} is now the current term`);
      }
    });
  }

  function onSaveDates(formData: FormData) {
    formData.set("academicYearId", term.academic_year_id);
    formData.set("name", term.name);
    formData.set("termNumber", String(term.term_number));

    startTransition(async () => {
      const result = await updateTermAction(term.id, {}, formData);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success(`${term.name} dates saved`);
      }
    });
  }

  return (
    <form
      action={onSaveDates}
      className="flex flex-wrap items-end gap-3 border-t py-3 first:border-t-0 first:pt-0"
    >
      <div className="min-w-[7rem] space-y-1">
        <span className="flex items-center gap-2 text-sm font-medium">
          {term.name}
          {term.is_current && <Badge>Current</Badge>}
        </span>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`starts-${term.id}`} className="text-xs">
          Starts
        </Label>
        <Input
          id={`starts-${term.id}`}
          name="startsOn"
          type="date"
          defaultValue={term.starts_on ?? undefined}
          className="h-8"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`ends-${term.id}`} className="text-xs">
          Ends
        </Label>
        <Input
          id={`ends-${term.id}`}
          name="endsOn"
          type="date"
          defaultValue={term.ends_on ?? undefined}
          className="h-8"
        />
      </div>
      <Button type="submit" variant="outline" size="sm" disabled={isPending}>
        Save dates
      </Button>
      {!term.is_current && (
        <Button type="button" size="sm" disabled={isPending} onClick={onSetCurrent}>
          Make current
        </Button>
      )}
    </form>
  );
}

export function AcademicTermsCard({ academicYears }: { academicYears: AcademicYearSummary[] }) {
  const [isPending, startTransition] = useTransition();

  function onCreateYear(formData: FormData) {
    startTransition(async () => {
      const result = await createAcademicYearAction({}, formData);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Academic year created with Term 1-3");
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Academic terms</CardTitle>
        <CardDescription>
          Add each academic year — its three terms are created automatically. Mark the
          term that&apos;s currently running so scores, attendance, and report cards
          default to it.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <form action={onCreateYear} className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="year-name">Academic year</Label>
            <Input id="year-name" name="name" placeholder="2025/2026" required className="h-9 w-40" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="year-starts" className="text-xs">
              Starts
            </Label>
            <Input id="year-starts" name="startsOn" type="date" className="h-9" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="year-ends" className="text-xs">
              Ends
            </Label>
            <Input id="year-ends" name="endsOn" type="date" className="h-9" />
          </div>
          <Button type="submit" disabled={isPending}>
            Add academic year
          </Button>
        </form>

        {academicYears.length > 0 ? (
          <div className="space-y-6">
            {academicYears.map((year) => (
              <div key={year.id} className="rounded-lg border p-4">
                <p className="mb-1 font-medium">{year.name}</p>
                <div>
                  {year.terms
                    .slice()
                    .sort((a, b) => a.term_number - b.term_number)
                    .map((term) => (
                      <TermRow key={term.id} term={term} />
                    ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            No academic years yet — add one above to get started.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
