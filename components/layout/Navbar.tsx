"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Wifi,
  WifiOff,
  FileCheck2,
  Menu,
  Minimize2,
  Combine,
  Scissors,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const NAV_ITEMS = [
  { href: "/compress", label: "Kompres", icon: Minimize2 },
  { href: "/merge", label: "Gabung", icon: Combine },
  { href: "/split", label: "Pisah", icon: Scissors },
  { href: "/privacy", label: "Privasi" },
  { href: "/about", label: "Tentang" },
];

const TOOL_ITEMS = NAV_ITEMS.slice(0, 3);
const INFO_ITEMS = NAV_ITEMS.slice(3);

export function Navbar() {
  const pathname = usePathname();
  const [isOnline, setIsOnline] = useState<boolean>(true);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 shadow-sm backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3 sm:px-6 lg:px-8 md:flex-row md:items-center md:justify-between">
        <div className="flex w-full items-center justify-between gap-3 md:w-auto">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 font-semibold tracking-tight text-foreground"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <FileCheck2 className="h-4 w-4" />
            </span>
            <span>MandiriPDF</span>
          </Link>

          <div className="flex items-center gap-2 lg:hidden">
            <div
              className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium min-[400px]:flex ${
                isOnline
                  ? "border-amber-200 bg-amber-50 text-amber-800"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800"
              }`}
              title={isOnline ? "Terhubung ke internet" : "Mode offline"}
            >
              {isOnline ? (
                <>
                  <Wifi className="h-3.5 w-3.5" />
                  <span>Online</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5" />
                  <span>Offline</span>
                </>
              )}
            </div>

            <Sheet>
              <SheetTrigger
                className="lg:hidden"
                render={
                  <Button
                    variant="outline"
                    size="icon-lg"
                    aria-label="Buka menu lainnya"
                  />
                }
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </SheetTrigger>
              <SheetContent side="right" className="w-[min(20rem,85vw)]">
                <SheetHeader className="border-b border-border">
                  <SheetTitle>Menu</SheetTitle>
                  <SheetDescription>Info tentang MandiriPDF.</SheetDescription>
                </SheetHeader>
                <nav className="flex flex-col gap-1 px-4">
                  {INFO_ITEMS.map((item) => {
                    const active =
                      pathname === item.href || pathname === `${item.href}/`;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`rounded-lg px-3 py-3 font-medium transition-colors ${
                          active
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        <nav
          aria-label="Pilih alat PDF"
          className="grid w-full grid-cols-3 gap-2 md:w-auto md:flex md:items-center"
        >
          {TOOL_ITEMS.map((item) => {
            const active =
              pathname === item.href || pathname === `${item.href}/`;
            const Icon = item.icon ?? FileCheck2;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition-colors sm:px-3 sm:text-sm ${
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "border border-border bg-card text-foreground hover:bg-muted"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
                <span className="hidden sm:inline">PDF</span>
              </Link>
            );
          })}
        </nav>

        <nav aria-label="Info" className="hidden items-center gap-1 lg:flex">
          {INFO_ITEMS.map((item) => {
            const active =
              pathname === item.href || pathname === `${item.href}/`;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div
          className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium lg:flex ${
            isOnline
              ? "border-amber-200 bg-amber-50 text-amber-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
          title={isOnline ? "Terhubung ke internet" : "Mode offline"}
        >
          {isOnline ? (
            <>
              <Wifi className="h-3.5 w-3.5" />
              <span>Online</span>
            </>
          ) : (
            <>
              <WifiOff className="h-3.5 w-3.5" />
              <span>Offline</span>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
