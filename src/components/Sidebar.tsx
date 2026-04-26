"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  ClipboardList,
  FolderKanban,
  CalendarDays,
  BarChart2,
  Users,
  Settings,
  HelpCircle,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Hexagon, 
  Wallet,
  MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/ThemeProvider";
import { signOut, useSession } from "next-auth/react";

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  isMobile?: boolean;
  onCloseMobile?: () => void;
}

export function Sidebar({ collapsed, setCollapsed, isMobile, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const { theme, toggleTheme, t } = useTheme();
  const { data: session, status } = useSession();
  const role = (session?.user as any)?.role;
  const loading = status === "loading";

  const handleLogout = async () => {
    await signOut({ callbackUrl: "/login" });
  };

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

  const filteredNavItems = navItems.filter((item) => {
    if (!role) return false;
    // Case-insensitive role matching
    const normalizedRole = role.toUpperCase();
    return item.roles.some(r => r.toUpperCase() === normalizedRole);
  });

  return (
    <div
      className={`h-full flex flex-col bg-white dark:bg-slate-900 border-r border-slate-100 dark:border-slate-800 transition-all duration-300 ${
        collapsed && !isMobile ? "w-20" : "w-64"
      }`}
    >
      {/* Header / Logo */}
      <div className="h-20 flex items-center px-6 mb-2">
        <Link href="/" className="flex items-center gap-3 overflow-hidden" onClick={onCloseMobile}>
          <div className="flex-shrink-0">
            <Hexagon className="w-8 h-8 text-primary fill-primary" />
          </div>
          {(!collapsed || isMobile) && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="font-black text-2xl text-slate-900 dark:text-white whitespace-nowrap tracking-tighter"
            >
             TASK<span className="text-primary">LY</span>
            </motion.span>
          )}
        </Link>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 px-4 space-y-1 overflow-y-auto scrollbar-hide">
        {loading ? (
          /* Sidebar Skeletons */
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3.5 rounded-2xl animate-pulse">
              <div className="w-5 h-5 bg-slate-100 dark:bg-slate-800 rounded-lg flex-shrink-0"></div>
              {(!collapsed || isMobile) && (
                <div className="h-4 w-24 bg-slate-50 dark:bg-slate-800/50 rounded-md"></div>
              )}
            </div>
          ))
        ) : (
          filteredNavItems.map((item) => {
            const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            const Icon = item.icon;

            return (
              <Link key={item.href} href={item.href} onClick={onCloseMobile}>
                <div
                  title={collapsed && !isMobile ? item.name : ""}
                  className={`flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all duration-200 group ${
                    isActive
                      ? "bg-primary text-white shadow-lg shadow-primary/30 font-bold"
                      : "text-slate-500 dark:text-slate-400 hover:bg-primary/5 hover:text-primary"
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 flex-shrink-0 ${
                      isActive ? "text-white" : "text-slate-500 dark:text-slate-400 group-hover:text-primary"
                    }`}
                  />
                  {(!collapsed || isMobile) && (
                    <span className="font-medium whitespace-nowrap">{item.name}</span>
                  )}
                </div>
              </Link>
            );
          })
        )}
      </div>

      {/* Sidebar Footer */}
      {status === "authenticated" && (
        <div className="p-6 space-y-4">
          {/* Logout */}
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 text-slate-500 dark:text-slate-400 hover:text-rose-500 transition-colors w-full px-4 rounded-xl py-2"
          >
            <LogOut className="w-5 h-5" />
            {(!collapsed || isMobile) && <span className="font-bold">{t("logout")}</span>}
          </button>

           {/* Theme Toggle (Mini) */}
           {(!collapsed || isMobile) && (
              <div className="mt-4 flex items-center justify-between px-4 py-2 bg-slate-50 dark:bg-slate-800 rounded-2xl">
                   <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{t("appearance")}</span>
                   <button onClick={toggleTheme} className="p-1 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                       {theme === 'dark' ? <Moon className="w-4 h-4 text-slate-400"/> : <Sun className="w-4 h-4 text-primary"/>}
                   </button>
              </div>
           )}
        </div>
      )}

      {/* Desktop Collapse Toggle */}
      {!isMobile && (
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-10 w-6 h-6 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full flex items-center justify-center text-slate-400 hover:text-primary transition-colors z-50 focus:outline-none shadow-sm"
        >
          {collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
        </button>
      )}
    </div>
  );
}
