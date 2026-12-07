"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Building2, KeyRound, ArrowLeft } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { joinSchool, signUpSchoolOwner } from "@/features/auth/actions";
import {
  joinSchoolSchema,
  signUpSchema,
  SELF_JOIN_ROLES,
  SELF_JOIN_ROLE_LABELS,
  type JoinSchoolInput,
  type SignUpInput,
} from "@/features/auth/validations";

type Mode = "choose" | "create" | "join";

export default function SignUpPage() {
  const [mode, setMode] = useState<Mode>("choose");

  if (mode === "choose") {
    return (
      <div className="space-y-4">
        <div className="text-center">
          <h1 className="text-xl font-semibold">Get started with Gaffer</h1>
          <p className="text-sm text-muted-foreground">Choose how you&apos;d like to continue</p>
        </div>
        <button
          type="button"
          onClick={() => setMode("create")}
          className="flex w-full items-center gap-4 rounded-lg border bg-background p-4 text-left transition-colors hover:border-primary hover:bg-primary/5"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <div className="font-medium">Create a new school</div>
            <div className="text-sm text-muted-foreground">
              Set up a fresh Gaffer workspace as the School Owner
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setMode("join")}
          className="flex w-full items-center gap-4 rounded-lg border bg-background p-4 text-left transition-colors hover:border-secondary hover:bg-green-100"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <div className="font-medium">Join an existing school</div>
            <div className="text-sm text-muted-foreground">
              Use the join code your school administrator gave you
            </div>
          </div>
        </button>
        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/sign-in" className="font-medium text-primary underline">
            Sign in
          </Link>
        </p>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <button
          type="button"
          onClick={() => setMode("choose")}
          className="mb-2 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back
        </button>
        <CardTitle>
          {mode === "create" ? "Create your school's workspace" : "Join your school"}
        </CardTitle>
        <CardDescription>
          {mode === "create"
            ? "Start your 7-day trial. No card required."
            : "Enter the join code your school shared with you. An admin will need to approve your request before you get access."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {mode === "create" ? <CreateSchoolForm /> : <JoinSchoolForm />}
      </CardContent>
    </Card>
  );
}

function CreateSchoolForm() {
  const [isPending, startTransition] = useTransition();
  const form = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { schoolName: "", fullName: "", email: "", password: "", referralCode: "" },
  });

  function onSubmit(values: SignUpInput) {
    const formData = new FormData();
    Object.entries(values).forEach(([key, value]) => formData.set(key, value));

    startTransition(async () => {
      const result = await signUpSchoolOwner({}, formData);
      if (result?.error) {
        toast.error(result.error);
      }
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="schoolName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>School name</FormLabel>
              <FormControl>
                <Input placeholder="Aburi Presby Basic School" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="fullName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Your full name</FormLabel>
              <FormControl>
                <Input placeholder="Ama Serwaa" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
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
        <FormField
          control={form.control}
          name="referralCode"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Referral code (optional)</FormLabel>
              <FormControl>
                <Input placeholder="e.g. 8732FE72" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? "Creating workspace..." : "Create workspace"}
        </Button>
      </form>
    </Form>
  );
}

function JoinSchoolForm() {
  const [isPending, startTransition] = useTransition();
  const form = useForm<JoinSchoolInput>({
    resolver: zodResolver(joinSchoolSchema),
    defaultValues: {
      joinCode: "",
      requestedRole: "teacher",
      fullName: "",
      email: "",
      password: "",
    },
  });

  function onSubmit(values: JoinSchoolInput) {
    const formData = new FormData();
    Object.entries(values).forEach(([key, value]) => formData.set(key, value));

    startTransition(async () => {
      const result = await joinSchool({}, formData);
      if (result?.error) {
        toast.error(result.error);
      }
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="joinCode"
          render={({ field }) => (
            <FormItem>
              <FormLabel>School join code</FormLabel>
              <FormControl>
                <Input
                  placeholder="ABC123"
                  className="uppercase tracking-widest"
                  maxLength={6}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="requestedRole"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Your role</FormLabel>
              <Select onValueChange={field.onChange} value={field.value ?? ""}>
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select your role" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {SELF_JOIN_ROLES.map((role) => (
                    <SelectItem key={role} value={role}>
                      {SELF_JOIN_ROLE_LABELS[role]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="fullName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Your full name</FormLabel>
              <FormControl>
                <Input placeholder="Kofi Mensah" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input type="email" placeholder="you@example.com" {...field} />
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
          {isPending ? "Submitting request..." : "Request to join"}
        </Button>
      </form>
    </Form>
  );
}
