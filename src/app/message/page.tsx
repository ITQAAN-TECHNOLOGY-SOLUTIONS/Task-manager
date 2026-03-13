"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Send, Users, MessageSquare, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function MessagePage() {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatus(null);

    try {
      const res = await fetch("/api/messages/bulk", {
        method: "POST",
        body: JSON.stringify({ subject, message }),
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();

      if (res.ok) {
        setStatus({ type: "success", text: data.message });
        setSubject("");
        setMessage("");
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
    <div className="p-8 max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">Broadcast Message</h1>
        <p className="text-slate-500">Send an email notification to all team members and managers.</p>
      </div>

      <Card className="p-8 border-slate-200 dark:border-slate-800 shadow-xl">
        <form onSubmit={handleSend} className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Email Subject</label>
            <Input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Important Update Regarding Office Hours"
              required
              className="bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Message Content</label>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type your message here..."
              required
              className="min-h-[200px] bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800"
            />
          </div>

          {status && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-4 rounded-xl flex items-center gap-3 ${
                status.type === "success"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                  : "bg-rose-50 text-rose-700 border border-rose-100"
              }`}
            >
              {status.type === "success" ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
              <span className="text-sm font-medium">{status.text}</span>
            </motion.div>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-orange-500 hover:bg-orange-600 text-white h-12 text-lg font-bold gap-2 shadow-lg shadow-orange-500/30"
          >
            {loading ? "Sending..." : (
              <>
                <Send className="w-5 h-5" /> Send to All Employees
              </>
            )}
          </Button>
        </form>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-6 bg-slate-50 dark:bg-slate-900 border-none">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded-xl">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold">Target Group</p>
              <p className="text-xs text-slate-500">All Team Members & Managers</p>
            </div>
          </div>
        </Card>
        <Card className="p-6 bg-slate-50 dark:bg-slate-900 border-none">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-purple-100 dark:bg-purple-900/30 text-purple-600 rounded-xl">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold">Delivery Method</p>
              <p className="text-xs text-slate-500">Official Company Email</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
