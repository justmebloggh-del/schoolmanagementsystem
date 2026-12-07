"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { signIn, verifyMfaChallengeAction } from "@/features/auth/actions";
import { verifyBackupCodeAction } from "@/features/security/mfa-actions";
import { signInSchema, type SignInInput } from "@/features/auth/validations";

export default function SignInPage() {
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);

  if (mfaFactorId) {
    return <MfaChallengeForm factorId={mfaFactorId} />;
  }

  return <PasswordForm onMfaRequired={setMfaFactorId} />;
}

function PasswordForm({ onMfaRequired }: { onMfaRequired: (factorId: string) => void }) {
  const [isPending, startTransition] = useTransition();
  const form = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  function onSubmit(values: SignInInput) {
    const formData = new FormData();
    Object.entries(values).forEach(([key, value]) => formData.set(key, value));

    startTransition(async () => {
      const result = await signIn({}, formData);
      if (result?.error) {
        toast.error(result.error);
      } else if (result?.mfaRequired && result.factorId) {
        onMfaRequired(result.factorId);
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Sign in to Gaffer</CardTitle>
        <CardDescription>Welcome back. Enter your details below.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="you@school.edu.gh" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <Input type="password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? "Signing in..." : "Sign in"}
            </Button>
          </form>
        </Form>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Don&apos;t have a workspace yet?{" "}
          <Link href="/sign-up" className="font-medium text-primary underline">
            Create one
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

function MfaChallengeForm({ factorId }: { factorId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [useBackupCode, setUseBackupCode] = useState(false);
  const [code, setCode] = useState("");

  function onSubmit() {
    startTransition(async () => {
      if (useBackupCode) {
        const result = await verifyBackupCodeAction(code);
        if (result.error) toast.error(result.error);
        else router.push("/portal");
        return;
      }

      const result = await verifyMfaChallengeAction(factorId, code);
      if (result?.error) toast.error(result.error);
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Two-factor verification</CardTitle>
        <CardDescription>
          {useBackupCode
            ? "Enter one of your saved backup codes."
            : "Enter the 6-digit code from your authenticator app."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Input
          autoFocus
          placeholder={useBackupCode ? "xxxxx-xxxxx" : "123456"}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") onSubmit();
          }}
        />
        <Button className="w-full" disabled={isPending || !code.trim()} onClick={onSubmit}>
          {isPending ? "Verifying..." : "Verify"}
        </Button>
        <button
          type="button"
          className="w-full text-center text-sm text-muted-foreground underline"
          onClick={() => {
            setUseBackupCode((v) => !v);
            setCode("");
          }}
        >
          {useBackupCode ? "Use an authenticator code instead" : "Use a backup code instead"}
        </button>
      </CardContent>
    </Card>
  );
}
