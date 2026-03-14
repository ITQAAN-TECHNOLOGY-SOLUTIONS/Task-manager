"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Send, 
  Users, 
  User, 
  MessageSquare, 
  AlertCircle, 
  CheckCircle2, 
  Search,
  Mail,
  ChevronDown,
  LayoutGrid,
  SendHorizontal
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
}

export default function MessagePage() {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);
  
  const [targetType, setTargetType] = useState<"broadcast" | "single">("broadcast");
  const [users, setUsers] = useState<TeamMember[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetch("/api/team")
      .then((res) => res.json())
      .then((json) => {
        if (json.data) setUsers(json.data);
      });
  }, []);

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (targetType === "single" && !selectedUserId) {
      setStatus({ type: "error", text: "Please select a recipient" });
      return;
    }

    setLoading(true);
    setStatus(null);

    const endpoint = targetType === "broadcast" ? "/api/messages/bulk" : "/api/messages/single";
    const body = targetType === "broadcast" 
      ? { subject, message } 
      : { userId: selectedUserId, subject, message };

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        body: JSON.stringify(body),
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();

      if (res.ok) {
        setStatus({ type: "success", text: data.message });
        setSubject("");
        setMessage("");
        if (targetType === "single") setSelectedUserId("");
      } else {
        setStatus({ type: "error", text: data.error || "Failed to send message" });
      }
    } catch (error) {
      setStatus({ type: "error", text: "A network error occurred" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 pb-10 animate-in fade-in duration-700">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            Communications <span className="text-orange-500">Center</span>
          </h1>
          <p className="text-slate-500 mt-2 font-medium">Reach out to your team members directly or via broadcast.</p>
        </div>
        
        <div className="flex bg-slate-100 dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800">
          <button
            onClick={() => setTargetType("broadcast")}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
              targetType === "broadcast" 
                ? "bg-white dark:bg-slate-800 text-orange-500 shadow-sm" 
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            <Users className="w-4 h-4" />
            Broadcast
          </button>
          <button
            onClick={() => setTargetType("single")}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
              targetType === "single" 
                ? "bg-white dark:bg-slate-800 text-orange-500 shadow-sm" 
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            <User className="w-4 h-4" />
            Direct Mail
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Compose Card */}
        <Card className="lg:col-span-2 p-8 border-none shadow-2xl shadow-slate-200/50 dark:shadow-none bg-white dark:bg-slate-900 rounded-[2.5rem]">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-3 bg-orange-500/10 rounded-2xl">
              <Mail className="w-6 h-6 text-orange-500" />
            </div>
            <div>
              <h3 className="font-black text-xl text-slate-900 dark:text-white">Compose Message</h3>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">
                {targetType === "broadcast" ? "Sending to all recipients" : "Direct message to selected member"}
              </p>
            </div>
          </div>

          <form onSubmit={handleSend} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Subject Line</label>
              <Input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Schedule Update for Next Week"
                required
                className="h-14 bg-slate-50 dark:bg-slate-800/50 border-none rounded-2xl text-base px-6 focus:ring-2 focus:ring-orange-500 transition-all font-medium"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Your Message</label>
              <Textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your email content here..."
                required
                className="min-h-[250px] bg-slate-50 dark:bg-slate-800/50 border-none rounded-[2rem] text-base p-8 focus:ring-2 focus:ring-orange-500 transition-all leading-relaxed"
              />
            </div>

            <AnimatePresence>
              {status && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className={`p-4 rounded-2xl flex items-center gap-3 overflow-hidden ${
                    status.type === "success"
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                      : "bg-rose-50 text-rose-700 border border-rose-100"
                  }`}
                >
                  {status.type === "success" ? <CheckCircle2 className="w-5 h-5 flex-shrink-0" /> : <AlertCircle className="w-5 h-5 flex-shrink-0" />}
                  <span className="text-sm font-bold">{status.text}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-orange-500 hover:bg-orange-600 text-white h-16 text-lg font-black rounded-2xl gap-3 shadow-xl shadow-orange-500/20 transition-all active:scale-[0.98]"
            >
              {loading ? (
                <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <SendHorizontal className="w-6 h-6" /> 
                  {targetType === "broadcast" ? "Send Broadcast Email" : "Send Private Email"}
                </>
              )}
            </Button>
          </form>
        </Card>

        {/* Sidebar/Selector Card */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="p-8 border-none shadow-xl shadow-slate-200/50 dark:shadow-none bg-white dark:bg-slate-900 rounded-[2.5rem]">
            <h3 className="font-black text-lg text-slate-900 dark:text-white mb-6 flex items-center gap-2">
              {targetType === "broadcast" ? <Users className="w-5 h-5 text-orange-500" /> : <User className="w-5 h-5 text-orange-500" />}
              {targetType === "broadcast" ? "Audience" : "Recipient Selection"}
            </h3>

            {targetType === "broadcast" ? (
              <div className="space-y-4">
                <div className="p-4 bg-orange-50 dark:bg-orange-500/5 rounded-2xl border border-orange-100 dark:border-orange-500/10">
                  <div className="flex items-center gap-4 mb-2">
                    <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-500/20 flex items-center justify-center">
                      <Users className="w-5 h-5 text-orange-600" />
                    </div>
                    <span className="font-bold text-slate-700 dark:text-slate-200">Everyone</span>
                  </div>
                  <p className="text-xs text-slate-500 font-medium">This will reach all {users.length} active team members and managers.</p>
                </div>
                
                <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                   <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-widest">
                      <span>Breakdown</span>
                   </div>
                   <div className="space-y-2">
                      <div className="flex justify-between text-sm font-medium">
                        <span className="text-slate-600 dark:text-slate-400">Managers</span>
                        <span className="text-slate-900 dark:text-white">{users.filter(u => u.role === 'MANAGER').length}</span>
                      </div>
                      <div className="flex justify-between text-sm font-medium">
                        <span className="text-slate-600 dark:text-slate-400">Team Members</span>
                        <span className="text-slate-900 dark:text-white">{users.filter(u => u.role === 'TEAM_MEMBER').length}</span>
                      </div>
                   </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input 
                    placeholder="Search member..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-11 h-12 bg-slate-50 dark:bg-slate-800/50 border-none rounded-xl text-sm"
                  />
                </div>
                
                <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 scrollbar-thin">
                  {filteredUsers.map((user) => (
                    <button
                      key={user.id}
                      onClick={() => setSelectedUserId(user.id)}
                      className={`w-full flex items-center gap-3 p-3 rounded-2xl transition-all border-2 ${
                        selectedUserId === user.id 
                          ? "bg-orange-50 border-orange-500 dark:bg-orange-500/10" 
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/50 border-transparent"
                      }`}
                    >
                      <Avatar className="h-10 w-10 border-2 border-white dark:border-slate-800">
                        <AvatarFallback className="bg-slate-100 text-slate-600 font-bold text-xs uppercase">
                          {user.name[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div className="text-left flex-1 min-w-0">
                        <p className={`text-sm font-bold truncate ${selectedUserId === user.id ? 'text-orange-600' : 'text-slate-700 dark:text-slate-200'}`}>
                          {user.name}
                        </p>
                        <p className="text-[10px] text-slate-500 uppercase font-black tracking-tighter">
                          {user.role.replace('_', ' ')}
                        </p>
                      </div>
                      {selectedUserId === user.id && (
                        <div className="h-5 w-5 bg-orange-500 rounded-full flex items-center justify-center">
                          <CheckCircle2 className="w-3 h-3 text-white" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </Card>

          <Card className="p-8 border-none shadow-xl bg-slate-900 text-white rounded-[2.5rem] relative overflow-hidden">
             <div className="relative z-10">
                <h4 className="font-black text-lg mb-2">Pro Tip 💡</h4>
                <p className="text-slate-400 text-xs leading-relaxed">
                  Direct emails are great for individual feedback, while broadcasts should be kept for company-wide announcements.
                </p>
             </div>
             <div className="absolute top-0 right-0 p-4 opacity-10">
                <LayoutGrid className="w-20 h-20" />
             </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
