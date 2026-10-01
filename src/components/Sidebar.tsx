"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  BarChart2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FolderKanban,
  Hexagon,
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
    { name: t("team"), href: "/team", icon: Users, roles: ["ADMIN", "MANAGER"] },
    { name: t("clients"), href: "/clients", icon: Users, roles: ["ADMIN"] },
    { name: t("finance"), href: "/finance", icon: Wallet, roles: ["ADMIN"] },
    { name: t("messages"), href: "/message", icon: MessageSquare, roles: ["ADMIN", "MANAGER"] },
    { name: t("reports"), href: "/reports", icon: BarChart2, roles: ["ADMIN", "MANAGER"] },
    { name: t("settings"), href: "/settings", icon: Settings, roles: ["ADMIN", "MANAGER", "TEAM_MEMBER"] },
  ];

  const filteredNavItems = navItems.filter((item) => role && item.roles.includes(role.toUpperCase()));

  return (
    <div className={`relative flex h-full flex-col border-r border-emerald-950 bg-[#123c2d] text-white transition-all duration-300 ${collapsed && !isMobile ? "w-[78px]" : "w-[254px]"}`}>
      <div className={`flex h-[74px] items-center border-b border-white/10 ${expanded ? "px-6" : "justify-center"}`}>
        <Link href="/" className="flex items-center gap-3 overflow-hidden" onClick={onCloseMobile}>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-[#123c2d] shadow-lg shadow-black/10">
            <Hexagon className="h-5 w-5 fill-current" />
          </span>
          {expanded && (
            <span className="whitespace-nowrap text-xl font-black tracking-tight">
              TASK<span className="text-emerald-300">LY</span>
            </span>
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
                      ? "bg-white font-bold text-[#123c2d] shadow-md"
                      : "font-medium text-emerald-50/75 hover:bg-white/10 hover:text-white"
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
