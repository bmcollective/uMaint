import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Clock, DollarSign, User, Wrench, Timer, CalendarDays, RefreshCw } from "lucide-react";
import type { MaintenanceTask, Equipment, EquipmentCategory, Property, TaskHistory } from "@shared/schema";

function formatFrequency(days: number): string {
  if (days % 365 === 0) return `Every ${days / 365} year${days / 365 > 1 ? "s" : ""}`;
  if (days % 30 === 0) return `Every ${days / 30} month${days / 30 > 1 ? "s" : ""}`;
  if (days % 7 === 0) return `Every ${days / 7} week${days / 7 > 1 ? "s" : ""}`;
  return `Every ${days} day${days > 1 ? "s" : ""}`;
}

const getPriorityBadge = (priority?: string | null) => {
  switch (priority) {
    case "high": return "bg-red-100 text-red-700 border-red-200";
    case "medium": return "bg-amber-100 text-amber-700 border-amber-200";
    case "low": return "bg-green-100 text-green-700 border-green-200";
    default: return "bg-gray-100 text-gray-700 border-gray-200";
  }
};

interface TaskDetailDialogProps {
  task: MaintenanceTask | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  equipment?: Equipment[];
  categories?: EquipmentCategory[];
  activeProperty?: Property | null;
}

export default function TaskDetailDialog({
  task,
  open,
  onOpenChange,
  equipment,
  categories,
  activeProperty,
}: TaskDetailDialogProps) {
  const { data: taskHistory } = useQuery<TaskHistory[]>({
    queryKey: ["/api/tasks", task?.id, "history"],
    retry: false,
    enabled: !!task?.id && open,
  });

  if (!task) return null;

  const taskEquipment = equipment?.find(eq => eq.id === task.equipmentId);
  const equipmentCategory = taskEquipment ? categories?.find(c => c.id === taskEquipment.categoryId) : null;

  const today = new Date().toISOString().split("T")[0];
  const isOverdue = task.dueDate < today && !task.completedAt;
  const daysUntilDue = Math.round((new Date(task.dueDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
  const daysOverdue = Math.round((new Date().getTime() - new Date(task.dueDate).getTime()) / (1000 * 60 * 60 * 24));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md mx-auto max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-left">Task Details</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Title + Priority + Status */}
          <div className="space-y-2">
            <div className="flex items-start gap-2 flex-wrap">
              <h3 className="text-base font-semibold text-foreground flex-1">{task.title}</h3>
              {task.priority && (
                <Badge variant="outline" className={getPriorityBadge(task.priority)}>
                  {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)} Priority
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-3 text-sm flex-wrap">
              {task.completedAt ? (
                <span className="text-green-600 font-medium">
                  ✓ Completed {new Date(task.completedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                </span>
              ) : isOverdue ? (
                <span className="text-red-600 font-medium">{daysOverdue} day{daysOverdue !== 1 ? "s" : ""} overdue</span>
              ) : daysUntilDue === 0 ? (
                <span className="text-orange-600 font-medium">Due today</span>
              ) : (
                <span className="text-blue-600 font-medium">Due in {daysUntilDue} day{daysUntilDue !== 1 ? "s" : ""}</span>
              )}
              <span className="text-muted-foreground flex items-center gap-1">
                <CalendarDays className="w-3.5 h-3.5" />
                {new Date(task.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
              </span>
            </div>
          </div>

          {/* Property */}
          {activeProperty && (
            <div className="text-sm">
              <span className="font-medium text-muted-foreground">Property: </span>
              <span className="text-foreground">{activeProperty.name}</span>
            </div>
          )}

          {/* Equipment & Category */}
          {(taskEquipment || equipmentCategory) && (
            <div className="flex items-start gap-2 text-sm p-2.5 bg-muted/40 rounded-lg">
              <Wrench className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
              <div>
                {equipmentCategory && (
                  <div className="text-muted-foreground text-xs">{equipmentCategory.name}</div>
                )}
                {taskEquipment && (
                  <div className="text-foreground font-medium">{taskEquipment.name}</div>
                )}
                {taskEquipment && (taskEquipment.make || taskEquipment.model) && (
                  <div className="text-muted-foreground text-xs">
                    {[taskEquipment.make, taskEquipment.model].filter(Boolean).join(" ")}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Description */}
          {task.description && (
            <div className="text-sm">
              <p className="font-medium text-muted-foreground mb-1">Description</p>
              <p className="text-foreground">{task.description}</p>
            </div>
          )}

          {/* Instructions */}
          {task.instructions && (
            <div className="text-sm">
              <p className="font-medium text-muted-foreground mb-1">Instructions</p>
              <p className="text-foreground whitespace-pre-wrap leading-relaxed">{task.instructions}</p>
            </div>
          )}

          {/* Estimates row */}
          {(task.estimatedDurationHours || task.estimatedCostDIY || task.estimatedCostContractor || task.frequency) && (
            <div className="grid grid-cols-2 gap-2 text-sm">
              {task.frequency && (
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{formatFrequency(task.frequency)}</span>
                </div>
              )}
              {task.estimatedDurationHours && (
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Timer className="w-3.5 h-3.5" />
                  <span>{task.estimatedDurationHours}h estimated</span>
                </div>
              )}
              {task.estimatedCostDIY && (
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <DollarSign className="w-3.5 h-3.5" />
                  <span>DIY: {task.estimatedCostDIY}</span>
                </div>
              )}
              {task.estimatedCostContractor && (
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <DollarSign className="w-3.5 h-3.5" />
                  <span>Contractor: {task.estimatedCostContractor}</span>
                </div>
              )}
            </div>
          )}

          {/* Completion History */}
          {taskHistory && taskHistory.length > 0 && (
            <div className="border-t pt-4">
              <h4 className="text-sm font-semibold text-foreground mb-3">Completion History</h4>
              <div className="space-y-2">
                {taskHistory.map((history) => (
                  <Card key={history.id} className="bg-muted/30">
                    <CardContent className="p-3 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-foreground">
                          {new Date(history.completedAt).toLocaleDateString("en-US", {
                            month: "short", day: "numeric", year: "numeric"
                          })}
                          {" at "}
                          {new Date(history.completedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                        {history.completedByType && (
                          <Badge variant="outline" className="text-xs">
                            {history.completedByType === "contractor" ? (
                              <><User className="w-3 h-3 mr-1" />Contractor</>
                            ) : (
                              "DIY"
                            )}
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        {(history.hoursSpent !== null || history.minutesSpent !== null) && (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {history.hoursSpent || 0}h {history.minutesSpent || 0}m
                          </span>
                        )}
                        {history.totalCost && (
                          <span className="flex items-center gap-1">
                            <DollarSign className="w-3 h-3" />
                            {history.totalCost}
                          </span>
                        )}
                      </div>
                      {history.notes && (
                        <p className="text-xs text-muted-foreground">{history.notes}</p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
