"use client";

import { useState, useTransition, type ReactElement } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { createRouteAction, createVehicleAction } from "@/features/transport/actions";

export function RouteDialog({ trigger }: { trigger: ReactElement }) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await createRouteAction({}, formData);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Route created");
        setOpen(false);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New route</DialogTitle>
        </DialogHeader>
        <form action={onSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="name">Route name</Label>
            <Input id="name" name="name" placeholder="City Centre Loop" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Input id="description" name="description" placeholder="Stops, area covered..." />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="fare">Fare (per term)</Label>
            <Input id="fare" name="fare" type="number" min="0" step="0.01" className="w-40" />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : "Create route"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function VehicleDialog({
  trigger,
  routes,
}: {
  trigger: ReactElement;
  routes: { id: string; name: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [routeId, setRouteId] = useState("");

  function onSubmit(formData: FormData) {
    if (routeId && routeId !== "__none__") {
      formData.set("routeId", routeId);
    }

    startTransition(async () => {
      const result = await createVehicleAction({}, formData);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Vehicle added");
        setOpen(false);
      }
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setRouteId("");
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New vehicle</DialogTitle>
        </DialogHeader>
        <form action={onSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="plateNumber">Plate number</Label>
              <Input id="plateNumber" name="plateNumber" placeholder="T 123 ABC" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="capacity">Capacity</Label>
              <Input id="capacity" name="capacity" type="number" min="1" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Route</Label>
            <Select value={routeId} onValueChange={(v) => setRouteId(v ?? "")}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Unassigned" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">Unassigned</SelectItem>
                {routes.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="driverName">Driver name</Label>
              <Input id="driverName" name="driverName" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="driverPhone">Driver phone</Label>
              <Input id="driverPhone" name="driverPhone" />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : "Add vehicle"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
