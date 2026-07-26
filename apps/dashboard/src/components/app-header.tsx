import Link from "next/link";
import { SettingsMenu } from "@/components/settings-menu";

export function AppHeader() {
  return (
    <header className="border-b border-border">
      <div className="container flex h-16 items-center justify-between">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          Trading UI Lab
        </Link>
        <SettingsMenu />
      </div>
    </header>
  );
}
