"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Users,
  Plus,
  Shield,
  User,
  MoreVertical,
  Mail,
  CheckCircle2,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Team {
  id: string;
  name: string;
  description: string;
  manager?: { name: string; email: string };
  _count: { members: number };
}

interface UserSummary {
  id: string;
  name: string;
  role: string;
}

export default function TeamPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [availableUsers, setAvailableUsers] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  // Form states
  const [managerId, setManagerId] = useState("");

  const fetchTeams = async () => {
    try {
      const res = await fetch("/api/teams");
      const json = await res.json();
      if (json.data) setTeams(json.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch("/api/team?role=MANAGER"); // Assuming we want managers for team leaders
      const json = await res.json();
      if (json.data) setAvailableUsers(json.data);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchTeams();
    fetchUsers();
  }, []);

  const handleCreateTeam = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const body = {
      name: formData.get("name"),
      description: formData.get("description"),
      managerId: managerId === "none" ? null : managerId,
    };

    try {
      const res = await fetch("/api/teams", {
        method: "POST",
        body: JSON.stringify(body),
        headers: { "Content-Type": "application/json" },
      });
      if (res.ok) {
        setOpen(false);
        fetchTeams();
        setManagerId("");
      } else {
        const error = await res.json();
        alert(error.error || "Failed to create team");
      }
    } catch (error) {
      console.error(error);
      alert("A network error occurred");
    }
  };

  return (
    <div className="p-8 max-w-[1600px] mx-auto space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">Teams</h1>
          <p className="text-slate-500">Organize and manage your workforce departments</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-orange-500 hover:bg-orange-600 h-12 px-6 rounded-xl">
              <Plus className="w-5 h-5 mr-2" /> New Team
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Department/Team</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateTeam} className="space-y-4 pt-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Team Name</label>
                <Input name="name" placeholder="e.g. Design Team" required />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Description</label>
                <Input name="description" placeholder="What does this team do?" />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Team Manager</label>
                <Select value={managerId} onValueChange={setManagerId}>
                  <SelectTrigger><SelectValue placeholder="Select a representative" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Manager Assigned</SelectItem>
                    {availableUsers.map(u => (
                      <SelectItem key={u.id} value={u.id}>{u.name} ({u.role})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button type="submit" className="w-full bg-orange-500">Initialize Team</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <p>Loading teams...</p>
        ) : teams.length === 0 ? (
          <div className="col-span-full py-20 text-center bg-slate-50 dark:bg-slate-900 rounded-3xl border-2 border-dashed">
             <Users className="w-16 h-16 mx-auto mb-4 text-slate-300" />
             <h3 className="text-xl font-bold text-slate-400">No teams created yet</h3>
          </div>
        ) : (
          teams.map((team) => (
            <Card key={team.id} className="p-0 border-none shadow-sm rounded-3xl overflow-hidden hover:shadow-xl transition-all group">
              <div className="h-32 bg-slate-100 dark:bg-slate-800 relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-orange-500/20 to-orange-600/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="absolute -bottom-6 left-6 p-1 bg-white dark:bg-slate-900 rounded-2xl shadow-lg shadow-black/5">
                      <div className="w-16 h-16 bg-blue-600 rounded-xl flex items-center justify-center text-white">
                          <Shield className="w-8 h-8" />
                      </div>
                  </div>
              </div>

              <div className="p-8 pt-10 space-y-4">
                  <div className="flex justify-between items-start">
                      <div>
                          <h3 className="text-xl font-bold uppercase tracking-tight">{team.name}</h3>
                          <p className="text-sm text-slate-500 mt-1 line-clamp-1">{team.description || "Active department"}</p>
                      </div>
                      <Button variant="ghost" size="icon" className="rounded-full">
                          <MoreVertical className="w-4 h-4 text-slate-400" />
                      </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-4">
                      <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
                          <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Members</p>
                          <p className="text-sm font-bold">{team._count.members} People</p>
                      </div>
                      <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
                          <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Status</p>
                          <Badge variant="outline" className="border-emerald-200 text-emerald-600 bg-emerald-50 h-5 px-2">Active</Badge>
                      </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                      <p className="text-[10px] uppercase font-bold text-slate-400 mb-3">Team Lead</p>
                      <div className="flex items-center gap-3">
                          <Avatar className="w-10 h-10 ring-2 ring-white dark:ring-slate-900">
                              <AvatarFallback>{team.manager?.name?.[0] || '?'}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                              <h4 className="text-sm font-bold truncate">{team.manager?.name || "No Manager Assigned"}</h4>
                              <p className="text-xs text-slate-500 truncate">{team.manager?.email || "pending assignment"}</p>
                          </div>
                      </div>
                  </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
