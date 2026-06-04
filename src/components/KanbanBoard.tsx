"use client";

import { useEffect, useState } from "react";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Calendar, MessageSquare, Pencil, Trash2 } from "lucide-react";

interface Task {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  dueDate: string;
  assignee?: { id: string; name: string; email: string };
  project?: { id: string; name: string };
}

interface KanbanBoardProps {
  tasks: Task[];
  role: string;
  onUpdateStatus: (taskId: string, newStatus: string) => Promise<void>;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onViewComments: (task: Task) => void;
}

const COLUMNS = [
  { id: "PENDING", title: "To Do", color: "bg-slate-100 dark:bg-slate-800", dot: "bg-slate-500" },
  { id: "IN_PROGRESS", title: "In Progress", color: "bg-blue-50 dark:bg-blue-900/20", dot: "bg-blue-500" },
  { id: "COMPLETED", title: "Completed", color: "bg-emerald-50 dark:bg-emerald-900/20", dot: "bg-emerald-500" },
];

export function KanbanBoard({
  tasks,
  role,
  onUpdateStatus,
  onEditTask,
  onDeleteTask,
  onViewComments,
}: KanbanBoardProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [localTasks, setLocalTasks] = useState<Task[]>([]);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Sync local tasks with props when they change
  useEffect(() => {
    setLocalTasks(tasks);
  }, [tasks]);

  if (!isMounted) return null;

  const onDragEnd = async (result: DropResult) => {
    const { destination, source, draggableId } = result;

    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    // Only Admins or Managers (or Team Members dragging their own tasks) can move tasks
    // For simplicity, we just allow the drag and let the backend/onUpdateStatus handle authorization
    
    // Optimistic UI update
    const newStatus = destination.droppableId;
    const previousTasks = [...localTasks];
    
    setLocalTasks(prev => 
      prev.map(t => t.id === draggableId ? { ...t, status: newStatus } : t)
    );

    try {
      await onUpdateStatus(draggableId, newStatus);
    } catch (e) {
      // Revert if failed
      setLocalTasks(previousTasks);
    }
  };

  const getTasksByStatus = (status: string) => {
    return localTasks.filter(t => t.status === status);
  };

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="flex gap-6 overflow-x-auto pb-4 items-start w-full">
        {COLUMNS.map((col) => (
          <div key={col.id} className="flex-1 min-w-[320px] max-w-[400px] flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-full ${col.dot}`} />
                <h3 className="font-bold text-slate-700 dark:text-slate-300">{col.title}</h3>
              </div>
              <Badge variant="secondary" className="bg-slate-200 dark:bg-slate-800 text-slate-500 rounded-full">
                {getTasksByStatus(col.id).length}
              </Badge>
            </div>

            <Droppable droppableId={col.id}>
              {(provided, snapshot) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  className={`min-h-[200px] rounded-3xl p-3 ${col.color} border border-transparent transition-colors ${
                    snapshot.isDraggingOver ? "border-dashed border-slate-400 dark:border-slate-500 bg-slate-200/50 dark:bg-slate-800/50" : ""
                  }`}
                >
                  <div className="flex flex-col gap-3">
                    {getTasksByStatus(col.id).map((task, index) => (
                      <Draggable key={task.id} draggableId={task.id} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className={`outline-none`}
                            style={{ ...provided.draggableProps.style }}
                          >
                            <Card className={`p-5 border-none shadow-sm rounded-2xl bg-white dark:bg-slate-900 transition-all group relative cursor-grab active:cursor-grabbing ${
                              snapshot.isDragging ? "shadow-xl ring-2 ring-orange-500/50 scale-[1.02] rotate-1" : "hover:shadow-md"
                            }`}>
                              <div className="mb-3 flex items-start justify-between">
                                <Badge variant="outline" className={`rounded-lg px-2 py-0.5 font-medium border text-[10px]`}>
                                  {task.priority}
                                </Badge>
                                <div className="flex items-center gap-1">
                                    {(role === "ADMIN" || role === "MANAGER") && (
                                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Button variant="ghost" size="icon" className="h-6 w-6 text-blue-500 hover:text-blue-600 hover:bg-blue-50" onClick={(e) => { e.stopPropagation(); onEditTask(task); }}>
                                                <Pencil className="w-3 h-3" />
                                            </Button>
                                            <Button variant="ghost" size="icon" className="h-6 w-6 text-rose-500 hover:text-rose-600 hover:bg-rose-50" onClick={(e) => { e.stopPropagation(); onDeleteTask(task.id); }}>
                                                <Trash2 className="w-3 h-3" />
                                            </Button>
                                        </div>
                                    )}
                                    <button
                                      onClick={(e) => { e.stopPropagation(); onViewComments(task); }}
                                      className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-orange-500 transition-colors"
                                    >
                                      <MessageSquare className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                              </div>
                              
                              <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-1.5 line-clamp-2 leading-snug">{task.title}</h4>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-4 line-clamp-2 leading-relaxed">
                                  {task.project?.name && <span className="text-orange-500 font-bold block mb-0.5">[{task.project.name.toUpperCase()}]</span>}
                                  {task.description || "No description."}
                              </p>
                              
                              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800/60">
                                <div className="flex items-center gap-2">
                                  {task.assignee ? (
                                      <>
                                          <Avatar className="w-6 h-6 ring-2 ring-white dark:ring-slate-800">
                                              <AvatarFallback className="bg-slate-100 text-[9px]">{task.assignee.name[0]}</AvatarFallback>
                                          </Avatar>
                                          <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300">{task.assignee.name}</span>
                                      </>
                                  ) : (
                                      <span className="text-[10px] text-slate-400 italic">Unassigned</span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1 text-[9px] text-slate-400 font-medium">
                                    <Calendar className="w-3 h-3 text-blue-500" />
                                    {task.dueDate ? new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : "-"}
                                </div>
                              </div>
                            </Card>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                </div>
              )}
            </Droppable>
          </div>
        ))}
      </div>
    </DragDropContext>
  );
}
