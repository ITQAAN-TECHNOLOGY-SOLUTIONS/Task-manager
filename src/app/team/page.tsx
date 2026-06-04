"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";

const fetcher = (url: string) => fetch(url).then((res) => res.json());

import { motion } from "framer-motion";
import {
  Users,
  Plus,
  Shield,
  User,
  MoreVertical,
  Trash2,
  Pencil,
  KeyRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "react-toastify";

interface Team {
  id: string;
  name: string;
  description: string;
  manager?: { id: string; name: string; email: string };
  _count: { members: number };
}

interface UserSummary {
  id: string;
  name: string;
  email: string;
  role: string;
  _count?: { tasks: number };
}

export default function TeamPage() {
  const { data: teamsRes, mutate: mutateTeams, isLoading: isLoadingTeams } = useSWR("/api/teams", fetcher, { revalidateOnFocus: false });
  const { data: membersRes, mutate: mutateMembers, isLoading: isLoadingMembers } = useSWR("/api/team", fetcher, { revalidateOnFocus: false });

  const loading = isLoadingTeams || isLoadingMembers;
  const teams = teamsRes?.data || [];
  const teamMembers = membersRes?.data || [];
  const availableManagers = teamMembers.filter((u: any) => u.role === "MANAGER" || u.role === "ADMIN");

  const [openTeam, setOpenTeam] = useState(false);
  const [openMember, setOpenMember] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editingMember, setEditingMember] = useState<UserSummary | null>(null);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [managerId, setManagerId] = useState<string>("");

  const [resetPasswordOpen, setResetPasswordOpen] = useState(false);
  const [resettingMember, setResettingMember] = useState<any>(null);
  const [newPassword, setNewPassword] = useState("");

  const handleDeleteMember = async (id: string) => {
    if (!confirm("Are you sure you want to remove this member?")) return;
    try {
      const res = await fetch(`/api/team/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Member removed");
        mutateMembers();
      } else {
        toast.error("Failed to remove member");
      }
    } catch (error) {
      toast.error("Network error");
    }
  };

  const handleResetPassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch(`/api/team/${resettingMember.id}`, {
        method: "PATCH",
        body: JSON.stringify({ password: newPassword }),
        headers: { "Content-Type": "application/json" },
      });
      if (res.ok) {
        toast.success("Password updated successfully");
        setResetPasswordOpen(false);
      } else {
        toast.error("Failed to update password");
      }
    } catch (error) {
      toast.error("Network error");
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteTeam = async (id: string) => {
    if (!confirm("Are you sure you want to delete this team?")) return;
    try {
      const res = await fetch(`/api/teams/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Team deleted");
        mutateTeams();
      } else {
        toast.error("Failed to delete team");
      }
    } catch (error) {
      toast.error("Network error");
    }
  };

  const handleCreateMember = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCreating(true);
    const formData = new FormData(e.currentTarget);
    const body = {
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
      role: formData.get("role"),
    };

    try {
      const method = editingMember ? "PATCH" : "POST";
      const url = editingMember ? `/api/team/${editingMember.id}` : "/api/team";
      const res = await fetch(url, {
        method,
        body: JSON.stringify(body),
        headers: { "Content-Type": "application/json" },
      });
      if (res.ok) {
        toast.success(editingMember ? "Member updated" : "Member created!");
        setOpenMember(false);
        setEditingMember(null);
        mutateMembers();
      } else {
        const json = await res.json();
        toast.error(json.error || "Operation failed");
      }
    } catch (error) {
      toast.error("Network error");
    } finally {
      setCreating(false);
    }
  };

  const handleCreateTeam = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCreating(true);
    const formData = new FormData(e.currentTarget);
    const body = {
      name: formData.get("name"),
      description: formData.get("description"),
      managerId: managerId === "none" ? null : managerId,
    };

    try {
      const method = editingTeam ? "PATCH" : "POST";
      const url = editingTeam ? `/api/teams/${editingTeam.id}` : "/api/teams";
      const res = await fetch(url, {
        method,
        body: JSON.stringify(body),
        headers: { "Content-Type": "application/json" },
      });
      if (res.ok) {
        toast.success(editingTeam ? "Team updated" : "Team created!");
        setOpenTeam(false);
        setEditingTeam(null);
        mutateTeams();
        setManagerId("");
      } else {
        const json = await res.json();
        toast.error(json.error || "Operation failed");
      }
    } catch (error) {
      toast.error("Network error");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="p-8 max-w-[1600px] mx-auto space-y-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">Team Management</h1>
          <p className="text-slate-500">Create team members and organize them into teams</p>
        </div>
        <div className="flex items-center gap-3">
          <Dialog open={openMember} onOpenChange={setOpenMember}>
            <DialogTrigger asChild>
              <Button variant="outline" className="h-12 px-6 rounded-xl border-orange-200 text-orange-600 hover:bg-orange-50">
                <Plus className="w-5 h-5 mr-2" /> Add Member
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>{editingMember ? "Edit Team Member" : "Add New Team Member"}</DialogTitle></DialogHeader>
              <form onSubmit={handleCreateMember} className="space-y-4 pt-4">
                <div className="space-y-2">
                   <label className="text-sm font-medium">Full Name</label>
                   <Input name="name" placeholder="John Doe" defaultValue={editingMember?.name} required />
                </div>
                <div className="space-y-2">
                   <label className="text-sm font-medium">Email Address</label>
                   <Input name="email" type="email" placeholder="john@company.com" defaultValue={editingMember?.email} required />
                </div>
                <div className="space-y-2">
                   <label className="text-sm font-medium">{editingMember ? "New Password (Optional)" : "Password"}</label>
                   <Input name="password" type="password" placeholder="••••••••" required={!editingMember} />
                </div>
                <div className="space-y-2">
                   <label className="text-sm font-medium">Assign Role</label>
                   <Select name="role" defaultValue={editingMember?.role || "TEAM_MEMBER"}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ADMIN">Administrator</SelectItem>
                        <SelectItem value="MANAGER">Manager</SelectItem>
                        <SelectItem value="TEAM_MEMBER">Staff / Team Member</SelectItem>
                      </SelectContent>
                   </Select>
                </div>
                <Button type="submit" disabled={creating} className="w-full bg-orange-600 hover:bg-orange-700">
                  {creating ? "Saving..." : editingMember ? "Update Member" : "Create Member"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={openTeam} onOpenChange={setOpenTeam}>
            <DialogTrigger asChild>
              <Button className="bg-orange-600 hover:bg-orange-700 h-12 px-6 rounded-xl shadow-lg shadow-orange-600/20">
                <Plus className="w-5 h-5 mr-2" /> New Team
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>{editingTeam ? "Edit Team" : "Create Team"}</DialogTitle></DialogHeader>
              <form onSubmit={handleCreateTeam} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Team Name</label>
                  <Input name="name" placeholder="e.g. Sales" defaultValue={editingTeam?.name} required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Description</label>
                  <Input name="description" placeholder="Team goal..." defaultValue={editingTeam?.description} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Team Lead</label>
                  <Select value={managerId} onValueChange={setManagerId}>
                    <SelectTrigger><SelectValue placeholder="Select a leader" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No Lead Assigned</SelectItem>
                      {availableManagers.map(u => (
                        <SelectItem key={u.id} value={u.id}>{u.name} ({u.role})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" disabled={creating} className="w-full bg-orange-600 hover:bg-orange-700">
                  {creating ? "Saving..." : editingTeam ? "Update Team" : "Create Team"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={resetPasswordOpen} onOpenChange={setResetPasswordOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Reset Password</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleResetPassword} className="space-y-4 pt-4">
                <div className="bg-orange-50 dark:bg-orange-500/10 p-4 rounded-xl border border-orange-100 dark:border-orange-500/20 mb-4">
                  <p className="text-sm text-orange-800 dark:text-orange-300">
                    You are resetting the password for <strong>{resettingMember?.name}</strong>. They will use this new password to log in.
                  </p>
                </div>
                <div className="space-y-2">
                   <label className="text-sm font-medium">New Password</label>
                   <Input 
                     type="text" 
                     placeholder="e.g. newpassword123" 
                     value={newPassword}
                     onChange={(e) => setNewPassword(e.target.value)}
                     required 
                   />
                </div>
                <Button type="submit" disabled={creating} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white h-12 rounded-xl">
                  {creating ? "Saving..." : "Save New Password"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <section className="space-y-6">
         <div className="flex items-center gap-2 mb-2">
            <Shield className="w-5 h-5 text-orange-600" />
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Active Teams</h2>
         </div>
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {teams.length === 0 ? (
               <div className="col-span-full py-20 text-center bg-white dark:bg-slate-900 rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800">
                  <Users className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                  <h3 className="text-xl font-bold text-slate-400">No teams created</h3>
               </div>
            ) : (
               teams.map(team => (
                 <Card key={team.id} className="p-8 border border-slate-100 dark:border-slate-800 rounded-3xl space-y-4 hover:shadow-xl transition-all relative group">
                    <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                       <Button 
                         variant="ghost" 
                         size="icon" 
                         className="h-8 w-8 text-blue-500 hover:bg-blue-50"
                         onClick={() => {
                           setEditingTeam(team);
                           setManagerId(team.manager?.id || "none");
                           setOpenTeam(true);
                         }}
                       >
                          <Pencil className="w-4 h-4" />
                       </Button>
                       <Button 
                         variant="ghost" 
                         size="icon" 
                         className="h-8 w-8 text-rose-500 hover:bg-rose-50"
                         onClick={() => handleDeleteTeam(team.id)}
                       >
                          <Trash2 className="w-4 h-4" />
                       </Button>
                    </div>
                    <div>
                       <Badge className="bg-orange-100 text-orange-700 mb-2">TEAM</Badge>
                       <h3 className="text-xl font-bold uppercase">{team.name}</h3>
                       <p className="text-sm text-slate-500 line-clamp-2">{team.description}</p>
                    </div>
                    <div className="pt-4 border-t border-slate-50 dark:border-slate-800 flex items-center justify-between">
                       <p className="text-xs font-bold text-slate-400">LEAD: <span className="text-slate-900 dark:text-slate-200">{team.manager?.name || "NONE"}</span></p>
                       <Badge variant="outline">{team._count.members} Members</Badge>
                    </div>
                 </Card>
               ))
            )}
         </div>
      </section>

      <section className="space-y-6">
         <div className="flex items-center gap-2 mb-2">
            <User className="w-5 h-5 text-blue-600" />
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Team Members</h2>
         </div>
         <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
            <table className="w-full text-left">
               <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 text-xs font-bold uppercase tracking-wider">
                  <tr>
                     <th className="px-6 py-4">Name</th>
                     <th className="px-6 py-4">Role</th>
                     <th className="px-6 py-4">Tasks</th>
                     <th className="px-6 py-4"></th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {loading ? (
                    <tr><td colSpan={4} className="p-10 text-center text-slate-400">Loading members...</td></tr>
                  ) : teamMembers.map(m => (
                    <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                       <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                             <Avatar className="w-10 h-10 border-2 border-white dark:border-slate-800">
                                <AvatarFallback className="bg-slate-100 text-slate-600">{m.name[0]}</AvatarFallback>
                             </Avatar>
                             <div>
                                <p className="font-bold text-sm text-slate-900 dark:text-white">{m.name}</p>
                                <p className="text-xs text-slate-500">{m.email}</p>
                             </div>
                          </div>
                       </td>
                       <td className="px-6 py-4">
                          <Badge className={`${m.role === 'ADMIN' ? 'bg-rose-500' : m.role === 'MANAGER' ? 'bg-blue-600' : 'bg-slate-500'} text-[10px]`}>
                             {m.role}
                          </Badge>
                       </td>
                       <td className="px-6 py-4">
                          <span className="text-sm font-bold text-slate-700 dark:text-slate-300">{m._count?.tasks || 0} assigned</span>
                       </td>
                       <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                             <Button 
                               variant="ghost" 
                               size="icon" 
                               className="text-slate-400 hover:text-emerald-600"
                               title="Reset Password"
                               onClick={() => {
                                 setResettingMember(m);
                                 setNewPassword("");
                                 setResetPasswordOpen(true);
                               }}
                             >
                                <KeyRound className="w-4 h-4" />
                             </Button>
                             <Button 
                               variant="ghost" 
                               size="icon" 
                               className="text-slate-400 hover:text-blue-600"
                               title="Edit Member"
                               onClick={() => {
                                 setEditingMember(m);
                                 setOpenMember(true);
                               }}
                             >
                                <Pencil className="w-4 h-4" />
                             </Button>
                             <Button 
                               variant="ghost" 
                               size="icon" 
                               className="text-slate-400 hover:text-rose-600"
                               onClick={() => handleDeleteMember(m.id)}
                             >
                                <Trash2 className="w-4 h-4" />
                             </Button>
                          </div>
                       </td>
                    </tr>
                  ))}
               </tbody>
            </table>
         </div>
      </section>
    </div>
  );
}
