import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ClipboardList } from "lucide-react";
import TaskCard from "@/components/tasks/task-card";
import CompleteTaskDialog from "@/components/tasks/complete-task-dialog";
import type { Property, MaintenanceTask, Equipment } from "@shared/schema";

export default function UpcomingTasks() {
  const [, setLocation] = useLocation();
  const [selectedTask, setSelectedTask] = useState<MaintenanceTask | null>(null);
  const [isTaskDetailOpen, setIsTaskDetailOpen] = useState(false);
  const [taskToComplete, setTaskToComplete] = useState<MaintenanceTask | null>(null);
  const [isCompleteDialogOpen, setIsCompleteDialogOpen] = useState(false);

  const handleTaskDetail = (task: MaintenanceTask) => {
    setSelectedTask(task);
    setIsTaskDetailOpen(true);
  };

  const handleEditTask = (task: MaintenanceTask) => {
    // Dispatch custom event to open task creation dialog with edit data
    window.dispatchEvent(new CustomEvent('openTaskDialog', { 
      detail: { editTask: task } 
    }));
  };

  const handleCompleteTask = (task: MaintenanceTask) => {
    setTaskToComplete(task);
    setIsCompleteDialogOpen(true);
  };
  
  const { data: properties } = useQuery<Property[]>({
    queryKey: ["/api/properties"],
    retry: false,
  });

  const activeProperty = properties?.find(p => p.isActive);

  const { data: tasks } = useQuery<MaintenanceTask[]>({
    queryKey: ["/api/properties", activeProperty?.id, "tasks"],
    retry: false,
    enabled: !!activeProperty,
  });

  const { data: equipment } = useQuery<Equipment[]>({
    queryKey: ["/api/properties", activeProperty?.id, "equipment"],
    retry: false,
    enabled: !!activeProperty,
  });

  const sortedTasks = tasks
    ?.filter(task => !task.completedAt)
    .sort((a, b) => {
      const today = new Date().toISOString().split('T')[0];
      const aOverdue = a.dueDate < today;
      const bOverdue = b.dueDate < today;
      if (aOverdue && !bOverdue) return -1;
      if (!aOverdue && bOverdue) return 1;
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    }) || [];
  
  const upcomingTasks = sortedTasks.slice(0, 4);
  const totalPending = sortedTasks.length;

  const getEquipmentName = (equipmentId: string | null | undefined) => {
    if (!equipmentId) return undefined;
    return equipment?.find(e => e.id === equipmentId)?.name;
  };

  if (!activeProperty) {
    return null;
  }

  return (
    <section className="px-4 pt-[1px] pb-[1px]">
      <Card className="card-shadow-md overflow-hidden">
        <CardContent className="p-0">
          <div className="px-3 py-2.5 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-primary" />
                <h2 className="text-base font-semibold text-gray-900">Upcoming Tasks</h2>
                {totalPending > 0 && (
                  <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                    {totalPending}
                  </Badge>
                )}
              </div>
              <Button 
                size="sm" 
                variant="ghost" 
                className="text-primary font-medium text-sm px-2 py-1 h-auto"
                onClick={() => setLocation("/tasks")}
              >
                View All
              </Button>
            </div>
          </div>
          
          {upcomingTasks.length === 0 ? (
            <div className="px-3 py-4 text-center text-gray-500">
              <p className="text-sm">No upcoming tasks</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {upcomingTasks.map((task, index) => (
                <div 
                  key={task.id} 
                  className="px-3 py-2.5 task-slide-in"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <TaskCard 
                    task={task} 
                    equipmentName={getEquipmentName(task.equipmentId)}
                    compact 
                    onView={handleTaskDetail}
                    onEdit={handleEditTask}
                    onComplete={handleCompleteTask}
                  />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      {/* Task Detail Dialog */}
      <Dialog open={isTaskDetailOpen} onOpenChange={setIsTaskDetailOpen}>
        <DialogContent className="max-w-md mx-auto">
          <DialogHeader>
            <DialogTitle>Task Details</DialogTitle>
          </DialogHeader>
          {selectedTask && (
            <div className="space-y-4">
              <div className="space-y-3">
                <div>
                  <span className="font-medium text-gray-500">Title:</span>
                  <p className="text-gray-900">{selectedTask.title}</p>
                </div>
                {selectedTask.description && (
                  <div>
                    <span className="font-medium text-gray-500">Description:</span>
                    <p className="text-gray-900">{selectedTask.description}</p>
                  </div>
                )}
                <div>
                  <span className="font-medium text-gray-500">Due Date:</span>
                  <p className="text-gray-900">{new Date(selectedTask.dueDate).toLocaleDateString()}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-500">Priority:</span>
                  <p className="text-gray-900 capitalize">{selectedTask.priority}</p>
                </div>
                {selectedTask.instructions && (
                  <div>
                    <span className="font-medium text-gray-500">Instructions:</span>
                    <p className="text-gray-900 whitespace-pre-wrap">{selectedTask.instructions}</p>
                  </div>
                )}
              </div>
              <div className="flex space-x-2 pt-4">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setIsTaskDetailOpen(false)}
                >
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      {/* Complete Task Dialog */}
      <CompleteTaskDialog
        task={taskToComplete}
        open={isCompleteDialogOpen}
        onOpenChange={setIsCompleteDialogOpen}
      />
    </section>
  );
}
