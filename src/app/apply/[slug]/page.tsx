import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ApplicationForm } from "./application-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: school } = await supabase.rpc("get_public_school", { p_slug: slug }).maybeSingle();
  return { title: school ? `Apply to ${school.name}` : "Apply" };
}

export default async function ApplyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: school } = await supabase.rpc("get_public_school", { p_slug: slug }).maybeSingle();

  if (!school) {
    notFound();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Apply to {school.name}</CardTitle>
        <CardDescription>
          Fill out the form below to submit an application. The school will review
          it and get back to you.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ApplicationForm slug={slug} />
      </CardContent>
    </Card>
  );
}
