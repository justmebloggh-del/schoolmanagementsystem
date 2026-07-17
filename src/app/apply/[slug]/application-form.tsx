"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { ApplicationFields } from "@/components/admissions/application-fields";
import { submitApplicationAction } from "@/features/admissions/actions";
import { applicationSchema, type ApplicationInput } from "@/features/admissions/validations";

export function ApplicationForm({ slug }: { slug: string }) {
  const [isPending, startTransition] = useTransition();
  const [submitted, setSubmitted] = useState(false);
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
      const result = await submitApplicationAction(slug, {}, formData);
      if (result.error) {
        toast.error(result.error);
      } else {
        setSubmitted(true);
      }
    });
  }

  if (submitted) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center">
        <CheckCircle2 className="h-10 w-10 text-secondary" />
        <p className="font-medium">Application submitted</p>
        <p className="text-sm text-muted-foreground">
          The school will review your application and contact you using the details
          you provided.
        </p>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <ApplicationFields control={form.control} />
        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? "Submitting..." : "Submit application"}
        </Button>
      </form>
    </Form>
  );
}
