import { Nav } from "@/components/marketing/nav";
import { Footer } from "@/components/marketing/footer";
import { KenteStrip } from "@/components/brand/kente-strip";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Nav />
      <KenteStrip size="sm" />
      <main className="flex-1">{children}</main>
      <KenteStrip size="md" />
      <Footer />
    </div>
  );
}
