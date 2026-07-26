import Link from "next/link";
import { ThemeSwitcher } from "@/components/theme-switcher";

export function AppHeader() {
  return (
    <header className="border-b border-border">
      <div className="container flex h-16 items-center justify-between">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          Trading UI Lab
        </Link>
        <ThemeSwitcher />
      </div>
    </header>
  );
}
