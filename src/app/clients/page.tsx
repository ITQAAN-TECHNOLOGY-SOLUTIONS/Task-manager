"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import useSWR from "swr";
import { BriefcaseBusiness, Building2, ChevronLeft, ChevronRight, Eye, Mail, MapPin, MoreHorizontal, Pencil, Phone, Plus, Search, Trash2, Users } from "lucide-react";
import { toast } from "react-toastify";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const fetcher = (url: string) => fetch(url).then((response) => response.json());

interface Client {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  createdAt: string;
  _count: { projects: number; finances: number };
}

interface Pagination { page: number; pageSize: number; total: number; totalPages: number }
const EMPTY_CLIENTS: Client[] = [];

function initials(name: string) { return name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase(); }
async function responseError(response: Response, fallback: string) { try { const body = await response.json(); return body.error || fallback; } catch { return fallback; } }

export default function ClientsPage() {
  const { data: session } = useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "ADMIN";
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [projectState, setProjectState] = useState("ALL");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const queryUrl = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (deferredSearch.trim()) params.set("q", deferredSearch.trim());
    if (projectState !== "ALL") params.set("projectState", projectState);
    return `/api/clients?${params.toString()}`;
  }, [deferredSearch, page, pageSize, projectState]);

  const { data: response, mutate, isLoading } = useSWR(queryUrl, fetcher, { keepPreviousData: true, revalidateOnFocus: false });
  const clients = (response?.data as Client[] | undefined) ?? EMPTY_CLIENTS;
  const pagination = (response?.pagination as Pagination | undefined) ?? { page, pageSize, total: 0, totalPages: 1 };
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [viewingClient, setViewingClient] = useState<Client | null>(null);
  const [saving, setSaving] = useState(false);

  const openCreate = () => { setEditingClient(null); setDialogOpen(true); };
  const openEdit = (client: Client) => { setEditingClient(client); setDialogOpen(true); };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setSaving(true);
    const body = Object.fromEntries(new FormData(event.currentTarget).entries());
    try {
      const result = await fetch(editingClient ? `/api/clients/${editingClient.id}` : "/api/clients", { method: editingClient ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!result.ok) { toast.error(await responseError(result, "Could not save client")); return; }
      toast.success(editingClient ? "Client updated" : "Client created"); setDialogOpen(false); setEditingClient(null);
      if (!editingClient && page !== 1) setPage(1); else await mutate();
    } catch { toast.error("Network error"); } finally { setSaving(false); }
  };

  const handleDelete = async (client: Client) => {
    if (!confirm(`Delete ${client.name}?`)) return;
    try {
      const result = await fetch(`/api/clients/${client.id}`, { method: "DELETE" });
      if (!result.ok) { toast.error(await responseError(result, "Could not delete client")); return; }
      toast.success("Client deleted");
      if (clients.length === 1 && page > 1) setPage((value) => value - 1); else await mutate();
    } catch { toast.error("Network error"); }
  };

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div><h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">Client Management</h1><p className="mt-1 text-sm text-slate-500">Manage client contacts and connected projects.</p></div>
        {isAdmin && <Button className="h-10 bg-[#166534] text-white hover:bg-[#14532d]" onClick={openCreate}><Plus /> Add client</Button>}
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        {[{ label: "Clients on this view", value: clients.length, icon: Users }, { label: "Linked projects", value: clients.reduce((sum, client) => sum + client._count.projects, 0), icon: BriefcaseBusiness }, { label: "Finance records", value: clients.reduce((sum, client) => sum + client._count.finances, 0), icon: Building2 }].map((item) => (
          <Card key={item.label} className="rounded-xl border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10"><item.icon /></div><div><p className="text-xs text-slate-500">{item.label}</p><strong className="text-2xl">{item.value}</strong></div></div></Card>
        ))}
      </section>

      <Card className="gap-0 overflow-hidden rounded-xl border-slate-200/80 bg-white py-0 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2"><span className="text-xs text-slate-500">Show</span><Select value={String(pageSize)} onValueChange={(value) => { setPageSize(Number(value)); setPage(1); }}><SelectTrigger className="h-9 w-20"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="5">5</SelectItem><SelectItem value="10">10</SelectItem><SelectItem value="25">25</SelectItem></SelectContent></Select><Select value={projectState} onValueChange={(value) => { setProjectState(value); setPage(1); }}><SelectTrigger className="h-9 w-44"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="ALL">All clients</SelectItem><SelectItem value="WITH_PROJECTS">With projects</SelectItem><SelectItem value="NO_PROJECTS">Without projects</SelectItem></SelectContent></Select></div>
          <div className="relative w-full lg:w-72"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search clients..." className="h-9 bg-slate-50 pl-9 dark:bg-slate-950" /></div>
        </div>
        <div className="overflow-x-auto"><table className="w-full min-w-[1000px] text-left"><thead className="bg-[#123c2d] text-[10px] font-bold uppercase tracking-wider text-white"><tr><th className="px-5 py-3.5">No.</th><th className="px-4 py-3.5">Client</th><th className="px-4 py-3.5">Contact</th><th className="px-4 py-3.5">Address</th><th className="px-4 py-3.5">Projects</th><th className="px-4 py-3.5">Joined</th><th className="px-5 py-3.5 text-right">Actions</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {isLoading ? Array.from({ length: pageSize }).map((_, index) => <tr key={index}><td colSpan={7} className="p-3"><div className="h-10 animate-pulse rounded bg-slate-100 dark:bg-slate-800" /></td></tr>) : clients.length === 0 ? <tr><td colSpan={7} className="py-16 text-center text-sm text-slate-400">No clients found.</td></tr> : clients.map((client, index) => <tr key={client.id} className="hover:bg-emerald-50/30 dark:hover:bg-emerald-500/5"><td className="px-5 py-3.5 text-xs text-slate-400">{(pagination.page - 1) * pagination.pageSize + index + 1}</td><td className="px-4 py-3.5"><div className="flex items-center gap-3"><Avatar className="h-9 w-9"><AvatarFallback className="bg-emerald-100 text-xs font-bold text-emerald-800">{initials(client.name)}</AvatarFallback></Avatar><div><p className="font-semibold text-slate-900 dark:text-white">{client.name}</p><p className="text-[10px] text-slate-400">CL-{client.id.replaceAll("-", "").slice(0, 6).toUpperCase()}</p></div></div></td><td className="px-4 py-3.5"><p className="text-xs text-slate-700 dark:text-slate-300">{client.email}</p><p className="mt-0.5 text-[10px] text-slate-400">{client.phone || "No phone"}</p></td><td className="max-w-56 px-4 py-3.5 text-xs text-slate-500"><p className="truncate">{client.address || "No address"}</p></td><td className="px-4 py-3.5"><strong>{client._count.projects}</strong><span className="ml-1 text-[10px] text-slate-400">projects</span></td><td className="px-4 py-3.5 text-xs text-slate-500">{new Date(client.createdAt).toLocaleDateString()}</td><td className="px-5 py-3.5 text-right"><div className="flex justify-end gap-1"><Button variant="ghost" size="icon-sm" className="text-emerald-800" onClick={() => setViewingClient(client)}><Eye /></Button>{isAdmin && <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm"><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onClick={() => openEdit(client)}><Pencil /> Edit client</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem variant="destructive" onClick={() => handleDelete(client)}><Trash2 /> Delete client</DropdownMenuItem></DropdownMenuContent></DropdownMenu>}</div></td></tr>)}
        </tbody></table></div>
        <div className="flex items-center justify-between border-t px-5 py-3 text-xs text-slate-400"><span>{pagination.total ? `${(pagination.page - 1) * pagination.pageSize + 1}-${Math.min(pagination.page * pagination.pageSize, pagination.total)} of ${pagination.total}` : "0 clients"}</span><div className="flex items-center gap-2"><Button variant="outline" size="icon-sm" disabled={pagination.page <= 1} onClick={() => setPage((value) => value - 1)}><ChevronLeft /></Button><span className="rounded-md border px-3 py-1.5">{pagination.page} of {pagination.totalPages}</span><Button variant="outline" size="icon-sm" disabled={pagination.page >= pagination.totalPages} onClick={() => setPage((value) => value + 1)}><ChevronRight /></Button></div></div>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) setEditingClient(null); }}><DialogContent><DialogHeader><DialogTitle>{editingClient ? "Edit client" : "Add client"}</DialogTitle><DialogDescription>Store accurate contact information for this client.</DialogDescription></DialogHeader><form onSubmit={handleSubmit} className="grid gap-4 pt-2 sm:grid-cols-2"><label className="space-y-1.5 text-xs font-semibold sm:col-span-2">Name or company<Input name="name" defaultValue={editingClient?.name} required /></label><label className="space-y-1.5 text-xs font-semibold">Email<Input name="email" type="email" defaultValue={editingClient?.email} required /></label><label className="space-y-1.5 text-xs font-semibold">Phone<Input name="phone" defaultValue={editingClient?.phone || ""} /></label><label className="space-y-1.5 text-xs font-semibold sm:col-span-2">Address<Input name="address" defaultValue={editingClient?.address || ""} /></label><Button disabled={saving} className="bg-[#166534] text-white hover:bg-[#14532d] sm:col-span-2">{saving ? "Saving..." : editingClient ? "Save changes" : "Create client"}</Button></form></DialogContent></Dialog>
      <Dialog open={Boolean(viewingClient)} onOpenChange={(open) => { if (!open) setViewingClient(null); }}><DialogContent><DialogHeader><DialogTitle>Client details</DialogTitle><DialogDescription>Contact and relationship summary.</DialogDescription></DialogHeader>{viewingClient && <div className="space-y-4"><div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 dark:bg-emerald-500/10"><Avatar className="h-12 w-12"><AvatarFallback className="bg-[#166534] font-bold text-white">{initials(viewingClient.name)}</AvatarFallback></Avatar><div><h3 className="font-bold">{viewingClient.name}</h3><p className="text-xs text-emerald-800">{viewingClient._count.projects} connected projects</p></div></div><div className="space-y-3 text-sm"><p className="flex gap-2"><Mail className="h-4 w-4 text-emerald-700" />{viewingClient.email}</p><p className="flex gap-2"><Phone className="h-4 w-4 text-emerald-700" />{viewingClient.phone || "No phone"}</p><p className="flex gap-2"><MapPin className="h-4 w-4 text-emerald-700" />{viewingClient.address || "No address"}</p></div></div>}</DialogContent></Dialog>
    </div>
  );
}
