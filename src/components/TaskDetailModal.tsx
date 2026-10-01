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
} from "lucide-react";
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
  dueDate?: string | null;
  assignee?: { id: string; name: string; email: string } | null;
  project?: { id: string; name: string } | null;
}

interface TaskDetailModalProps {
  task: Task | null;
  open: boolean;
  onClose: () => void;
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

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

  useEffect(() => {
    if (open && task) {
      fetchComments();
      setCommentText("");
    }
  }, [fetchComments, open, task]);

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
                {task.dueDate && (
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <span className="text-xs text-slate-500 font-medium">
                      {new Date(task.dueDate).toLocaleDateString("en-US", {
                        month: "short", day: "numeric", year: "numeric",
                      })}
                    </span>
                  </div>
                )}
              </div>

              {/* Comments Section */}
              <div className="flex-1 overflow-hidden flex flex-col">
                {/* Comments Header */}
                <div className="flex items-center gap-2 px-6 pt-4 pb-3">
                  <MessageSquare className="w-4 h-4 text-emerald-700" />
                  <span className="font-semibold text-sm text-slate-900 dark:text-white">
                    Comments
                  </span>
                  <span className="bg-slate-100 dark:bg-slate-800 text-slate-500 text-xs font-bold px-2 py-0.5 rounded-full">
                    {comments.length}
                  </span>
                </div>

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
                                ? "bg-[#166534] text-white rounded-tr-sm"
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
                      className="h-9 w-9 bg-[#166534] hover:bg-[#14532d] text-white rounded-xl shadow-sm shadow-emerald-900/20 flex-shrink-0 transition-all disabled:opacity-40"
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
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
