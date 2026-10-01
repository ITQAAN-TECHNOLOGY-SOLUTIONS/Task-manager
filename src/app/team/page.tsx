"use client";

import { useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import useSWR from "swr";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Eye,
  KeyRound,
  Mail,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserCog,
  Users,
} from "lucide-react";
import { toast } from "react-toastify";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const fetcher = (url: string) => fetch(url).then((response) => response.json());

interface Team {
  id: string;
  name: string;
  description: string | null;
  manager?: { id: string; name: string; email: string } | null;
  _count: { members: number };
}

interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "MANAGER" | "TEAM_MEMBER";
  phoneNumber: string | null;
  emailVerified: string | null;
  createdAt: string;
  team?: { id: string; name: string } | null;
  _count: { tasks: number };
}

const EMPTY_TEAMS: Team[] = [];
const EMPTY_STAFF: StaffMember[] = [];

const roleLabels: Record<StaffMember["role"], string> = {
  ADMIN: "Administrator",
  MANAGER: "Manager",
  TEAM_MEMBER: "Staff Member",
};

const roleStyles: Record<StaffMember["role"], string> = {
  ADMIN: "bg-violet-50 text-violet-700 ring-violet-600/20 dark:bg-violet-500/10 dark:text-violet-300",
  MANAGER: "bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-500/10 dark:text-blue-300",
  TEAM_MEMBER: "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300",
};

function staffCode(id: string) {
  return `STF-${id.replaceAll("-", "").slice(0, 6).toUpperCase()}`;
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

async function responseError(response: Response, fallback: string) {
  try {
    const body = await response.json();
    return body.error || fallback;
  } catch {
    return fallback;
  }
}

export default function TeamPage() {
  const { data: session } = useSession();
  const currentUserId = (session?.user as { id?: string } | undefined)?.id;
  const currentRole = (session?.user as { role?: string } | undefined)?.role;
  const isAdmin = currentRole === "ADMIN";

  const { data: teamsResponse, mutate: mutateTeams, isLoading: loadingTeams } = useSWR("/api/teams", fetcher, { revalidateOnFocus: false });
  const { data: staffResponse, mutate: mutateStaff, isLoading: loadingStaff } = useSWR("/api/team", fetcher, { revalidateOnFocus: false });

  const teams = (teamsResponse?.data as Team[] | undefined) ?? EMPTY_TEAMS;
  const staff = (staffResponse?.data as StaffMember[] | undefined) ?? EMPTY_STAFF;

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const [memberOpen, setMemberOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<StaffMember | null>(null);
  const [memberRole, setMemberRole] = useState<StaffMember["role"]>("TEAM_MEMBER");
  const [memberTeamId, setMemberTeamId] = useState("none");
  const [viewingMember, setViewingMember] = useState<StaffMember | null>(null);

  const [teamOpen, setTeamOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [managerId, setManagerId] = useState("none");

  const [resetPasswordOpen, setResetPasswordOpen] = useState(false);
  const [resettingMember, setResettingMember] = useState<StaffMember | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const filteredStaff = useMemo(() => {
    const query = search.trim().toLowerCase();
    return staff.filter((member) => {
      const matchesRole = roleFilter === "ALL" || member.role === roleFilter;
      const matchesSearch =
        !query ||
        member.name.toLowerCase().includes(query) ||
        member.email.toLowerCase().includes(query) ||
        member.phoneNumber?.toLowerCase().includes(query) ||
        member.team?.name.toLowerCase().includes(query) ||
        staffCode(member.id).toLowerCase().includes(query);
      return matchesRole && matchesSearch;
    });
  }, [roleFilter, search, staff]);

  const totalPages = Math.max(1, Math.ceil(filteredStaff.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pageStart = (safePage - 1) * pageSize;
  const visibleStaff = filteredStaff.slice(pageStart, pageStart + pageSize);

  const stats = {
    staff: staff.filter((member) => member.role !== "ADMIN").length,
    managers: staff.filter((member) => member.role === "MANAGER").length,
    teams: teams.length,
    tasks: staff.reduce((total, member) => total + member._count.tasks, 0),
  };

  const availableManagers = staff.filter((member) => {
    if (member.role !== "ADMIN" && member.role !== "MANAGER") return false;
    const assignedTeam = teams.find((team) => team.manager?.id === member.id);
    return !assignedTeam || assignedTeam.id === editingTeam?.id;
  });

  const openCreateMember = () => {
    setEditingMember(null);
    setMemberRole("TEAM_MEMBER");
    setMemberTeamId("none");
    setMemberOpen(true);
  };

  const openEditMember = (member: StaffMember) => {
    setEditingMember(member);
    setMemberRole(member.role);
    setMemberTeamId(member.team?.id || "none");
    setMemberOpen(true);
  };

  const openCreateTeam = () => {
    setEditingTeam(null);
    setManagerId("none");
    setTeamOpen(true);
  };

  const openEditTeam = (team: Team) => {
    setEditingTeam(team);
    setManagerId(team.manager?.id || "none");
    setTeamOpen(true);
  };

  const handleMemberSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    const body = {
      name: formData.get("name"),
      email: formData.get("email"),
      phoneNumber: formData.get("phoneNumber"),
      password: formData.get("password"),
      role: memberRole,
      teamId: memberTeamId,
    };

    try {
      const response = await fetch(editingMember ? `/api/team/${editingMember.id}` : "/api/team", {
        method: editingMember ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        toast.error(await responseError(response, "Could not save staff member"));
        return;
      }
      toast.success(editingMember ? "Staff member updated" : "Staff member created");
      setMemberOpen(false);
      setEditingMember(null);
      await Promise.all([mutateStaff(), mutateTeams()]);
    } catch {
      toast.error("Network error");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMember = async (member: StaffMember) => {
    if (!confirm(`Remove ${member.name}? This action cannot be undone.`)) return;
    try {
      const response = await fetch(`/api/team/${member.id}`, { method: "DELETE" });
      if (!response.ok) {
        toast.error(await responseError(response, "Could not remove staff member"));
        return;
      }
      toast.success("Staff member removed");
      setCurrentPage(1);
      await Promise.all([mutateStaff(), mutateTeams()]);
    } catch {
      toast.error("Network error");
    }
  };

  const handleResetPassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!resettingMember) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/team/${resettingMember.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPassword }),
      });
      if (!response.ok) {
        toast.error(await responseError(response, "Could not reset password"));
        return;
      }
      toast.success("Password updated");
      setResetPasswordOpen(false);
      setResettingMember(null);
      setNewPassword("");
    } catch {
      toast.error("Network error");
    } finally {
      setSaving(false);
    }
  };

  const handleTeamSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    const body = {
      name: formData.get("name"),
      description: formData.get("description"),
      managerId,
    };

    try {
      const response = await fetch(editingTeam ? `/api/teams/${editingTeam.id}` : "/api/teams", {
        method: editingTeam ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        toast.error(await responseError(response, "Could not save team"));
        return;
      }
      toast.success(editingTeam ? "Team updated" : "Team created");
      setTeamOpen(false);
      setEditingTeam(null);
      await mutateTeams();
    } catch {
      toast.error("Network error");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTeam = async (team: Team) => {
    if (!confirm(`Delete ${team.name}? Members will become unassigned.`)) return;
    try {
      const response = await fetch(`/api/teams/${team.id}`, { method: "DELETE" });
      if (!response.ok) {
        toast.error(await responseError(response, "Could not delete team"));
        return;
      }
      toast.success("Team deleted");
      await Promise.all([mutateTeams(), mutateStaff()]);
    } catch {
      toast.error("Network error");
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">Staff Management</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Manage staff accounts, roles, teams and access from one place.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isAdmin && (
            <Button variant="outline" className="h-10 bg-white dark:bg-slate-900" onClick={openCreateTeam}>
              <Building2 className="h-4 w-4" /> New team
            </Button>
          )}
          <Button className="h-10 bg-[#166534] text-white hover:bg-[#14532d]" onClick={openCreateMember}>
            <Plus className="h-4 w-4" /> Add staff member
          </Button>
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Staff members", value: stats.staff, icon: Users, helper: "Admin accounts excluded" },
          { label: "Managers", value: stats.managers, icon: UserCog, helper: "Team leadership" },
          { label: "Active teams", value: stats.teams, icon: Building2, helper: "Organized departments" },
          { label: "Assigned tasks", value: stats.tasks, icon: ShieldCheck, helper: "Across all accounts" },
        ].map((item) => (
          <Card key={item.label} className="rounded-xl border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-400">
                <item.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{item.label}</p>
                <div className="flex items-baseline gap-2">
                  <strong className="text-2xl text-slate-950 dark:text-white">{item.value}</strong>
                  <span className="text-[10px] text-slate-400">{item.helper}</span>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </section>

      <Card className="gap-0 overflow-hidden rounded-xl border-slate-200/80 bg-white py-0 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 dark:border-slate-800 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Show</span>
            <Select value={String(pageSize)} onValueChange={(value) => { setPageSize(Number(value)); setCurrentPage(1); }}>
              <SelectTrigger className="h-9 w-20 bg-white dark:bg-slate-900"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="5">5</SelectItem>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="25">25</SelectItem>
              </SelectContent>
            </Select>
            <Select value={roleFilter} onValueChange={(value) => { setRoleFilter(value); setCurrentPage(1); }}>
              <SelectTrigger className="h-9 w-40 bg-white dark:bg-slate-900"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All roles</SelectItem>
                <SelectItem value="ADMIN">Administrators</SelectItem>
                <SelectItem value="MANAGER">Managers</SelectItem>
                <SelectItem value="TEAM_MEMBER">Staff members</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="relative w-full lg:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(event) => { setSearch(event.target.value); setCurrentPage(1); }}
              placeholder="Search staff..."
              className="h-9 bg-slate-50 pl-9 dark:bg-slate-950"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left">
            <thead className="bg-[#123c2d] text-[10px] font-bold uppercase tracking-wider text-white">
              <tr>
                <th className="px-5 py-3.5">No.</th>
                <th className="px-4 py-3.5">Staff</th>
                <th className="px-4 py-3.5">Contact</th>
                <th className="px-4 py-3.5">Role</th>
                <th className="px-4 py-3.5">Team</th>
                <th className="px-4 py-3.5">Tasks</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loadingStaff ? (
                Array.from({ length: 5 }).map((_, index) => (
                  <tr key={index} className="animate-pulse">
                    <td colSpan={8} className="px-5 py-3"><div className="h-10 rounded-lg bg-slate-100 dark:bg-slate-800" /></td>
                  </tr>
                ))
              ) : visibleStaff.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-16 text-center">
                    <Users className="mx-auto mb-3 h-9 w-9 text-slate-300" />
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">No staff members found</p>
                    <p className="mt-1 text-xs text-slate-400">Try changing your search or role filter.</p>
                  </td>
                </tr>
              ) : (
                visibleStaff.map((member, index) => (
                  <tr key={member.id} className="text-sm transition-colors hover:bg-emerald-50/30 dark:hover:bg-emerald-500/5">
                    <td className="px-5 py-3.5 text-xs text-slate-400">{pageStart + index + 1}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarFallback className="bg-emerald-100 text-xs font-bold text-emerald-800">{initials(member.name)}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="max-w-52 truncate font-semibold text-slate-900 dark:text-white">{member.name}</p>
                          <p className="text-[10px] font-bold tracking-wide text-emerald-800 dark:text-emerald-400">{staffCode(member.id)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="max-w-52 truncate text-xs text-slate-700 dark:text-slate-300">{member.email}</p>
                      <p className="mt-0.5 text-[10px] text-slate-400">{member.phoneNumber || "No phone number"}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${roleStyles[member.role]}`}>{roleLabels[member.role]}</span>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-600 dark:text-slate-300">{member.team?.name || "Unassigned"}</td>
                    <td className="px-4 py-3.5">
                      <span className="font-bold text-slate-900 dark:text-white">{member._count.tasks}</span>
                      <span className="ml-1 text-[10px] text-slate-400">assigned</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ${member.emailVerified ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300" : "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"}`}>
                        <i className={`h-1.5 w-1.5 rounded-full ${member.emailVerified ? "bg-emerald-500" : "bg-amber-500"}`} />
                        {member.emailVerified ? "Active" : "Pending"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon-sm" className="text-emerald-800" onClick={() => setViewingMember(member)} title="View staff details">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon-sm"><MoreHorizontal className="h-4 w-4" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem onClick={() => openEditMember(member)}><Pencil /> Edit staff member</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setResettingMember(member); setNewPassword(""); setResetPasswordOpen(true); }}><KeyRound /> Reset password</DropdownMenuItem>
                            {member.id !== currentUserId && (isAdmin || member.role !== "ADMIN") && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem variant="destructive" onClick={() => handleDeleteMember(member)}><Trash2 /> Remove account</DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-400 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <span>
            {filteredStaff.length ? `${pageStart + 1}-${Math.min(pageStart + pageSize, filteredStaff.length)} of ${filteredStaff.length}` : "0 staff members"}
          </span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon-sm" disabled={safePage === 1} onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}><ChevronLeft /></Button>
            <span className="rounded-md border border-slate-200 px-3 py-1.5 text-slate-600 dark:border-slate-700 dark:text-slate-300">{safePage} of {totalPages}</span>
            <Button variant="outline" size="icon-sm" disabled={safePage === totalPages} onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}><ChevronRight /></Button>
          </div>
        </div>
      </Card>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Teams</h2>
            <p className="text-xs text-slate-400">Departments and their assigned managers.</p>
          </div>
        </div>
        {loadingTeams ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => <div key={index} className="h-36 animate-pulse rounded-xl bg-white dark:bg-slate-900" />)}
          </div>
        ) : teams.length === 0 ? (
          <Card className="items-center rounded-xl border-dashed py-10 text-center">
            <Building2 className="h-8 w-8 text-slate-300" />
            <p className="text-sm font-semibold text-slate-500">No teams created yet</p>
          </Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {teams.map((team) => (
              <Card key={team.id} className="gap-4 rounded-xl border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-start justify-between gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-400"><Building2 className="h-5 w-5" /></div>
                  {isAdmin && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm"><MoreHorizontal /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEditTeam(team)}><Pencil /> Edit team</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onClick={() => handleDeleteTeam(team)}><Trash2 /> Delete team</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white">{team.name}</h3>
                  <p className="mt-1 line-clamp-2 min-h-8 text-xs text-slate-400">{team.description || "No description provided."}</p>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                  <span className="text-slate-500">Lead: <strong className="text-slate-700 dark:text-slate-200">{team.manager?.name || "Unassigned"}</strong></span>
                  <Badge variant="outline" className="text-[10px]">{team._count.members} members</Badge>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <Dialog open={memberOpen} onOpenChange={(open) => { setMemberOpen(open); if (!open) setEditingMember(null); }}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingMember ? "Edit staff member" : "Add staff member"}</DialogTitle>
            <DialogDescription>{editingMember ? "Update account, role and team assignment." : "Create a new staff login and assign their access."}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleMemberSubmit} className="grid gap-4 pt-2 sm:grid-cols-2">
            <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">Full name<Input name="name" defaultValue={editingMember?.name} required /></label>
            <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">Email address<Input name="email" type="email" defaultValue={editingMember?.email} required /></label>
            <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">Phone number<Input name="phoneNumber" type="tel" defaultValue={editingMember?.phoneNumber || ""} placeholder="Optional" /></label>
            <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">{editingMember ? "New password (optional)" : "Password"}<Input name="password" type="password" minLength={6} required={!editingMember} /></label>
            <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">Role
              <Select value={memberRole} onValueChange={(value) => setMemberRole(value as StaffMember["role"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {isAdmin && <SelectItem value="ADMIN">Administrator</SelectItem>}
                  <SelectItem value="MANAGER">Manager</SelectItem>
                  <SelectItem value="TEAM_MEMBER">Staff member</SelectItem>
                </SelectContent>
              </Select>
            </label>
            <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">Team
              <Select value={memberTeamId} onValueChange={setMemberTeamId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No team</SelectItem>
                  {teams.map((team) => <SelectItem key={team.id} value={team.id}>{team.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </label>
            <Button type="submit" disabled={saving} className="mt-2 bg-[#166534] text-white hover:bg-[#14532d] sm:col-span-2">{saving ? "Saving..." : editingMember ? "Save changes" : "Create staff account"}</Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(viewingMember)} onOpenChange={(open) => { if (!open) setViewingMember(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Staff details</DialogTitle><DialogDescription>Account and assignment information.</DialogDescription></DialogHeader>
          {viewingMember && (
            <div className="space-y-5 pt-2">
              <div className="flex items-center gap-4 rounded-xl bg-emerald-50/70 p-4 dark:bg-emerald-500/10">
                <Avatar className="h-14 w-14"><AvatarFallback className="bg-[#166534] font-bold text-white">{initials(viewingMember.name)}</AvatarFallback></Avatar>
                <div><h3 className="font-bold text-slate-900 dark:text-white">{viewingMember.name}</h3><p className="text-xs font-bold text-emerald-800 dark:text-emerald-400">{staffCode(viewingMember.id)}</p></div>
              </div>
              <div className="grid gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-lg border p-3"><span className="text-[10px] uppercase text-slate-400">Role</span><p className="mt-1 font-semibold">{roleLabels[viewingMember.role]}</p></div>
                <div className="rounded-lg border p-3"><span className="text-[10px] uppercase text-slate-400">Team</span><p className="mt-1 font-semibold">{viewingMember.team?.name || "Unassigned"}</p></div>
                <div className="rounded-lg border p-3"><span className="text-[10px] uppercase text-slate-400">Assigned tasks</span><p className="mt-1 font-semibold">{viewingMember._count.tasks}</p></div>
                <div className="rounded-lg border p-3"><span className="text-[10px] uppercase text-slate-400">Joined</span><p className="mt-1 font-semibold">{new Date(viewingMember.createdAt).toLocaleDateString()}</p></div>
              </div>
              <div className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-emerald-700" /> {viewingMember.email}</p>
                <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-emerald-700" /> {viewingMember.phoneNumber || "No phone number"}</p>
              </div>
              <Button className="w-full bg-[#166534] text-white hover:bg-[#14532d]" onClick={() => { setViewingMember(null); openEditMember(viewingMember); }}><Pencil /> Edit staff member</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={teamOpen} onOpenChange={(open) => { setTeamOpen(open); if (!open) setEditingTeam(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingTeam ? "Edit team" : "Create team"}</DialogTitle><DialogDescription>Organize staff under a department and team lead.</DialogDescription></DialogHeader>
          <form onSubmit={handleTeamSubmit} className="space-y-4 pt-2">
            <label className="block space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">Team name<Input name="name" defaultValue={editingTeam?.name} required /></label>
            <label className="block space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">Description<Input name="description" defaultValue={editingTeam?.description || ""} /></label>
            <label className="block space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">Team lead
              <Select value={managerId} onValueChange={setManagerId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No team lead</SelectItem>
                  {availableManagers.map((member) => <SelectItem key={member.id} value={member.id}>{member.name} · {roleLabels[member.role]}</SelectItem>)}
                </SelectContent>
              </Select>
            </label>
            <Button type="submit" disabled={saving} className="w-full bg-[#166534] text-white hover:bg-[#14532d]">{saving ? "Saving..." : editingTeam ? "Save team" : "Create team"}</Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={resetPasswordOpen} onOpenChange={setResetPasswordOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Reset password</DialogTitle><DialogDescription>Set a new password for {resettingMember?.name}.</DialogDescription></DialogHeader>
          <form onSubmit={handleResetPassword} className="space-y-4 pt-2">
            <label className="block space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">New password<Input value={newPassword} onChange={(event) => setNewPassword(event.target.value)} type="password" minLength={6} required /></label>
            <Button type="submit" disabled={saving} className="w-full bg-[#166534] text-white hover:bg-[#14532d]">{saving ? "Saving..." : "Update password"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
