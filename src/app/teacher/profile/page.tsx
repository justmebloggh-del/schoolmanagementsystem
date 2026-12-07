import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageHeader } from "@/components/dashboard/page-header";
import { SignatureUpload } from "@/components/dashboard/signature-upload";
import { updateOwnSignatureAction } from "@/features/staff-signature/actions";

export default async function TeacherSignaturePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Not signed in.</p>;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, signature_url, school_id")
    .eq("id", user.id)
    .single<{ full_name: string; signature_url: string | null; school_id: string | null }>();

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader
        title="My Signature"
        description="Shown on report cards for classes you teach."
      />

      <Card>
        <CardHeader>
          <CardTitle>Scanned signature</CardTitle>
          <CardDescription>
            Upload a clear image of your signature — PNG or JPG, up to 1 MB.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {profile?.school_id ? (
            <SignatureUpload
              path={`${profile.school_id}/staff/${user.id}`}
              currentUrl={profile.signature_url}
              label="Your signature"
              onUploaded={(url) => updateOwnSignatureAction(url)}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              Your account isn&apos;t linked to a school yet.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
