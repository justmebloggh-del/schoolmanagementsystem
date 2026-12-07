"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { updateGradingScaleAction } from "@/features/grading-scales/actions";
import type { GradingBand, GradingScaleType } from "@/types/database";

function emptyBand(): GradingBand {
  return { min: 0, max: 0, grade: "", remark: "" };
}

function ScaleEditor({
  scaleType,
  title,
  description,
  initialBands,
}: {
  scaleType: GradingScaleType;
  title: string;
  description: string;
  initialBands: GradingBand[];
}) {
  const [bands, setBands] = useState<GradingBand[]>(
    initialBands.length > 0 ? initialBands : [emptyBand()],
  );
  const [isPending, startTransition] = useTransition();

  function updateBand(index: number, field: keyof GradingBand, value: string) {
    setBands((prev) =>
      prev.map((b, i) =>
        i === index
          ? { ...b, [field]: field === "min" || field === "max" ? Number(value) : value }
          : b,
      ),
    );
  }

  function addBand() {
    setBands((prev) => [...prev, emptyBand()]);
  }

  function removeBand(index: number) {
    setBands((prev) => prev.filter((_, i) => i !== index));
  }

  function onSave() {
    startTransition(async () => {
      const result = await updateGradingScaleAction({ scaleType, bands });
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success(`${title} scale saved`);
      }
    });
  }

  return (
    <div className="rounded-lg border p-4">
      <p className="font-medium">{title}</p>
      <p className="mb-3 text-xs text-muted-foreground">{description}</p>
      <div className="space-y-2">
        <div className="grid grid-cols-[1fr_1fr_1fr_2fr_2rem] gap-2 text-xs font-medium text-muted-foreground">
          <span>Min %</span>
          <span>Max %</span>
          <span>Grade</span>
          <span>Remark</span>
          <span />
        </div>
        {bands.map((band, i) => (
          <div key={i} className="grid grid-cols-[1fr_1fr_1fr_2fr_2rem] gap-2">
            <Input
              type="number"
              min={0}
              max={100}
              value={band.min}
              onChange={(e) => updateBand(i, "min", e.target.value)}
              className="h-8"
            />
            <Input
              type="number"
              min={0}
              max={100}
              value={band.max}
              onChange={(e) => updateBand(i, "max", e.target.value)}
              className="h-8"
            />
            <Input
              value={band.grade}
              onChange={(e) => updateBand(i, "grade", e.target.value)}
              className="h-8"
            />
            <Input
              value={band.remark}
              onChange={(e) => updateBand(i, "remark", e.target.value)}
              className="h-8"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => removeBand(i)}
              disabled={bands.length <= 1}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <Button type="button" variant="outline" size="sm" onClick={addBand}>
          <Plus className="h-3.5 w-3.5" /> Add band
        </Button>
        <Button type="button" size="sm" onClick={onSave} disabled={isPending}>
          {isPending ? "Saving..." : `Save ${title} scale`}
        </Button>
      </div>
    </div>
  );
}

export function GradingScalesCard({
  kgPrimaryBands,
  jhsBands,
}: {
  kgPrimaryBands: GradingBand[];
  jhsBands: GradingBand[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Grading scales</CardTitle>
        <CardDescription>
          Score bands, grades, and remarks used on report cards and the Scores page.
          KG & Primary and JHS have independent scales — edit boundaries freely.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-2">
          <ScaleEditor
            scaleType="kg_primary"
            title="KG & Primary"
            description="Applies to KG 1-2 and Basic 1-6."
            initialBands={kgPrimaryBands}
          />
          <ScaleEditor
            scaleType="jhs"
            title="JHS"
            description="Applies to JHS 1-3."
            initialBands={jhsBands}
          />
        </div>
      </CardContent>
    </Card>
  );
}
