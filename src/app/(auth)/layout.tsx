import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted/40 px-4 py-12">
      <Link href="/" className="mb-8 text-xl font-bold text-primary">
        <Logo height={56} priority />
      </Link>
      <div className="w-full max-w-md">{children}</div>
    </div>
  );
}
