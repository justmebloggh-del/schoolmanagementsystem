import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export default function ApplyLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center bg-muted/40 px-4 py-12">
      <Link href="/" className="mb-8 text-xl font-bold text-primary">
        <Logo height={40} />
      </Link>
      <div className="w-full max-w-xl">{children}</div>
    </div>
  );
}
