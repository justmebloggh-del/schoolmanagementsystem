import { Bus, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/dashboard/page-header";
import { RouteDialog, VehicleDialog } from "./transport-dialogs";

const fmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export default async function TransportPage() {
  const supabase = await createClient();
  const [{ data: routes }, { data: vehicles }] = await Promise.all([
    supabase
      .from("transport_routes")
      .select("id, name, description, fare")
      .is("deleted_at", null)
      .order("name")
      .returns<
        { id: string; name: string; description: string | null; fare: number | null }[]
      >(),
    supabase
      .from("transport_vehicles")
      .select("id, plate_number, capacity, driver_name, driver_phone, route:route_id(name)")
      .is("deleted_at", null)
      .order("plate_number")
      .returns<
        {
          id: string;
          plate_number: string;
          capacity: number | null;
          driver_name: string | null;
          driver_phone: string | null;
          route: { name: string } | null;
        }[]
      >(),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Transport"
        description="Routes and the vehicles that serve them."
        actions={
          <div className="flex gap-2">
            <RouteDialog
              trigger={
                <Button variant="outline">
                  <Plus className="h-4 w-4" /> New Route
                </Button>
              }
            />
            <VehicleDialog
              routes={routes ?? []}
              trigger={
                <Button>
                  <Bus className="h-4 w-4" /> New Vehicle
                </Button>
              }
            />
          </div>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Routes</CardTitle>
        </CardHeader>
        <CardContent>
          {routes && routes.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Fare</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {routes.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.name}</TableCell>
                    <TableCell>{r.description ?? "—"}</TableCell>
                    <TableCell>{r.fare != null ? fmt.format(r.fare) : "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No routes yet.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Vehicles</CardTitle>
        </CardHeader>
        <CardContent>
          {vehicles && vehicles.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Plate</TableHead>
                  <TableHead>Route</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead>Driver</TableHead>
                  <TableHead>Phone</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vehicles.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell className="font-medium">{v.plate_number}</TableCell>
                    <TableCell>{v.route?.name ?? "Unassigned"}</TableCell>
                    <TableCell>{v.capacity ?? "—"}</TableCell>
                    <TableCell>{v.driver_name ?? "—"}</TableCell>
                    <TableCell>{v.driver_phone ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No vehicles yet.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
