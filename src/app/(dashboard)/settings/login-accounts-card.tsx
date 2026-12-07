import Link from "next/link";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StaffAccountDialog } from "@/components/provisioning/provisioning-ui";

export function LoginAccountsCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Login accounts</CardTitle>
        <CardDescription>
          Create another administrator account (e.g. for the head teacher), or manage
          every account — password resets, deactivation — from the{" "}
          <Link href="/staff" className="text-primary underline">
            Staff directory
          </Link>
          .
        </CardDescription>
      </CardHeader>
      <CardContent>
        <StaffAccountDialog
          defaultRole="administrator"
          lockRole
          title="New administrator account"
          trigger={
            <Button variant="outline">
              <UserPlus className="h-4 w-4" /> Create an additional administrator
            </Button>
          }
        />
      </CardContent>
    </Card>
  );
}
