"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  MessageSquare,
  Send,
  Trash2,
  Calendar,
  User,
  Loader2,
  CheckCircle2,
  Clock,
  AlertCircle,
  History,
  Pencil,
  PlusCircle,
  RefreshCw,
  UserCheck,
} from "lucide-react";
import { deadlineState, formatDateTime, formatDuration, timeAgo } from "@/lib/dates";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSession } from "next-auth/react";
import { toast } from "react-toastify";

interface Comment {
  id: string;
  text: string;
  createdAt: string;
  author: {
    id: string;
    name: string;
    role: string;
  };
}

interface Task {
  id: string;
  title: string;
  description?: string | null;
  status: string;
  priority: string;
  startDate?: string | null;
  dueDate?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  createdAt?: string;
  assignee?: { id: string; name: string; email: string } | null;
  project?: { id: string; name: string } | null;
}

interface Activity {
  id: string;
  action: string;
  message: string;
  createdAt: string;
  user: { id: string; name: string; role: string } | null;
}

interface TaskDetailModalProps {
  task: Task | null;
  open: boolean;
  onClose: () => void;
}

const actionStyles: Record<string, { icon: React.ElementType; color: string }> = {
  CREATED: { icon: PlusCircle, color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300" },
  STATUS_CHANGED: { icon: RefreshCw, color: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300" },
  ASSIGNED: { icon: UserCheck, color: "bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300" },
  UPDATED: { icon: Pencil, color: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" },
  COMMENTED: { icon: MessageSquare, color: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300" },
};

const statusConfig: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  PENDING: { label: "Pending", color: "bg-slate-100 text-slate-600 border-slate-200", icon: Clock },
  IN_PROGRESS: { label: "In Progress", color: "bg-blue-50 text-blue-600 border-blue-100", icon: AlertCircle },
  COMPLETED: { label: "Completed", color: "bg-emerald-50 text-emerald-600 border-emerald-100", icon: CheckCircle2 },
};

const priorityConfig: Record<string, { color: string }> = {
  LOW: { color: "bg-slate-100 text-slate-600 border-slate-200" },
  MEDIUM: { color: "bg-yellow-50 text-yellow-600 border-yellow-100" },
  HIGH: { color: "bg-orange-50 text-orange-600 border-orange-100" },
  CRITICAL: { color: "bg-rose-50 text-rose-600 border-rose-100" },
};

export function TaskDetailModal({ task, open, onClose }: TaskDetailModalProps) {
  const { data: session } = useSession();
  const sessionUser = session?.user as { id?: string; role?: string } | undefined;
  const currentUserId = sessionUser?.id;
  const currentUserRole = sessionUser?.role;

  const [comments, setComments] = useState<Comment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [posting, setPosting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [tab, setTab] = useState<"comments" | "activity">("comments");
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loadingActivity, setLoadingActivity] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const commentsEndRef = useRef<HTMLDivElement>(null);

  const fetchComments = useCallback(async () => {
    if (!task) return;
    setLoadingComments(true);
    try {
      const res = await fetch(`/api/tasks/${task.id}/comments`);
      if (res.ok) {
        const json = await res.json();
        setComments(json.data || []);
      }
    } catch {
      // silently fail
    } finally {
      setLoadingComments(false);
    }
  }, [task]);

  const fetchActivity = useCallback(async () => {
    if (!task) return;
    setLoadingActivity(true);
    try {
      const res = await fetch(`/api/tasks/${task.id}/activity`);
      if (res.ok) {
        const json = await res.json();
        setActivities(json.data || []);
      }
    } catch {
      // silently fail
    } finally {
      setLoadingActivity(false);
    }
  }, [task]);

  useEffect(() => {
    if (open && task) {
      fetchComments();
      fetchActivity();
      setCommentText("");
      setTab("comments");
    }
  }, [fetchActivity, fetchComments, open, task]);

  useEffect(() => {
    if (comments.length > 0) {
      commentsEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [comments.length]);

  const handlePostComment = async () => {
    if (!commentText.trim() || !task) return;
    setPosting(true);
    try {
      const res = await fetch(`/api/tasks/${task.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: commentText.trim() }),
      });
      if (res.ok) {
        const json = await res.json();
        setComments((prev) => [...prev, json.data]);
        setCommentText("");
        toast.success("Comment posted!");
        fetchActivity();
      } else {
        const json = await res.json();
        toast.error(json.error || "Failed to post comment");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setPosting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!task) return;
    setDeletingId(commentId);
    try {
      const res = await fetch(`/api/tasks/${task.id}/comments`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commentId }),
      });
      if (res.ok) {
        setComments((prev) => prev.filter((c) => c.id !== commentId));
        toast.success("Comment deleted");
      } else {
        toast.error("Failed to delete comment");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setDeletingId(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handlePostComment();
    }
  };

  if (!task) return null;

  const statusInfo = statusConfig[task.status] || statusConfig.PENDING;
  const StatusIcon = statusInfo.icon;
  const priorityInfo = priorityConfig[task.priority] || priorityConfig.MEDIUM;

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
              {/* Modal Header */}
              <div className="flex items-start justify-between p-6 border-b border-slate-100 dark:border-slate-800">
                <div className="flex-1 pr-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge className={`text-[10px] font-bold border rounded-full px-2 py-0.5 ${priorityInfo.color}`}>
                      {task.priority}
                    </Badge>
                    {task.project && (
                      <Badge variant="outline" className="text-[10px] rounded-full px-2 py-0.5 text-emerald-700 border-emerald-200 bg-emerald-50">
                        {task.project.name}
                      </Badge>
                    )}
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white leading-tight">
                    {task.title}
                  </h2>
                  {task.description && (
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                      {task.description}
                    </p>
                  )}
                </div>
                <button
                  onClick={onClose}
                  className="flex-shrink-0 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Task Meta Info */}
              <div className="flex flex-wrap items-center gap-4 px-6 py-4 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <StatusIcon className="w-4 h-4 text-slate-400" />
                  <Badge className={`text-[10px] font-bold border rounded-full px-3 py-1 ${statusInfo.color}`}>
                    {statusInfo.label}
                  </Badge>
                </div>
                {task.assignee && (
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-slate-400" />
                    <div className="flex items-center gap-1.5">
                      <Avatar className="w-5 h-5">
                        <AvatarFallback className="text-[8px] bg-emerald-100 text-emerald-700">
                          {task.assignee.name[0]}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        {task.assignee.name}
                      </span>
                    </div>
                  </div>
                )}
                {(() => {
                  const state = deadlineState(task);
                  const label = { completed_on_time: "Finished on time", completed_late: "Finished late", overdue: "Overdue", due: "In schedule", none: "No deadline" }[state];
                  const late = state === "overdue" || state === "completed_late";
                  return (
                    <span className={`text-[10px] font-bold rounded-full px-2.5 py-1 ${late ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-700"}`}>
                      {label}
                    </span>
                  );
                })()}
              </div>

              {/* Schedule: planned vs actual times */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-px bg-slate-100 dark:bg-slate-800 border-b border-slate-100 dark:border-slate-800">
                {[
                  { label: "Created", value: formatDateTime(task.createdAt) },
                  { label: "Planned start", value: formatDateTime(task.startDate, "Not set") },
                  { label: "Deadline (end)", value: formatDateTime(task.dueDate, "Not set") },
                  { label: "Actually started", value: formatDateTime(task.startedAt, "Not started yet") },
                  { label: "Actually completed", value: formatDateTime(task.completedAt, "Not completed yet") },
                  {
                    label: "Time taken",
                    value: task.completedAt
                      ? formatDuration(task.startedAt || task.createdAt, task.completedAt) ?? "—"
                      : task.startedAt
                        ? `${formatDuration(task.startedAt, new Date()) ?? "—"} so far`
                        : "—",
                  },
                ].map((item) => (
                  <div key={item.label} className="bg-white dark:bg-slate-900 px-4 py-2.5">
                    <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      <Calendar className="w-3 h-3" /> {item.label}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-slate-700 dark:text-slate-200">{item.value}</p>
                  </div>
                ))}
              </div>

              {/* Comments / Activity */}
              <div className="flex-1 overflow-hidden flex flex-col">
                <div className="flex items-center gap-1 px-6 pt-4 pb-3">
                  {([
                    { id: "comments", label: "Comments", icon: MessageSquare, count: comments.length },
                    { id: "activity", label: "Activity", icon: History, count: activities.length },
                  ] as const).map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setTab(item.id)}
                      className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm font-semibold transition-colors ${
                        tab === item.id
                          ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300"
                          : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                    >
                      <item.icon className="w-4 h-4" />
                      {item.label}
                      <span className="bg-slate-100 dark:bg-slate-800 text-slate-500 text-xs font-bold px-2 py-0.5 rounded-full">
                        {item.count}
                      </span>
                    </button>
                  ))}
                </div>

                {tab === "activity" ? (
                  <div className="flex-1 overflow-y-auto px-6 pb-6">
                    {loadingActivity ? (
                      <div className="flex items-center justify-center py-10">
                        <Loader2 className="w-6 h-6 animate-spin text-emerald-700" />
                      </div>
                    ) : activities.length === 0 ? (
                      <p className="py-10 text-center text-sm text-slate-400">No activity recorded yet.</p>
                    ) : (
                      <ol className="relative border-l border-slate-200 dark:border-slate-700 ml-3 space-y-4">
                        {activities.map((activity) => {
                          const style = actionStyles[activity.action] || actionStyles.UPDATED;
                          const Icon = style.icon;
                          return (
                            <li key={activity.id} className="relative ml-5">
                              <span className={`absolute -left-8 top-0 flex h-6 w-6 items-center justify-center rounded-full ring-4 ring-white dark:ring-slate-900 ${style.color}`}>
                                <Icon className="h-3 w-3" />
                              </span>
                              <p className="text-sm text-slate-700 dark:text-slate-200">
                                <strong>{activity.user?.name ?? "Deleted user"}</strong> {activity.message}
                              </p>
                              <p className="text-[10px] text-slate-400" title={formatDateTime(activity.createdAt)}>
                                {formatDateTime(activity.createdAt)} · {timeAgo(activity.createdAt)}
                              </p>
                            </li>
                          );
                        })}
                      </ol>
                    )}
                  </div>
                ) : (
                <>
                {/* Comments List */}
                <div className="flex-1 overflow-y-auto px-6 space-y-4 pb-4">
                  {loadingComments ? (
                    <div className="flex items-center justify-center py-10">
                      <Loader2 className="w-6 h-6 animate-spin text-emerald-700" />
                    </div>
                  ) : comments.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-10 text-center">
                      <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center mb-3">
                        <MessageSquare className="w-6 h-6 text-slate-300 dark:text-slate-600" />
                      </div>
                      <p className="text-sm font-medium text-slate-400">No comments yet</p>
                      <p className="text-xs text-slate-400 mt-1">Be the first to start the conversation!</p>
                    </div>
                  ) : (
                    comments.map((comment) => {
                      const isOwnComment = comment.author.id === currentUserId;
                      const canDelete = isOwnComment || currentUserRole === "ADMIN";
                      return (
                        <motion.div
                          key={comment.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={`flex gap-3 group ${isOwnComment ? "flex-row-reverse" : ""}`}
                        >
                          <Avatar className="w-8 h-8 flex-shrink-0 mt-0.5">
                            <AvatarFallback className={`text-[11px] font-bold ${
                              comment.author.role === "ADMIN" ? "bg-purple-100 text-purple-600" :
                              comment.author.role === "MANAGER" ? "bg-blue-100 text-blue-600" :
                              "bg-emerald-100 text-emerald-700"
                            }`}>
                              {comment.author.name[0]}
                            </AvatarFallback>
                          </Avatar>
                          <div className={`flex-1 max-w-[80%] ${isOwnComment ? "items-end" : "items-start"} flex flex-col`}>
                            <div className={`flex items-center gap-2 mb-1 ${isOwnComment ? "flex-row-reverse" : ""}`}>
                              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                {isOwnComment ? "You" : comment.author.name}
                              </span>
                              <Badge variant="outline" className={`text-[9px] px-1.5 py-0 rounded-full font-bold ${
                                comment.author.role === "ADMIN" ? "border-purple-200 text-purple-500" :
                                comment.author.role === "MANAGER" ? "border-blue-200 text-blue-500" :
                                "border-emerald-200 text-emerald-700"
                              }`}>
                                {comment.author.role.replace("_", " ")}
                              </Badge>
                              <span className="text-[10px] text-slate-400">{timeAgo(comment.createdAt)}</span>
                            </div>
                            <div className={`relative px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                              isOwnComment
                                ? "bg-brand text-white rounded-tr-sm"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-tl-sm"
                            }`}>
                              {comment.text}
                              {canDelete && (
                                <button
                                  onClick={() => handleDeleteComment(comment.id)}
                                  disabled={deletingId === comment.id}
                                  className={`absolute -top-2 ${isOwnComment ? "-left-2" : "-right-2"} w-5 h-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-full flex items-center justify-center text-rose-400 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition-all shadow-sm`}
                                >
                                  {deletingId === comment.id ? (
                                    <Loader2 className="w-2.5 h-2.5 animate-spin" />
                                  ) : (
                                    <Trash2 className="w-2.5 h-2.5" />
                                  )}
                                </button>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      );
                    })
                  )}
                  <div ref={commentsEndRef} />
                </div>

                {/* Comment Input */}
                <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-end gap-3 bg-slate-50 dark:bg-slate-800 rounded-2xl p-3">
                    <Avatar className="w-8 h-8 flex-shrink-0 mb-0.5">
                      <AvatarFallback className="text-[11px] font-bold bg-emerald-100 text-emerald-700">
                        {(session?.user?.name || "U")[0]}
                      </AvatarFallback>
                    </Avatar>
                    <textarea
                      ref={textareaRef}
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Write a comment... (Enter to send, Shift+Enter for new line)"
                      rows={1}
                      className="flex-1 bg-transparent text-sm text-slate-700 dark:text-slate-200 placeholder-slate-400 resize-none outline-none leading-relaxed min-h-[36px] max-h-[120px]"
                      style={{ scrollbarWidth: "none" }}
                    />
                    <Button
                      size="icon"
                      disabled={!commentText.trim() || posting}
                      onClick={handlePostComment}
                      className="h-9 w-9 bg-brand hover:bg-brand-hover text-white rounded-xl shadow-sm shadow-emerald-900/20 flex-shrink-0 transition-all disabled:opacity-40"
                    >
                      {posting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-2 ml-11">
                    Press <kbd className="px-1 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-[9px]">Enter</kbd> to send
                  </p>
                </div>
                </>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
