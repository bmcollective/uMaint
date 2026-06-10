import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { MaintenanceTask } from "@shared/schema";

const triggerConfetti = () => {
  const colors = ['#22c55e', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4'];
  const container = document.body;
  
  for (let i = 0; i < 40; i++) {
    const confetti = document.createElement('div');
    confetti.className = 'confetti-piece';
    confetti.style.left = `${Math.random() * 100}%`;
    confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    confetti.style.animationDelay = `${Math.random() * 0.5}s`;
    confetti.style.animationDuration = `${2 + Math.random() * 1}s`;
    confetti.style.borderRadius = Math.random() > 0.5 ? '50%' : '0';
    container.appendChild(confetti);
    
    setTimeout(() => confetti.remove(), 3500);
  }
};

interface CompleteTaskDialogProps {
  task: MaintenanceTask | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function CompleteTaskDialog({
  task,
  open,
  onOpenChange,
}: CompleteTaskDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [completedAt, setCompletedAt] = useState("");
  const [hoursSpent, setHoursSpent] = useState("");
  const [minutesSpent, setMinutesSpent] = useState("");
  const [totalCost, setTotalCost] = useState("");
  const [completedByType, setCompletedByType] = useState<"diy" | "contractor">("diy");
  const [notes, setNotes] = useState("");

  // Set default completion time to NOW when dialog opens
  useEffect(() => {
    if (open && task) {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      setCompletedAt(`${year}-${month}-${day}T${hours}:${minutes}`);
      setHoursSpent("");
      setMinutesSpent("");
      setTotalCost("");
      setCompletedByType("diy");
      setNotes("");
    }
  }, [open, task]);

  const completeTaskMutation = useMutation({
    mutationFn: async () => {
      if (!task) return;

      await apiRequest("POST", `/api/tasks/${task.id}/complete`, {
        completedAt: completedAt ? new Date(completedAt).toISOString() : new Date().toISOString(),
        hoursSpent: hoursSpent ? parseInt(hoursSpent) : undefined,
        minutesSpent: minutesSpent ? parseInt(minutesSpent) : undefined,
        totalCost: totalCost || undefined,
        completedByType,
        notes: notes || "",
      });
    },
    onSuccess: () => {
      // Trigger confetti celebration for high priority tasks
      if (task?.priority === 'high') {
        triggerConfetti();
      }
      
      // Invalidate all task-related queries to refresh the UI
      queryClient.invalidateQueries({ queryKey: ["/api/properties"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      // This is the key pattern used by dashboard and tasks pages
      queryClient.invalidateQueries({ 
        predicate: (query) => {
          const key = query.queryKey;
          return Array.isArray(key) && 
                 key.length >= 3 && 
                 key[0] === "/api/properties" && 
                 key[2] === "tasks";
        }
      });
      toast({
        title: "Task completed!",
        description: task?.priority === 'high' 
          ? "Great job tackling a high-priority task!" 
          : "Task completed successfully",
      });
      onOpenChange(false);
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to complete task",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    completeTaskMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md mx-auto">
        <DialogHeader>
          <DialogTitle>Complete Task</DialogTitle>
          <DialogDescription>
            {task?.title}
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Completion Date & Time */}
          <div className="space-y-2">
            <Label htmlFor="completedAt">Completion Date & Time</Label>
            <Input
              id="completedAt"
              type="datetime-local"
              value={completedAt}
              onChange={(e) => setCompletedAt(e.target.value)}
              required
              data-testid="input-completion-datetime"
            />
            <p className="text-xs text-gray-500">Defaults to now</p>
          </div>

          {/* Time Spent */}
          <div className="space-y-2">
            <Label>Time Spent (Optional)</Label>
            <div className="flex gap-2">
              <div className="flex-1">
                <Input
                  type="number"
                  min="0"
                  placeholder="Hours"
                  value={hoursSpent}
                  onChange={(e) => setHoursSpent(e.target.value)}
                  data-testid="input-hours-spent"
                />
              </div>
              <div className="flex-1">
                <Input
                  type="number"
                  min="0"
                  max="59"
                  placeholder="Minutes"
                  value={minutesSpent}
                  onChange={(e) => setMinutesSpent(e.target.value)}
                  data-testid="input-minutes-spent"
                />
              </div>
            </div>
          </div>

          {/* Total Cost */}
          <div className="space-y-2">
            <Label htmlFor="totalCost">Total Cost (Optional)</Label>
            <Input
              id="totalCost"
              type="text"
              placeholder="$0.00"
              value={totalCost}
              onChange={(e) => setTotalCost(e.target.value)}
              data-testid="input-total-cost"
            />
          </div>

          {/* Completed By Type */}
          <div className="space-y-2">
            <Label htmlFor="completedByType">Completed By</Label>
            <Select
              value={completedByType}
              onValueChange={(value: "diy" | "contractor") => setCompletedByType(value)}
            >
              <SelectTrigger id="completedByType" data-testid="select-completed-by-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="diy">DIY</SelectItem>
                <SelectItem value="contractor">Contractor</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="Add any notes about the completion..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              data-testid="input-notes"
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => onOpenChange(false)}
              data-testid="button-cancel"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-primary hover:bg-primary/90"
              disabled={completeTaskMutation.isPending}
              data-testid="button-submit-complete"
            >
              {completeTaskMutation.isPending ? "Completing..." : "Complete Task"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
