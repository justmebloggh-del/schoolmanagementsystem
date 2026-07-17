const SCHOOL_TYPES = [
  "Private Schools",
  "Basic Schools",
  "Senior High Schools",
  "Universities",
  "Training Institutes",
  "Church Schools",
  "International Schools",
];

export function Trust() {
  return (
    <section className="border-b bg-muted/30 py-12">
      <div className="mx-auto max-w-6xl px-6">
        <p className="text-center text-sm font-medium text-muted-foreground">
          Built for every kind of institution across Ghana
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {SCHOOL_TYPES.map((type) => (
            <span
              key={type}
              className="rounded-full border bg-background px-4 py-1.5 text-sm text-foreground/80"
            >
              {type}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
