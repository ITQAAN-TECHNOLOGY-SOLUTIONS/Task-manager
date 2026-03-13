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

const navItems = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Projects", href: "/projects", icon: FolderKanban },
  { name: "Tasks", href: "/tasks", icon: ClipboardList },
  { name: "Team", href: "/team", icon: Users },
  { name: "Clients", href: "/clients", icon: Users },
  { name: "Finance", href: "/finance", icon: Wallet },
  { name: "Messages", href: "/message", icon: MessageSquare },
  { name: "Reports", href: "/report", icon: BarChart2 },
  { name: "Settings", href: "/settings", icon: Settings },
];

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  isMobile?: boolean;
  onCloseMobile?: () => void;
}

import { signOut, useSession } from "next-auth/react";

export function Sidebar({ collapsed, setCollapsed, isMobile, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { data: session } = useSession();
  const role = (session?.user as any)?.role;

  const handleLogout = async () => {
    await signOut({ callbackUrl: "/login" });
  };

  const filteredNavItems = navItems.filter((item) => {
    if (role === "ADMIN") return true;
    if (role === "MANAGER") {
      // Manager can't see Finance or Clients
      return !["Finance", "Clients"].includes(item.name);
    }
    if (role === "TEAM_MEMBER") {
      // Team member can only see Tasks
      return ["Tasks"].includes(item.name);
    }
    return false;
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
            <Hexagon className="w-8 h-8 text-orange-500 fill-orange-500" />
          </div>
          {(!collapsed || isMobile) && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="font-bold text-2xl text-slate-900 dark:text-white whitespace-nowrap"
            >
             TASKLY
            </motion.span>
          )}
        </Link>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 px-4 space-y-1 overflow-y-auto scrollbar-hide">
        {filteredNavItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
          const Icon = item.icon;

          return (
            <Link key={item.href} href={item.href} onClick={onCloseMobile}>
              <div
                title={collapsed && !isMobile ? item.name : ""}
                className={`flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all duration-200 group ${
                  isActive
                    ? "bg-orange-500 text-white shadow-lg shadow-orange-500/30"
                    : "text-slate-500 dark:text-slate-400 hover:bg-orange-50 dark:hover:bg-slate-800 hover:text-orange-600 dark:hover:text-orange-400"
                }`}
              >
                <Icon
                  className={`w-5 h-5 flex-shrink-0 ${
                    isActive ? "text-white" : "text-slate-500 dark:text-slate-400 group-hover:text-orange-600 dark:group-hover:text-orange-400"
                  }`}
                />
                {(!collapsed || isMobile) && (
                  <span className="font-medium whitespace-nowrap">{item.name}</span>
                )}
              </div>
            </Link>
          );
        })}
      </div>

      {/* Sidebar Footer */}
      <div className="p-6 space-y-4">
        {/* Logout */}
        <button 
          onClick={handleLogout}
          className="flex items-center gap-3 text-slate-500 dark:text-slate-400 hover:text-orange-600 dark:hover:text-orange-400 transition-colors w-full px-4"
        >
          <LogOut className="w-5 h-5" />
          {(!collapsed || isMobile) && <span className="font-medium">Logout</span>}
        </button>

         {/* Theme Toggle (Mini) */}
         {(!collapsed || isMobile) && (
            <div className="mt-4 flex items-center justify-between px-4 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl">
                 <span className="text-xs text-slate-500">Theme</span>
                 <button onClick={toggleTheme} className="p-1 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                     {theme === 'dark' ? <Moon className="w-4 h-4 text-slate-400"/> : <Sun className="w-4 h-4 text-orange-400"/>}
                 </button>
            </div>
         )}
      </div>

      {/* Desktop Collapse Toggle */}
      {!isMobile && (
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-10 w-6 h-6 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full flex items-center justify-center text-slate-400 hover:text-orange-500 transition-colors z-50 focus:outline-none shadow-sm"
        >
          {collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
        </button>
      )}
    </div>
  );
}
