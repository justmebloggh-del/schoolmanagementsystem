import { Pencil, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/dashboard/page-header";
import { ItemDialog } from "./item-dialog";

export default async function InventoryPage() {
  const supabase = await createClient();
  const { data: items } = await supabase
    .from("inventory_items")
    .select("id, name, category, quantity, unit, location")
    .is("deleted_at", null)
    .order("name")
    .returns<
      {
        id: string;
        name: string;
        category: string | null;
        quantity: number;
        unit: string | null;
        location: string | null;
      }[]
    >();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Inventory"
        description="School property and stock levels."
        actions={
          <ItemDialog
            trigger={
              <Button>
                <Plus className="h-4 w-4" /> Add Item
              </Button>
            }
          />
        }
      />

      <Card>
        <CardContent className="pt-6">
          {items && items.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell>{item.category ?? "—"}</TableCell>
                    <TableCell>
                      {item.quantity}
                      {item.unit ? ` ${item.unit}` : ""}
                    </TableCell>
                    <TableCell>{item.location ?? "—"}</TableCell>
                    <TableCell>
                      <ItemDialog
                        itemId={item.id}
                        defaultValues={{
                          name: item.name,
                          category: item.category,
                          quantity: item.quantity,
                          unit: item.unit,
                          location: item.location,
                        }}
                        trigger={
                          <Button variant="ghost" size="icon-sm">
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        }
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No inventory items yet.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
