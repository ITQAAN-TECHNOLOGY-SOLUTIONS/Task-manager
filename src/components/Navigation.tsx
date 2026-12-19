"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Menu, Moon, Search, Sun, LogOut, Settings } from "lucide-react";
import { Sidebar } from "@/components/Sidebar";
import { NotificationBell } from "@/components/NotificationBell";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTheme } from "@/components/ThemeProvider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const pageTitles: Record<string, string> = {
  "/": "Dashboard",
  "/projects": "Projects",
  "/tasks": "Tasks",
  "/team": "Team",
  "/clients": "Clients",
  "/finance": "Finance",
  "/message": "Messages",
  "/reports": "Reports",
  "/settings": "Settings",
};

export default function Navigation({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const router = useRouter();
  const { theme, toggleTheme, t } = useTheme();

  useEffect(() => {
    if (status === "unauthenticated" && pathname !== "/login" && pathname !== "/register") router.push("/login");
  }, [status, pathname, router]);

  if (pathname === "/login" || pathname === "/register") return <>{children}</>;

  const currentPath = Object.keys(pageTitles).find((path) => path !== "/" && pathname.startsWith(path)) || "/";
  const userName = session?.user?.name || "User";
  const role = ((session?.user as { role?: string } | undefined)?.role || "Member").replaceAll("_", " ");

  return (
    <div className="flex h-screen overflow-hidden bg-[#f5f7f6] font-sans text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <aside className="relative z-40 hidden h-full lg:block">
        <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />
      </aside>

      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 z-40 bg-black/55 backdrop-blur-sm lg:hidden"
              aria-label="Close menu"
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="fixed inset-y-0 left-0 z-50 w-[254px] shadow-2xl lg:hidden"
            >
              <Sidebar collapsed={false} setCollapsed={() => undefined} isMobile onCloseMobile={() => setMobileMenuOpen(false)} />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-[74px] shrink-0 items-center gap-4 border-b border-slate-200/80 bg-white px-4 dark:border-slate-800 dark:bg-slate-900 sm:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileMenuOpen(true)}>
            <Menu className="h-5 w-5" />
          </Button>

          <div className="hidden min-w-36 items-center gap-3 sm:flex">
            <span className="h-5 w-1 rounded-full bg-emerald-800" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">{pageTitles[currentPath]}</h2>
          </div>

          <div className="mx-auto hidden w-full max-w-xl md:block">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder={t("search_placeholder")}
                className="h-10 rounded-full border-0 bg-slate-100 pl-11 pr-20 text-sm shadow-none focus-visible:ring-2 focus-visible:ring-emerald-700/25 dark:bg-slate-800"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[11px] text-slate-400">Ctrl + K</span>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <Button variant="ghost" size="icon" className="md:hidden">
              <Search className="h-5 w-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="h-9 w-9 rounded-full text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              title={theme === "dark" ? t("light_mode") : t("dark_mode")}
            >
              {theme === "dark" ? <Sun className="h-5 w-5 text-amber-400" /> : <Moon className="h-5 w-5 text-slate-600 dark:text-slate-300" />}
            </Button>
            <NotificationBell />
            <span className="hidden h-8 w-px bg-slate-200 dark:bg-slate-700 sm:block" />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex cursor-pointer items-center gap-2 rounded-lg p-1.5 transition-colors hover:bg-slate-100 focus:outline-none dark:hover:bg-slate-800">
                  <Avatar className="h-9 w-9">
                    <AvatarFallback className="bg-brand-deep text-xs font-bold text-white">
                      {userName.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden min-w-0 text-left lg:block">
                    <p className="max-w-28 truncate text-xs font-bold text-slate-900 dark:text-white">{userName}</p>
                    <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">{role}</p>
                  </div>
                  <ChevronDown className="hidden h-4 w-4 text-slate-400 lg:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-bold leading-none text-slate-900 dark:text-white">{userName}</p>
                    <p className="text-xs leading-none text-slate-500 dark:text-slate-400">{session?.user?.email || role}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push("/settings")} className="cursor-pointer">
                  <Settings className="mr-2 h-4 w-4" />
                  <span>{t("settings")}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => signOut({ callbackUrl: "/login" })}
                  className="cursor-pointer text-red-600 focus:bg-red-50 focus:text-red-700 dark:text-red-400 dark:focus:bg-red-950/50"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>{t("logout")}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 overflow-x-hidden overflow-y-auto px-4 py-5 sm:px-6 lg:px-7">
          <div className="mx-auto w-full max-w-[1600px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
