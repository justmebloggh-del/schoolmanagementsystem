"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateSchoolProfileAction } from "@/features/school/actions";

export function SchoolProfileCard({
  motto,
  headKgPrimaryName,
  headKgPrimaryTitle,
  headJhsName,
  headJhsTitle,
  admissionNumberPrefix,
}: {
  motto: string | null;
  headKgPrimaryName: string | null;
  headKgPrimaryTitle: string;
  headJhsName: string | null;
  headJhsTitle: string;
  admissionNumberPrefix: string;
}) {
  const [isPending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await updateSchoolProfileAction({}, formData);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("School profile updated");
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>School profile</CardTitle>
        <CardDescription>
          Motto and heads of school appear on report cards. Ghanaian basic schools
          typically have a Headteacher over KG &amp; Primary and a separate
          Headmaster/Headmistress over JHS — each section&apos;s report card shows the
          right one.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="motto">School motto</Label>
            <Input id="motto" name="motto" defaultValue={motto ?? undefined} placeholder="Knowledge is Power" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-3 rounded-lg border p-3">
              <p className="text-sm font-medium">KG &amp; Primary</p>
              <div className="space-y-1.5">
                <Label htmlFor="headKgPrimaryName">Head&apos;s name</Label>
                <Input
                  id="headKgPrimaryName"
                  name="headKgPrimaryName"
                  defaultValue={headKgPrimaryName ?? undefined}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="headKgPrimaryTitle">Title</Label>
                <Input
                  id="headKgPrimaryTitle"
                  name="headKgPrimaryTitle"
                  defaultValue={headKgPrimaryTitle}
                />
              </div>
            </div>
            <div className="space-y-3 rounded-lg border p-3">
              <p className="text-sm font-medium">JHS</p>
              <div className="space-y-1.5">
                <Label htmlFor="headJhsName">Head&apos;s name</Label>
                <Input id="headJhsName" name="headJhsName" defaultValue={headJhsName ?? undefined} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="headJhsTitle">Title</Label>
                <Input
                  id="headJhsTitle"
                  name="headJhsTitle"
                  defaultValue={headJhsTitle}
                  placeholder="Headmaster or Headmistress"
                />
              </div>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="admissionNumberPrefix">Admission number prefix</Label>
            <Input
              id="admissionNumberPrefix"
              name="admissionNumberPrefix"
              defaultValue={admissionNumberPrefix}
              placeholder="STU-"
              className="w-40"
            />
            <p className="text-xs text-muted-foreground">
              Used to suggest the next admission number when admitting a pupil (e.g.{" "}
              {admissionNumberPrefix}0001) — still editable per pupil.
            </p>
          </div>
          <Button type="submit" disabled={isPending}>
            {isPending ? "Saving..." : "Save school profile"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
