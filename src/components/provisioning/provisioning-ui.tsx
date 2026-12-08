"use client";

import { useState, useTransition, type ReactElement } from "react";
import { KeyRound, Printer, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  provisionParentAccountAction,
  provisionStaffAccountAction,
  provisionStudentAccountAction,
  resetAccountPasswordAction,
  setAccountActiveAction,
} from "@/features/provisioning/actions";
import { ASSIGNABLE_STAFF_ROLES, ROLE_LABELS } from "@/lib/roles";

interface Credentials {
  email: string;
  password: string;
}

function printCredentials(title: string, creds: Credentials) {
  const win = window.open("", "_blank", "width=420,height=420");
  if (!win) return;
  win.document.write(`<!doctype html><title>Login credentials</title>
    <body style="font-family:ui-sans-serif,system-ui;padding:24px">
    <h2 style="margin:0 0 4px">${title}</h2>
    <p style="margin:0 0 16px;color:#555">Gaffer portal login — change the password after first sign-in.</p>
    <p style="font-size:14px;margin:4px 0"><b>Username:</b> <code>${creds.email}</code></p>
    <p style="font-size:14px;margin:4px 0"><b>Temporary password:</b> <code>${creds.password}</code></p>
    </body>`);
  win.document.close();
  win.print();
}

function CredentialsView({ title, creds }: { title: string; creds: Credentials }) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Share these once — the password is not stored and cannot be shown again.
      </p>
      <div className="space-y-2 rounded-lg border bg-muted/40 p-3 font-mono text-sm">
        <p>
          <span className="text-muted-foreground">Username: </span>
          {creds.email}
        </p>
        <p>
          <span className="text-muted-foreground">Password: </span>
          {creds.password}
        </p>
      </div>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            navigator.clipboard.writeText(`Username: ${creds.email}\nPassword: ${creds.password}`);
            toast.success("Copied to clipboard");
          }}
        >
          Copy
        </Button>
        <Button variant="outline" size="sm" onClick={() => printCredentials(title, creds)}>
          <Printer className="h-3.5 w-3.5" /> Print
        </Button>
      </div>
    </div>
  );
}

export function ProvisionStudentButton({
  studentId,
  studentName,
}: {
  studentId: string;
  studentName: string;
}) {
  const [creds, setCreds] = useState<Credentials | null>(null);
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button>
            <UserPlus className="h-4 w-4" /> Create portal account
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Student portal account</DialogTitle>
        </DialogHeader>
        {creds ? (
          <CredentialsView title={studentName} creds={creds} />
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Creates a login for {studentName} with a generated username and
              temporary password. Students cannot register themselves.
            </p>
            <DialogFooter>
              <Button
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    const result = await provisionStudentAccountAction(studentId);
                    if (result.error || !result.email || !result.password) {
                      toast.error(result.error ?? "Failed");
                    } else {
                      setCreds({ email: result.email, password: result.password });
                    }
                  })
                }
              >
                {isPending ? "Creating..." : "Create account"}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function ResetPasswordButton({
  profileId,
  accountName,
}: {
  profileId: string;
  accountName: string;
}) {
  const [creds, setCreds] = useState<Credentials | null>(null);
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setCreds(null);
      }}
    >
      <DialogTrigger
        render={
          <Button variant="outline">
            <KeyRound className="h-4 w-4" /> Reset password
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reset password</DialogTitle>
        </DialogHeader>
        {creds ? (
          <CredentialsView title={accountName} creds={creds} />
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Generates a new temporary password for {accountName}. Their current
              password stops working immediately.
            </p>
            <DialogFooter>
              <Button
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    const result = await resetAccountPasswordAction(profileId);
                    if (result.error || !result.password) {
                      toast.error(result.error ?? "Failed");
                    } else {
                      setCreds({ email: result.email ?? "(unchanged)", password: result.password });
                    }
                  })
                }
              >
                {isPending ? "Resetting..." : "Reset password"}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function ToggleActiveButton({
  profileId,
  isActive,
}: {
  profileId: string;
  isActive: boolean;
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      variant={isActive ? "destructive" : "outline"}
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          try {
            await setAccountActiveAction(profileId, !isActive);
            toast.success(isActive ? "Account suspended" : "Account reactivated");
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed");
          }
        })
      }
    >
      {isPending ? "Saving..." : isActive ? "Suspend account" : "Reactivate account"}
    </Button>
  );
}

export function StaffAccountDialog({
  trigger,
  defaultRole = "teacher",
  lockRole = false,
  title = "New staff account",
}: {
  trigger: ReactElement;
  defaultRole?: string;
  lockRole?: boolean;
  title?: string;
}) {
  const [open, setOpen] = useState(false);
  const [creds, setCreds] = useState<Credentials | null>(null);
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<string>(defaultRole);
  const [isPending, startTransition] = useTransition();

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setCreds(null);
          setFullName("");
          setRole(defaultRole);
        }
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {creds ? (
          <CredentialsView title={fullName} creds={creds} />
        ) : (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="staff-name">Full name</Label>
              <Input
                id="staff-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Jane Mwangi"
              />
            </div>
            {!lockRole && (
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Select value={role} onValueChange={(v) => setRole(v ?? "teacher")}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ASSIGNABLE_STAFF_ROLES.map((r) => (
                      <SelectItem key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <DialogFooter>
              <Button
                disabled={isPending || !fullName.trim()}
                onClick={() =>
                  startTransition(async () => {
                    const result = await provisionStaffAccountAction(fullName, role);
                    if (result.error || !result.email || !result.password) {
                      toast.error(result.error ?? "Failed");
                    } else {
                      setCreds({ email: result.email, password: result.password });
                    }
                  })
                }
              >
                {isPending ? "Creating..." : "Create account"}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function ProvisionParentButton({ guardianId, guardianName }: { guardianId: string; guardianName: string }) {
  const [creds, setCreds] = useState<Credentials | null>(null);
  const [linked, setLinked] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="outline" size="sm">
            <UserPlus className="h-4 w-4" /> Create parent login
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Parent portal login</DialogTitle>
        </DialogHeader>
        {creds ? (
          <CredentialsView title={guardianName} creds={creds} />
        ) : linked ? (
          <p className="text-sm">
            {guardianName} already has a login ({linked}). This child has been added to it, and no new password was made.
          </p>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Creates a login for {guardianName} to see their children&apos;s fees, attendance and released results, and to pay fees online.
              The username is their email, or their phone number if there is no email.
            </p>
            <DialogFooter>
              <Button
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    const result = await provisionParentAccountAction(guardianId);
                    if (result.error) toast.error(result.error);
                    else if (result.linkedExisting && result.email) setLinked(result.email);
                    else if (result.email && result.password) setCreds({ email: result.email, password: result.password });
                  })
                }
              >
                {isPending ? "Creating..." : "Create login"}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
