import type { Metadata } from "next";

export const metadata: Metadata = { title: "Blog" };

export default function BlogPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-20">
      <h1 className="text-3xl font-semibold">Blog</h1>
      <p className="mt-4 text-muted-foreground">
        Notes on running a school well. Our first posts are on the way.
      </p>
    </div>
  );
}
