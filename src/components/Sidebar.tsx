"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  BarChart2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FolderKanban,
  History,
  LayoutDashboard,
  MessageSquare,
  Settings,
  Users,
  Wallet,
} from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  isMobile?: boolean;
  onCloseMobile?: () => void;
}

export function Sidebar({ collapsed, setCollapsed, isMobile, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const { t } = useTheme();
  const { data: session, status } = useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const expanded = !collapsed || isMobile;

  const navItems = [
    { name: t("dashboard"), href: "/", icon: LayoutDashboard, roles: ["ADMIN", "MANAGER"] },
    { name: t("projects"), href: "/projects", icon: FolderKanban, roles: ["ADMIN", "MANAGER"] },
    { name: t("tasks"), href: "/tasks", icon: ClipboardList, roles: ["ADMIN", "MANAGER", "TEAM_MEMBER"] },
    { name: t("activity"), href: "/activity", icon: History, roles: ["ADMIN", "MANAGER", "TEAM_MEMBER"] },
    { name: t("team"), href: "/team", icon: Users, roles: ["ADMIN", "MANAGER"] },
    { name: t("clients"), href: "/clients", icon: Users, roles: ["ADMIN"] },
    { name: t("finance"), href: "/finance", icon: Wallet, roles: ["ADMIN"] },
    { name: t("messages"), href: "/message", icon: MessageSquare, roles: ["ADMIN", "MANAGER"] },
    { name: t("reports"), href: "/reports", icon: BarChart2, roles: ["ADMIN", "MANAGER"] },
    { name: t("settings"), href: "/settings", icon: Settings, roles: ["ADMIN", "MANAGER", "TEAM_MEMBER"] },
  ];

  const filteredNavItems = navItems.filter((item) => role && item.roles.includes(role.toUpperCase()));

  return (
    <div className={`relative flex h-full flex-col border-r border-black/20 bg-brand-deep text-white transition-all duration-300 dark:border-slate-800 dark:bg-slate-950 ${collapsed && !isMobile ? "w-[78px]" : "w-[254px]"}`}>
      <div className={`flex h-[74px] items-center border-b border-white/10 dark:border-slate-800 ${expanded ? "px-5" : "justify-center"}`}>
        <Link href="/" className="block overflow-hidden rounded-xl shadow-lg shadow-black/10" onClick={onCloseMobile} aria-label="ITQAAN Technology Solutions — home">
          {expanded ? (
            <>
              <Image src="/logo-light.png" alt="ITQAAN Technology Solutions" width={168} height={56} priority className="h-14 w-auto dark:hidden" />
              <Image src="/logo-dark.png" alt="ITQAAN Technology Solutions" width={168} height={56} priority className="hidden h-14 w-auto dark:block" />
            </>
          ) : (
            <>
              {/* Collapsed: show only the icon part of the logo */}
              <Image src="/logo-light.png" alt="ITQAAN" width={132} height={44} priority className="h-11 w-11 object-cover object-[16%_50%] dark:hidden" />
              <Image src="/logo-dark.png" alt="ITQAAN" width={132} height={44} priority className="hidden h-11 w-11 object-cover object-[16%_50%] dark:block" />
            </>
          )}
        </Link>
      </div>

      <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5">
        {status === "loading"
          ? Array.from({ length: 7 }).map((_, index) => (
              <div key={index} className="h-11 animate-pulse rounded-lg bg-white/5" />
            ))
          : filteredNavItems.map((item) => {
              const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onCloseMobile}
                  title={!expanded ? item.name : undefined}
                  className={`flex h-11 items-center gap-3 rounded-lg px-3 text-sm transition-all ${
                    active
                      ? "bg-white font-bold text-brand-deep shadow-md dark:bg-brand dark:text-white"
                      : "font-medium text-white/75 hover:bg-white/10 hover:text-white dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                  } ${!expanded ? "justify-center" : ""}`}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  {expanded && <span className="truncate">{item.name}</span>}
                </Link>
              );
            })}
      </nav>

      {!isMobile && (
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-7 z-50 grid h-6 w-6 place-items-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition-colors hover:text-emerald-800 dark:border-slate-700 dark:bg-slate-900"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
        </button>
      )}
    </div>
  );
}
