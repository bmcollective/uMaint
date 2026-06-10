import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { CheckCircle, Eye, Pencil, Wrench, AlertTriangle, Clock, Calendar, DollarSign, Timer } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MaintenanceTask } from "@shared/schema";

interface TaskCardProps {
  task: MaintenanceTask;
  equipmentName?: string;
  compact?: boolean;
  onView?: (task: MaintenanceTask) => void;
  onEdit?: (task: MaintenanceTask) => void;
  onComplete?: (task: MaintenanceTask) => void;
}

const getPriorityConfig = (priority?: string | null) => {
  switch (priority) {
    case "high":
      return {
        border: "priority-border-high",
        badge: "bg-red-100 text-red-700 border-red-200",
        icon: AlertTriangle,
        label: "High",
        dot: "bg-red-500",
      };
    case "medium":
      return {
        border: "priority-border-medium",
        badge: "bg-amber-100 text-amber-700 border-amber-200",
        icon: Clock,
        label: "Medium",
        dot: "bg-amber-500",
      };
    case "low":
    default:
      return {
        border: "priority-border-low",
        badge: "bg-green-100 text-green-700 border-green-200",
        icon: Calendar,
        label: "Low",
        dot: "bg-green-500",
      };
  }
};

function getTaskStatus(task: MaintenanceTask) {
  if (task.completedAt) return { text: "Completed", color: "bg-green-500", textColor: "text-green-600" };

  const today = new Date().toISOString().split("T")[0];
  const dueDate = task.dueDate;

  if (dueDate < today) {
    const daysOverdue = Math.round(
      (new Date().getTime() - new Date(dueDate).getTime()) / (1000 * 60 * 60 * 24)
    );
    return {
      text: `${daysOverdue} day${daysOverdue !== 1 ? "s" : ""} overdue`,
      color: "bg-red-500",
      textColor: "text-red-600",
    };
  }

  const daysUntilDue = Math.round(
    (new Date(dueDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
  );
  if (daysUntilDue === 0) {
    return { text: "Due today", color: "bg-orange-500", textColor: "text-orange-600" };
  }
  if (daysUntilDue <= 7) {
    return {
      text: `Due in ${daysUntilDue} day${daysUntilDue !== 1 ? "s" : ""}`,
      color: "bg-orange-400",
      textColor: "text-orange-500",
    };
  }
  return {
    text: `Due in ${daysUntilDue} day${daysUntilDue !== 1 ? "s" : ""}`,
    color: "bg-blue-400",
    textColor: "text-blue-600",
  };
}

function ActionButtons({
  task,
  onView,
  onEdit,
  onComplete,
  size = "sm",
}: {
  task: MaintenanceTask;
  onView?: (task: MaintenanceTask) => void;
  onEdit?: (task: MaintenanceTask) => void;
  onComplete?: (task: MaintenanceTask) => void;
  size?: "sm" | "md";
}) {
  const iconClass = size === "md" ? "w-4 h-4" : "w-3.5 h-3.5";
  const btnClass = size === "md" ? "p-2 h-auto" : "p-1.5 h-auto";

  return (
    <div className="flex items-center gap-0.5 flex-shrink-0">
      {onView && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onView(task)}
              className={cn(btnClass, "text-muted-foreground hover:text-primary btn-press")}
              data-testid="button-view-task"
            >
              <Eye className={iconClass} />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">View details</TooltipContent>
        </Tooltip>
      )}
      {onEdit && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onEdit(task)}
              className={cn(btnClass, "text-muted-foreground hover:text-primary btn-press")}
              data-testid="button-edit-task"
            >
              <Pencil className={iconClass} />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">Edit task</TooltipContent>
        </Tooltip>
      )}
      {!task.completedAt && onComplete && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onComplete(task)}
              className={cn(btnClass, "text-muted-foreground hover:text-green-600 btn-press")}
              data-testid="button-complete-task"
            >
              <CheckCircle className={iconClass} />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">Mark complete</TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}

export default function TaskCard({
  task,
  equipmentName,
  compact = false,
  onView,
  onEdit,
  onComplete,
}: TaskCardProps) {
  const priorityConfig = getPriorityConfig(task.priority);
  const PriorityIcon = priorityConfig.icon;
  const status = getTaskStatus(task);

  const content = (
    <div className={cn("flex items-start gap-2.5", compact ? "pl-2 py-1.5" : "")}>
      {/* Status dot */}
      <div className="flex-shrink-0 mt-1">
        <div className={cn("rounded-full", compact ? "w-2.5 h-2.5" : "w-3 h-3", status.color)} />
      </div>

      {/* Body */}
      <div className="flex-1 min-w-0">
        {/* Title + priority badge */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <h3 className={cn("font-semibold text-foreground leading-tight", compact ? "text-sm" : "text-sm")}>
            {task.title}
          </h3>
          {task.priority && (
            <Badge
              variant="outline"
              className={cn("text-[10px] px-1.5 py-0 gap-0.5", compact ? "h-4" : "h-4", priorityConfig.badge)}
            >
              <PriorityIcon className="w-2.5 h-2.5" />
              {priorityConfig.label}
            </Badge>
          )}
        </div>

        {/* Equipment */}
        {equipmentName && (
          <div className="flex items-center mt-0.5 text-xs text-muted-foreground">
            <Wrench className="w-3 h-3 mr-1 flex-shrink-0" />
            <span className="truncate">{equipmentName}</span>
          </div>
        )}

        {/* Description */}
        {task.description && (
          <p className={cn("text-xs text-muted-foreground mt-0.5", compact ? "line-clamp-1" : "line-clamp-2")}>
            {task.description}
          </p>
        )}

        {/* Meta row: status + duration + cost */}
        <div className="flex items-center mt-1.5 gap-2 flex-wrap">
          <span className={cn("text-xs font-medium", status.textColor)}>{status.text}</span>
          {task.estimatedDurationHours && (
            <span className="flex items-center text-xs text-muted-foreground">
              <Timer className="w-3 h-3 mr-0.5" />
              {task.estimatedDurationHours}h
            </span>
          )}
          {(task.estimatedCostDIY || task.estimatedCostContractor) && (
            <span className="flex items-center text-xs text-muted-foreground">
              <DollarSign className="w-3 h-3 mr-0.5" />
              {task.estimatedCostDIY || task.estimatedCostContractor}
            </span>
          )}
        </div>
      </div>

      {/* Action buttons */}
      <ActionButtons
        task={task}
        onView={onView}
        onEdit={onEdit}
        onComplete={onComplete}
        size={compact ? "sm" : "md"}
      />
    </div>
  );

  if (compact) {
    return (
      <div className={cn("rounded-md transition-all duration-200", priorityConfig.border)}>
        {content}
      </div>
    );
  }

  return (
    <Card className={cn("card-shadow-md card-hover-lift overflow-hidden transition-all duration-200", priorityConfig.border)}>
      <CardContent className="p-3">{content}</CardContent>
    </Card>
  );
}
