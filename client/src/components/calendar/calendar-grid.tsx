import { cn } from "@/lib/utils";
import type { MaintenanceTask } from "@shared/schema";

interface CalendarGridProps {
  currentDate: Date;
  tasks: MaintenanceTask[];
}

export default function CalendarGrid({ currentDate, tasks }: CalendarGridProps) {
  const today = new Date();
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  
  // Get first day of the month and how many days in the month
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();
  const startingDayOfWeek = firstDay.getDay();
  
  // Get days from previous month to show
  const daysFromPrevMonth = [];
  const prevMonth = new Date(year, month, 0);
  for (let i = startingDayOfWeek - 1; i >= 0; i--) {
    daysFromPrevMonth.push(prevMonth.getDate() - i);
  }
  
  // Get days for current month
  const daysInCurrentMonth = [];
  for (let day = 1; day <= daysInMonth; day++) {
    daysInCurrentMonth.push(day);
  }
  
  // Get days from next month to fill the grid
  const totalCells = 42; // 6 rows × 7 days
  const cellsUsed = daysFromPrevMonth.length + daysInCurrentMonth.length;
  const daysFromNextMonth = [];
  for (let day = 1; day <= totalCells - cellsUsed; day++) {
    daysFromNextMonth.push(day);
  }

  const getTasksForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return tasks.filter(task => task.dueDate === dateStr);
  };

  const getTaskIndicator = (tasksForDate: MaintenanceTask[]) => {
    if (tasksForDate.length === 0) return null;
    
    const hasOverdue = tasksForDate.some(task => {
      const today = new Date().toISOString().split('T')[0];
      return task.dueDate < today && !task.completedAt;
    });
    
    const hasCompleted = tasksForDate.some(task => task.completedAt);
    const hasPending = tasksForDate.some(task => !task.completedAt);
    
    if (hasOverdue) return "bg-red-500";
    if (hasCompleted && !hasPending) return "bg-green-500";
    if (hasPending) return "bg-orange-500";
    return "bg-blue-500";
  };

  const isToday = (date: Date) => {
    return date.toDateString() === today.toDateString();
  };

  const renderDay = (day: number, isCurrentMonth: boolean, isPrevMonth?: boolean, isNextMonth?: boolean) => {
    let date: Date;
    if (isPrevMonth) {
      date = new Date(year, month - 1, day);
    } else if (isNextMonth) {
      date = new Date(year, month + 1, day);
    } else {
      date = new Date(year, month, day);
    }
    
    const tasksForDate = getTasksForDate(date);
    const taskIndicatorColor = getTaskIndicator(tasksForDate);
    const todayCheck = isToday(date);

    return (
      <div
        key={`${isPrevMonth ? 'prev' : isNextMonth ? 'next' : 'current'}-${day}`}
        className="aspect-square p-1"
      >
        <div className={cn(
          "w-full h-full flex flex-col items-center justify-start pt-1 relative",
          todayCheck && isCurrentMonth && "bg-primary bg-opacity-10 rounded"
        )}>
          <span className={cn(
            "text-sm",
            isCurrentMonth 
              ? todayCheck 
                ? "text-primary font-medium" 
                : "text-gray-900"
              : "text-gray-400"
          )}>
            {day}
          </span>
          {taskIndicatorColor && (
            <div className={cn("w-1 h-1 rounded-full mt-1", taskIndicatorColor)} />
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="p-4">
      {/* Day Headers */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="text-xs text-gray-500 text-center py-2 font-medium">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Days */}
      <div className="grid grid-cols-7 gap-1">
        {/* Previous month days */}
        {daysFromPrevMonth.map(day => renderDay(day, false, true, false))}
        
        {/* Current month days */}
        {daysInCurrentMonth.map(day => renderDay(day, true, false, false))}
        
        {/* Next month days */}
        {daysFromNextMonth.map(day => renderDay(day, false, false, true))}
      </div>
    </div>
  );
}
