import Link from "next/link";
import Image from "next/image";

export default function AppHeader() {
  return (
    <header className="border-b border-surface-border bg-black/20 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight">
          <Image src="/icon.png" alt="" width={28} height={28} className="rounded-lg" />
          <span className="gradient-text">Quiz Generator</span>
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link
            href="/browse"
            className="text-foreground/70 hover:text-foreground transition"
          >
            Browse
          </Link>
          <Link
            href="/create"
            className="text-foreground/70 hover:text-foreground transition"
          >
            Create
          </Link>
        </nav>
      </div>
    </header>
  );
}
