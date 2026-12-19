"use client";

import { useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import useSWR from "swr";
import {
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  FilterX,
  FolderKanban,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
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
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const fetcher = (url: string) => fetch(url).then((response) => response.json());

interface ProjectTask {
  id: string;
  title: string;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED";
  assignee?: { id: string; name: string; email: string } | null;
}

interface Project {
  id: string;
  name: string;
  description: string | null;
  status: string;
  budget: number;
  createdAt: string;
  updatedAt: string;
  client?: { id: string; name: string; email: string } | null;
  clientId?: string | null;
  tasks: ProjectTask[];
  members: ProjectMember[];
  _count: { tasks: number };
}

interface ProjectMember {
  id: string;
  role: string;
  user: { id: string; name: string; email: string; role: string };
}

const ROLE_SUGGESTIONS = [
  "Project Lead",
  "Project Manager",
  "Developer",
  "Frontend Developer",
  "Backend Developer",
  "Designer",
  "QA / Tester",
  "Business Analyst",
  "Member",
];

/** Members with their project role, plus people who have tasks here but no role yet. */
function projectPeople(project: Project) {
  const taskCounts = new Map<string, number>();
  project.tasks.forEach((task) => {
    if (task.assignee) taskCounts.set(task.assignee.id, (taskCounts.get(task.assignee.id) || 0) + 1);
  });
  const people: { id: string; name: string; role: string | null; tasks: number }[] = (project.members ?? []).map((member) => ({
    id: member.user.id,
    name: member.user.name,
    role: member.role,
    tasks: taskCounts.get(member.user.id) || 0,
  }));
  uniqueAssignees(project.tasks).forEach((person) => {
    if (!people.some((p) => p.id === person.id)) {
      people.push({ id: person.id, name: person.name, role: null, tasks: taskCounts.get(person.id) || 0 });
    }
  });
  return people;
}

interface Client {
  id: string;
  name: string;
  email: string;
}

interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: string;
}

const EMPTY_PROJECTS: Project[] = [];
const EMPTY_CLIENTS: Client[] = [];
const EMPTY_STAFF: StaffMember[] = [];

const projectStatusOptions = ["PLANNED", "ONGOING", "COMPLETED", "ON_HOLD"];

const statusStyles: Record<string, string> = {
  PLANNED: "bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-300",
  ACTIVE: "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300",
  ONGOING: "bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-500/10 dark:text-blue-300",
  COMPLETED: "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300",
  ON_HOLD: "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300",
};

function normalizeStatus(status: string) {
  return status.trim().toUpperCase().replaceAll(" ", "_").replaceAll("-", "_");
}

function statusLabel(status: string) {
  return normalizeStatus(status)
    .split("_")
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(" ");
}

function initials(name: string) {
  return name.split(" ").filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
}

function uniqueAssignees(tasks: ProjectTask[]) {
  const people = new Map<string, NonNullable<ProjectTask["assignee"]>>();
  tasks.forEach((task) => {
    if (task.assignee) people.set(task.assignee.id, task.assignee);
  });
  return Array.from(people.values());
}

async function responseError(response: Response, fallback: string) {
  try {
    const body = await response.json();
    return body.error || fallback;
  } catch {
    return fallback;
  }
}

export default function ProjectsPage() {
  const { data: session } = useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const canManage = role === "ADMIN" || role === "MANAGER";

  const { data: projectsResponse, mutate: mutateProjects, isLoading } = useSWR("/api/projects", fetcher, { revalidateOnFocus: false });
  const { data: clientsResponse } = useSWR(canManage ? "/api/clients" : null, fetcher, { revalidateOnFocus: false });
  const { data: staffResponse } = useSWR(canManage ? "/api/team" : null, fetcher, { revalidateOnFocus: false });

  const projects = (projectsResponse?.data as Project[] | undefined) ?? EMPTY_PROJECTS;
  const clients = (clientsResponse?.data as Client[] | undefined) ?? EMPTY_CLIENTS;
  const staff = (staffResponse?.data as StaffMember[] | undefined) ?? EMPTY_STAFF;

  const [search, setSearch] = useState("");
  const [projectStatus, setProjectStatus] = useState("ALL");
  const [taskStatus, setTaskStatus] = useState("ALL");
  const [clientFilter, setClientFilter] = useState("ALL");
  const [assigneeFilter, setAssigneeFilter] = useState("ALL");

  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [selectedClientId, setSelectedClientId] = useState("none");
  const [selectedStatus, setSelectedStatus] = useState("PLANNED");
  const [saving, setSaving] = useState(false);
  const [teamProjectId, setTeamProjectId] = useState<string | null>(null);
  const teamProject = projects.find((project) => project.id === teamProjectId) ?? null;

  const availableStatuses = useMemo(
    () => Array.from(new Set([...projectStatusOptions, ...projects.map((project) => normalizeStatus(project.status))])),
    [projects],
  );

  const filteredProjects = useMemo(() => {
    const query = search.trim().toLowerCase();
    return projects.filter((project) => {
      const projectAssignees = uniqueAssignees(project.tasks);
      const searchableText = [
        project.name,
        project.description,
        project.client?.name,
        ...project.tasks.map((task) => task.title),
        ...projectAssignees.map((person) => person.name),
        ...(project.members ?? []).flatMap((member) => [member.user.name, member.role]),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = !query || searchableText.includes(query);
      const matchesProjectStatus = projectStatus === "ALL" || normalizeStatus(project.status) === projectStatus;
      const matchesTaskStatus = taskStatus === "ALL" || project.tasks.some((task) => task.status === taskStatus);
      const matchesClient =
        clientFilter === "ALL" ||
        (clientFilter === "UNASSIGNED" ? !project.client : project.client?.id === clientFilter);
      const matchesAssignee =
        assigneeFilter === "ALL" ||
        (assigneeFilter === "UNASSIGNED"
          ? project.tasks.every((task) => !task.assignee)
          : project.tasks.some((task) => task.assignee?.id === assigneeFilter));

      return matchesSearch && matchesProjectStatus && matchesTaskStatus && matchesClient && matchesAssignee;
    });
  }, [assigneeFilter, clientFilter, projectStatus, projects, search, taskStatus]);

  const hasFilters = Boolean(search) || projectStatus !== "ALL" || taskStatus !== "ALL" || clientFilter !== "ALL" || assigneeFilter !== "ALL";
  const completedProjects = projects.filter((project) => normalizeStatus(project.status) === "COMPLETED").length;
  const ongoingProjects = projects.filter((project) => ["ACTIVE", "ONGOING"].includes(normalizeStatus(project.status))).length;
  const totalBudget = projects.reduce((total, project) => total + Number(project.budget || 0), 0);

  const clearFilters = () => {
    setSearch("");
    setProjectStatus("ALL");
    setTaskStatus("ALL");
    setClientFilter("ALL");
    setAssigneeFilter("ALL");
  };

  const openCreateProject = () => {
    setSelectedClientId("none");
    setSelectedStatus("PLANNED");
    setCreateOpen(true);
  };

  const openEditProject = (project: Project) => {
    setEditingProject(project);
    setSelectedClientId(project.client?.id || "none");
    const currentStatus = normalizeStatus(project.status);
    setSelectedStatus(currentStatus === "ACTIVE" ? "ONGOING" : currentStatus);
    setEditOpen(true);
  };

  const handleCreateProject = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    const body = {
      name: formData.get("name"),
      description: formData.get("description"),
      budget: formData.get("budget"),
      clientId: selectedClientId === "none" ? null : selectedClientId,
      status: selectedStatus,
    };

    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        toast.error(await responseError(response, "Could not create project"));
        return;
      }
      toast.success("Project created");
      setCreateOpen(false);
      await mutateProjects();
    } catch {
      toast.error("Network error");
    } finally {
      setSaving(false);
    }
  };

  const handleEditProject = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingProject) return;
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    const body = {
      name: formData.get("name"),
      description: formData.get("description"),
      budget: formData.get("budget"),
      clientId: selectedClientId === "none" ? null : selectedClientId,
      status: selectedStatus,
    };

    try {
      const response = await fetch(`/api/projects/${editingProject.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        toast.error(await responseError(response, "Could not update project"));
        return;
      }
      toast.success("Project updated");
      setEditOpen(false);
      setEditingProject(null);
      await mutateProjects();
    } catch {
      toast.error("Network error");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProject = async (project: Project) => {
    if (!confirm(`Delete ${project.name} and all of its tasks?`)) return;
    try {
      const response = await fetch(`/api/projects/${project.id}`, { method: "DELETE" });
      if (!response.ok) {
        toast.error(await responseError(response, "Could not delete project"));
        return;
      }
      toast.success("Project deleted");
      await mutateProjects();
    } catch {
      toast.error("Network error");
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">Project Management</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Track project status, tasks, clients and assigned staff.</p>
        </div>
        {canManage && (
          <Button className="h-10 bg-brand text-white hover:bg-brand-hover" onClick={openCreateProject}>
            <Plus className="h-4 w-4" /> New project
          </Button>
        )}
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total projects", value: projects.length, icon: FolderKanban, helper: "Full portfolio" },
          { label: "Ongoing", value: ongoingProjects, icon: Clock3, helper: "Active work" },
          { label: "Completed", value: completedProjects, icon: CheckCircle2, helper: "Finished projects" },
          { label: "Total budget", value: `$${totalBudget.toLocaleString()}`, icon: CircleDollarSign, helper: "All projects" },
        ].map((item) => (
          <Card key={item.label} className="rounded-xl border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-400"><item.icon className="h-5 w-5" /></div>
              <div><p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{item.label}</p><div className="flex items-baseline gap-2"><strong className="text-2xl text-slate-950 dark:text-white">{item.value}</strong><span className="text-[10px] text-slate-400">{item.helper}</span></div></div>
            </div>
          </Card>
        ))}
      </section>

      <Card className="gap-0 rounded-xl border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(240px,1.4fr)_repeat(4,minmax(150px,1fr))_auto]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search projects, tasks or staff..." className="h-10 bg-slate-50 pl-9 dark:bg-slate-950" />
          </div>
          <Select value={projectStatus} onValueChange={setProjectStatus}>
            <SelectTrigger className="h-10"><SelectValue placeholder="Project status" /></SelectTrigger>
            <SelectContent><SelectItem value="ALL">All project statuses</SelectItem>{availableStatuses.map((status) => <SelectItem key={status} value={status}>{statusLabel(status)}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={taskStatus} onValueChange={setTaskStatus}>
            <SelectTrigger className="h-10"><SelectValue placeholder="Task status" /></SelectTrigger>
            <SelectContent><SelectItem value="ALL">All task statuses</SelectItem><SelectItem value="PENDING">Pending tasks</SelectItem><SelectItem value="IN_PROGRESS">In-progress tasks</SelectItem><SelectItem value="COMPLETED">Completed tasks</SelectItem></SelectContent>
          </Select>
          <Select value={assigneeFilter} onValueChange={setAssigneeFilter}>
            <SelectTrigger className="h-10"><SelectValue placeholder="Assigned staff" /></SelectTrigger>
            <SelectContent><SelectItem value="ALL">All staff</SelectItem><SelectItem value="UNASSIGNED">Unassigned only</SelectItem>{staff.map((member) => <SelectItem key={member.id} value={member.id}>{member.name}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={clientFilter} onValueChange={setClientFilter}>
            <SelectTrigger className="h-10"><SelectValue placeholder="Client" /></SelectTrigger>
            <SelectContent><SelectItem value="ALL">All clients</SelectItem><SelectItem value="UNASSIGNED">No client</SelectItem>{clients.map((client) => <SelectItem key={client.id} value={client.id}>{client.name}</SelectItem>)}</SelectContent>
          </Select>
          <Button variant="outline" className="h-10" disabled={!hasFilters} onClick={clearFilters}><FilterX className="h-4 w-4" /><span className="xl:hidden 2xl:inline">Clear</span></Button>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-400 dark:border-slate-800">
          <span>Showing <strong className="text-slate-700 dark:text-slate-200">{filteredProjects.length}</strong> of {projects.length} projects</span>
          {hasFilters && <Badge variant="outline" className="border-emerald-200 text-[10px] text-emerald-700">Filters active</Badge>}
        </div>
      </Card>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => <div key={index} className="h-72 animate-pulse rounded-xl bg-white dark:bg-slate-900" />)}
        </div>
      ) : filteredProjects.length === 0 ? (
        <Card className="items-center rounded-xl border-dashed py-16 text-center">
          <BriefcaseBusiness className="h-10 w-10 text-slate-300" />
          <div><h2 className="font-semibold text-slate-600 dark:text-slate-300">No projects found</h2><p className="mt-1 text-xs text-slate-400">Change the filters or create a new project.</p></div>
          {hasFilters && <Button variant="outline" size="sm" onClick={clearFilters}>Clear filters</Button>}
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((project) => {
            const completedTasks = project.tasks.filter((task) => task.status === "COMPLETED").length;
            const inProgressTasks = project.tasks.filter((task) => task.status === "IN_PROGRESS").length;
            const pendingTasks = project.tasks.filter((task) => task.status === "PENDING").length;
            const progress = project.tasks.length ? Math.round((completedTasks / project.tasks.length) * 100) : 0;
            const people = projectPeople(project);
            const normalizedStatus = normalizeStatus(project.status);

            return (
              <Card key={project.id} className="gap-5 rounded-xl border-slate-200/80 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-start justify-between gap-4">
                  <div className="grid h-11 w-11 place-items-center rounded-xl bg-brand-deep text-white shadow-sm"><FolderKanban className="h-5 w-5" /></div>
                  <div className="flex items-center gap-1.5">
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${statusStyles[normalizedStatus] || statusStyles.PLANNED}`}>{statusLabel(project.status)}</span>
                    {canManage && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm"><MoreHorizontal /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEditProject(project)}><Pencil /> Edit project</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setTeamProjectId(project.id)}><Users /> Manage team &amp; roles</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem variant="destructive" onClick={() => handleDeleteProject(project)}><Trash2 /> Delete project</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                </div>

                <div>
                  <h2 className="truncate text-lg font-bold text-slate-900 dark:text-white">{project.name}</h2>
                  <p className="mt-1 line-clamp-2 min-h-10 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{project.description || "No project description provided."}</p>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs"><span className="font-medium text-slate-500">Task completion</span><strong className="text-emerald-800 dark:text-emerald-400">{progress}%</strong></div>
                  <Progress value={progress} className="h-2" />
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-slate-50 px-2 py-2 dark:bg-slate-950"><strong className="block text-sm text-slate-900 dark:text-white">{pendingTasks}</strong><span className="text-[9px] text-slate-400">Pending</span></div>
                    <div className="rounded-lg bg-blue-50 px-2 py-2 dark:bg-blue-500/10"><strong className="block text-sm text-blue-700 dark:text-blue-300">{inProgressTasks}</strong><span className="text-[9px] text-slate-400">In progress</span></div>
                    <div className="rounded-lg bg-emerald-50 px-2 py-2 dark:bg-emerald-500/10"><strong className="block text-sm text-emerald-700 dark:text-emerald-300">{completedTasks}</strong><span className="text-[9px] text-slate-400">Completed</span></div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                  <div>
                    <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400"><Building2 className="h-3.5 w-3.5" /> Client</p>
                    <p className="mt-1 max-w-36 truncate text-xs font-semibold text-slate-700 dark:text-slate-200">{project.client?.name || "No client"}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Budget</p>
                    <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">${Number(project.budget || 0).toLocaleString()}</p>
                  </div>
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400"><Users className="h-3.5 w-3.5" /> Team &amp; roles ({people.length})</p>
                    {canManage && <button type="button" onClick={() => setTeamProjectId(project.id)} className="text-[10px] font-semibold text-emerald-700 hover:underline dark:text-emerald-400">Manage</button>}
                  </div>
                  {people.length === 0 ? (
                    <p className="text-[11px] text-slate-400">No one is on this project yet.</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {people.slice(0, 4).map((person) => (
                        <li key={person.id} className="flex items-center gap-2">
                          <Avatar className="h-6 w-6"><AvatarFallback className="bg-emerald-100 text-[9px] font-bold text-emerald-800">{initials(person.name)}</AvatarFallback></Avatar>
                          <span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-700 dark:text-slate-200">{person.name}</span>
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold ${person.role ? "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300" : "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"}`}>{person.role ?? "No role set"}</span>
                          <span className="w-12 shrink-0 text-right text-[10px] text-slate-400">{person.tasks} {person.tasks === 1 ? "task" : "tasks"}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {people.length > 4 && (
                    <button type="button" onClick={() => setTeamProjectId(project.id)} className="text-[10px] font-semibold text-slate-500 hover:underline">+{people.length - 4} more</button>
                  )}
                  <p className="flex items-center justify-end gap-1 text-[10px] text-slate-400"><CalendarDays className="h-3.5 w-3.5" /> Updated {new Date(project.updatedAt).toLocaleDateString()}</p>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Create project</DialogTitle><DialogDescription>Add the project details, client and initial status.</DialogDescription></DialogHeader>
          <ProjectForm clients={clients} clientId={selectedClientId} setClientId={setSelectedClientId} status={selectedStatus} setStatus={setSelectedStatus} saving={saving} onSubmit={handleCreateProject} submitLabel="Create project" />
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={(open) => { setEditOpen(open); if (!open) setEditingProject(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Edit project</DialogTitle><DialogDescription>Update project information and portfolio status.</DialogDescription></DialogHeader>
          {editingProject && <ProjectForm project={editingProject} clients={clients} clientId={selectedClientId} setClientId={setSelectedClientId} status={selectedStatus} setStatus={setSelectedStatus} saving={saving} onSubmit={handleEditProject} submitLabel="Save changes" />}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(teamProject)} onOpenChange={(open) => { if (!open) setTeamProjectId(null); }}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>Team &amp; roles{teamProject ? ` — ${teamProject.name}` : ""}</DialogTitle><DialogDescription>Choose who works on this project and the role each person plays in it.</DialogDescription></DialogHeader>
          {teamProject && <ProjectTeamManager project={teamProject} staff={staff} onChanged={() => mutateProjects()} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ProjectTeamManager({ project, staff, onChanged }: { project: Project; staff: StaffMember[]; onChanged: () => Promise<unknown> }) {
  const [newUserId, setNewUserId] = useState("");
  const [newRole, setNewRole] = useState("");
  const [roleDrafts, setRoleDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const people = projectPeople(project);
  const memberIds = new Set((project.members ?? []).map((member) => member.user.id));
  const available = staff.filter((person) => !memberIds.has(person.id));

  const send = async (key: string, method: "POST" | "PATCH" | "DELETE", body?: object, query = "") => {
    setBusy(key);
    try {
      const response = await fetch(`/api/projects/${project.id}/members${query}`, {
        method,
        headers: { "Content-Type": "application/json" },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      if (!response.ok) {
        toast.error(await responseError(response, "Could not update the project team"));
        return false;
      }
      await onChanged();
      return true;
    } catch {
      toast.error("Network error");
      return false;
    } finally {
      setBusy(null);
    }
  };

  const addMember = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newUserId || !newRole.trim()) {
      toast.error("Choose a person and type their role");
      return;
    }
    if (await send("add", "POST", { userId: newUserId, role: newRole.trim() })) {
      toast.success("Added to the project");
      setNewUserId("");
      setNewRole("");
    }
  };

  const saveRole = async (userId: string, isMember: boolean) => {
    const role = roleDrafts[userId]?.trim();
    if (!role) {
      toast.error("Type a role first");
      return;
    }
    if (await send(userId, isMember ? "PATCH" : "POST", { userId, role })) {
      toast.success("Role saved");
      setRoleDrafts((drafts) => {
        const next = { ...drafts };
        delete next[userId];
        return next;
      });
    }
  };

  const removeMember = async (userId: string, name: string) => {
    if (!confirm(`Remove ${name} from this project? Their tasks stay assigned to them.`)) return;
    if (await send(userId, "DELETE", undefined, `?userId=${encodeURIComponent(userId)}`)) toast.success("Removed from the project");
  };

  return (
    <div className="space-y-5 pt-2">
      <datalist id="project-role-suggestions">{ROLE_SUGGESTIONS.map((role) => <option key={role} value={role} />)}</datalist>

      <div className="max-h-80 space-y-2 overflow-y-auto">
        {people.length === 0 && <p className="rounded-lg border border-dashed py-6 text-center text-xs text-slate-400">No one is on this project yet. Add the first person below.</p>}
        {people.map((person) => {
          const isMember = memberIds.has(person.id);
          const draft = roleDrafts[person.id];
          const value = draft ?? person.role ?? "";
          const changed = draft !== undefined && draft.trim() !== (person.role ?? "");
          return (
            <div key={person.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-100 p-2.5 dark:border-slate-800">
              <Avatar className="h-8 w-8"><AvatarFallback className="bg-emerald-100 text-[10px] font-bold text-emerald-800">{initials(person.name)}</AvatarFallback></Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{person.name}</p>
                <p className="text-[10px] text-slate-400">{person.tasks} {person.tasks === 1 ? "task" : "tasks"} in this project{!isMember && " · not on the team yet"}</p>
              </div>
              <Input
                list="project-role-suggestions"
                value={value}
                placeholder="Role, e.g. Developer"
                onChange={(event) => setRoleDrafts((drafts) => ({ ...drafts, [person.id]: event.target.value }))}
                className="h-8 w-40 text-xs"
              />
              <Button size="sm" variant="outline" className="h-8" disabled={!changed || busy === person.id} onClick={() => saveRole(person.id, isMember)}>Save</Button>
              {isMember && (
                <Button size="icon-sm" variant="ghost" className="text-rose-500 hover:text-rose-600" disabled={busy === person.id} onClick={() => removeMember(person.id, person.name)} title="Remove from project"><Trash2 /></Button>
              )}
            </div>
          );
        })}
      </div>

      <form onSubmit={addMember} className="space-y-2 rounded-lg bg-slate-50 p-3 dark:bg-slate-950">
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Add a person to this project</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Select value={newUserId} onValueChange={setNewUserId}>
            <SelectTrigger className="h-9 sm:flex-1"><SelectValue placeholder="Choose a person" /></SelectTrigger>
            <SelectContent>
              {available.length === 0 && <SelectItem value="__none" disabled>Everyone is already on this project</SelectItem>}
              {available.map((person) => <SelectItem key={person.id} value={person.id}>{person.name} ({person.role.replace("_", " ").toLowerCase()})</SelectItem>)}
            </SelectContent>
          </Select>
          <Input list="project-role-suggestions" value={newRole} onChange={(event) => setNewRole(event.target.value)} placeholder="Role in project" className="h-9 sm:w-44" />
          <Button type="submit" className="h-9 bg-brand text-white hover:bg-brand-hover" disabled={busy === "add"}><Plus className="h-4 w-4" /> Add</Button>
        </div>
      </form>
    </div>
  );
}

function ProjectForm({
  project,
  clients,
  clientId,
  setClientId,
  status,
  setStatus,
  saving,
  onSubmit,
  submitLabel,
}: {
  project?: Project;
  clients: Client[];
  clientId: string;
  setClientId: (value: string) => void;
  status: string;
  setStatus: (value: string) => void;
  saving: boolean;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  submitLabel: string;
}) {
  return (
    <form onSubmit={onSubmit} className="grid gap-4 pt-2 sm:grid-cols-2">
      <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 sm:col-span-2">Project name<Input name="name" defaultValue={project?.name} required /></label>
      <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">Project status
        <Select value={status} onValueChange={setStatus}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{projectStatusOptions.map((option) => <SelectItem key={option} value={option}>{statusLabel(option)}</SelectItem>)}</SelectContent></Select>
      </label>
      <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">Client
        <Select value={clientId} onValueChange={setClientId}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">No client</SelectItem>{clients.map((client) => <SelectItem key={client.id} value={client.id}>{client.name}</SelectItem>)}</SelectContent></Select>
      </label>
      <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 sm:col-span-2">Budget (USD)<Input name="budget" type="number" min="0" step="0.01" defaultValue={project?.budget || 0} /></label>
      <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 sm:col-span-2">Description<Textarea name="description" rows={4} defaultValue={project?.description || ""} placeholder="Project summary and goals..." /></label>
      <Button type="submit" disabled={saving} className="mt-1 bg-brand text-white hover:bg-brand-hover sm:col-span-2">{saving ? "Saving..." : submitLabel}</Button>
    </form>
  );
}
