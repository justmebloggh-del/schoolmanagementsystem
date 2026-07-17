"use client";

import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { Card, CardContent } from "@/components/ui/card";
import { ApplicationFields } from "@/components/admissions/application-fields";
import { createApplicationAction } from "@/features/admissions/actions";
import { applicationSchema, type ApplicationInput } from "@/features/admissions/validations";

export function StaffApplicationForm() {
  const [isPending, startTransition] = useTransition();
  const form = useForm<ApplicationInput>({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      dateOfBirth: "",
      applyingForLevel: "",
      address: "",
      guardianName: "",
      guardianRelationship: "",
      guardianPhone: "",
      guardianEmail: "",
      notes: "",
    },
  });

  function onSubmit(values: ApplicationInput) {
    const formData = new FormData();
    Object.entries(values).forEach(([key, value]) => {
      if (value) formData.set(key, value);
    });

    startTransition(async () => {
      const result = await createApplicationAction({}, formData);
      if (result?.error) {
        toast.error(result.error);
      }
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardContent className="space-y-6 pt-6">
            <ApplicationFields control={form.control} />
          </CardContent>
        </Card>
        <div className="flex justify-end">
          <Button type="submit" disabled={isPending}>
            {isPending ? "Saving..." : "Log application"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
