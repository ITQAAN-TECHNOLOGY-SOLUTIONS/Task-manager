"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Users,
  Plus,
  Search,
  MoreVertical,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  ExternalLink,
  Pencil,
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
import { useSession } from "next-auth/react";
import { toast } from "react-toastify";

interface Client {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  _count: { projects: number };
}

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  const { data: session } = useSession();
  const role = (session?.user as any)?.role;

  const fetchClients = async () => {
    try {
      const res = await fetch(`/api/clients?q=${searchTerm}`);
      const json = await res.json();
      if (res.ok) {
        setClients(json.data);
      } else {
        toast.error(json.error || "Failed to fetch clients");
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to connect to the server");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, [searchTerm]);

  const handleAddClient = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCreating(true);
    const formData = new FormData(e.currentTarget);
    const body = Object.fromEntries(formData.entries());

    try {
      const res = await fetch("/api/clients", {
        method: "POST",
        body: JSON.stringify(body),
        headers: { "Content-Type": "application/json" },
      });
      const json = await res.json();
      if (res.ok) {
        toast.success("Client added successfully!");
        setOpen(false);
        fetchClients();
      } else {
        toast.error(json.error || "Failed to create client");
      }
    } catch (error) {
      console.error(error);
      toast.error("A network error occurred");
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteClient = async (id: string) => {
    if (!confirm("Are you sure you want to delete this client? All associated projects and tasks may be affected.")) return;
    try {
      const res = await fetch(`/api/clients/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Client deleted");
        fetchClients();
      } else {
        toast.error("Failed to delete client");
      }
    } catch (error) {
      toast.error("Network error");
    }
  };

  const handleEditClient = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingClient) return;
    setCreating(true);
    const formData = new FormData(e.currentTarget);
    const body = Object.fromEntries(formData.entries());

    try {
      const res = await fetch(`/api/clients/${editingClient.id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
        headers: { "Content-Type": "application/json" },
      });
      if (res.ok) {
        toast.success("Client updated!");
        setEditOpen(false);
        setEditingClient(null);
        fetchClients();
      } else {
        const json = await res.json();
        toast.error(json.error || "Failed to update client");
      }
    } catch (error) {
      toast.error("Network error");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="p-8 max-w-[1600px] mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">Client Directory</h1>
          <p className="text-slate-500">Manage interactions and relationships with your clients</p>
        </div>
        {role === "ADMIN" && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-orange-500 hover:bg-orange-600 text-white gap-2 h-12 px-6 rounded-xl shadow-lg shadow-orange-500/30">
                <Plus className="w-5 h-5" /> New Client
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Client Connection</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAddClient} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Full Name / Company</label>
                  <Input name="name" placeholder="John Doe or Acme Inc." required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Email Address</label>
                  <Input name="email" type="email" placeholder="client@example.com" required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Phone Number</label>
                  <Input name="phone" placeholder="+1 (555) 000-0000" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Physical Address</label>
                  <Input name="address" placeholder="123 Business St, City" />
                </div>
                <Button type="submit" disabled={creating} className="w-full bg-orange-500 hover:bg-orange-600">
                  {creating ? "Saving..." : "Save Client Profile"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <Input
          placeholder="Search by name or email..."
          className="pl-10 h-12 rounded-xl"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <p>Loading clients...</p>
        ) : clients.length === 0 ? (
          <div className="col-span-full py-20 text-center">
            <Users className="w-12 h-12 mx-auto mb-4 text-slate-300" />
            <h3 className="text-slate-400 font-bold">No clients found</h3>
          </div>
        ) : (
          clients.map((client) => (
            <Card key={client.id} className="p-8 hover:shadow-xl transition-all border-none bg-white dark:bg-slate-900 rounded-3xl relative overflow-hidden group">
               <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 rounded-full -mr-16 -mt-16 group-hover:bg-orange-500/10 transition-colors" />
               
               <div className="flex items-center gap-4 mb-8">
                  <Avatar className="w-16 h-16 border-2 border-slate-100 dark:border-slate-800 shadow-sm">
                      <AvatarImage src={`https://api.dicebear.com/7.x/initials/svg?seed=${client.name}`} />
                      <AvatarFallback>{client.name[0]}</AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white group-hover:text-orange-500 transition-colors uppercase tracking-tight">{client.name}</h3>
                    <div className="flex items-center gap-2 mt-1">
                        <Badge variant="secondary" className="bg-slate-100 dark:bg-slate-800 text-slate-500 h-5 px-2">Active Client</Badge>
                        {role === "ADMIN" && (
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-blue-500 hover:text-blue-600 hover:bg-blue-50" onClick={() => {
                                    setEditingClient(client);
                                    setEditOpen(true);
                                }}>
                                    <Pencil className="w-3.5 h-3.5" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-rose-500 hover:text-rose-600 hover:bg-rose-50" onClick={() => handleDeleteClient(client.id)}>
                                    <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                            </div>
                        )}
                    </div>
                  </div>
               </div>

               <div className="space-y-4 mb-8">
                  <div className="flex items-center gap-3 text-sm text-slate-500">
                    <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg"><Mail className="w-4 h-4" /></div>
                    <span className="truncate">{client.email}</span>
                  </div>
                  {client.phone && (
                    <div className="flex items-center gap-3 text-sm text-slate-500">
                      <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg"><Phone className="w-4 h-4" /></div>
                      <span>{client.phone}</span>
                    </div>
                  )}
                  {client.address && (
                    <div className="flex items-center gap-3 text-sm text-slate-500">
                      <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg"><MapPin className="w-4 h-4" /></div>
                      <span className="truncate">{client.address}</span>
                    </div>
                  )}
               </div>

               <div className="flex items-center justify-between pt-6 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-blue-500" />
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{client._count.projects} Projects</span>
                  </div>
                  <Button variant="ghost" size="sm" className="text-orange-500 hover:text-orange-600 hover:bg-orange-50 p-0 h-auto gap-1">
                    Details <ExternalLink className="w-3 h-3" />
                  </Button>
               </div>
            </Card>
          ))
        )}
      </div>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Client Profile</DialogTitle>
            </DialogHeader>
            {editingClient && (
                <form onSubmit={handleEditClient} className="space-y-4 pt-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Full Name / Company</label>
                        <Input name="name" defaultValue={editingClient.name} required />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Email Address</label>
                        <Input name="email" type="email" defaultValue={editingClient.email} required />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Phone Number</label>
                        <Input name="phone" defaultValue={editingClient.phone || ""} />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Physical Address</label>
                        <Input name="address" defaultValue={editingClient.address || ""} />
                    </div>
                    <Button type="submit" disabled={creating} className="w-full bg-orange-500 hover:bg-orange-600">
                        {creating ? "Updating..." : "Update Client Profile"}
                    </Button>
                </form>
            )}
          </DialogContent>
      </Dialog>
    </div>
  );
}