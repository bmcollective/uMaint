import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle, Wrench } from "lucide-react";
import type { Property, MaintenanceTask } from "@shared/schema";

export default function RecentActivity() {
  const { data: properties } = useQuery<Property[]>({
    queryKey: ["/api/properties"],
    retry: false,
  });

  const activeProperty = properties?.find(p => p.isActive);

  const { data: completedTasks } = useQuery<MaintenanceTask[]>({
    queryKey: ["/api/properties", activeProperty?.id, "tasks", "completed"],
    retry: false,
    enabled: !!activeProperty,
  });

  const recentActivities = completedTasks?.slice(0, 3) || [];

  if (!activeProperty) {
    return null;
  }

  const formatTimeAgo = (date: string | Date) => {
    const now = new Date();
    const then = new Date(date);
    const diffInHours = Math.floor((now.getTime() - then.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return "Just now";
    if (diffInHours < 24) return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays === 1) return "Yesterday";
    if (diffInDays < 7) return `${diffInDays} days ago`;
    
    return then.toLocaleDateString();
  };

  return (
    <section className="px-4 pt-[1px] pb-[1px]">
      <Card className="card-shadow-md overflow-hidden">
        <CardContent className="p-0">
          <div className="px-3 py-2.5 border-b border-gray-100">
            <h2 className="text-base font-semibold text-gray-900">Recent Activity</h2>
          </div>
          
          {recentActivities.length === 0 ? (
            <div className="px-3 py-4 text-center text-gray-500">
              <p className="text-sm">No recent activity</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {recentActivities.map((task) => (
                <div key={task.id} className="px-3 py-2.5">
                  <div className="flex items-center space-x-2.5">
                    <div className="flex-shrink-0">
                      <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                        <CheckCircle className="w-3.5 h-3.5 text-green-600" />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-900">
                        Completed <span className="font-semibold">{task.title}</span>
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {task.completedAt && formatTimeAgo(task.completedAt)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
