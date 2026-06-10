import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useDesignTokens } from "@/components/design/variant-provider";
import EnhancedStatusCards from "@/components/design/enhanced-status-cards";
import { useAnimatedCounter } from "@/hooks/useAnimatedCounter";
import { ChevronRight } from "lucide-react";
import type { Property } from "@shared/schema";

function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  const animatedValue = useAnimatedCounter(value, 800);
  return <span className={className}>{animatedValue}</span>;
}

function NavChip({
  onClick,
  colorClass,
  textColor,
  subTextColor,
  borderColor,
  hoverClass,
  children,
}: {
  onClick: () => void;
  colorClass: string;
  textColor: string;
  subTextColor: string;
  borderColor: string;
  hoverClass: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`group flex items-center gap-1.5 pl-2.5 pr-1.5 py-1.5 ${colorClass} border ${borderColor} rounded-full ${hoverClass} transition-all cursor-pointer`}
    >
      {children}
      <ChevronRight className={`w-3 h-3 ${subTextColor} opacity-50 group-hover:opacity-100 transition-opacity`} />
    </button>
  );
}

export default function StatusOverview() {
  const [, setLocation] = useLocation();
  
  let variant = "default";
  try {
    const { variant: currentVariant } = useDesignTokens();
    variant = currentVariant;
  } catch (error) {
    variant = "default";
  }
  const { data: properties } = useQuery<Property[]>({
    queryKey: ["/api/properties"],
    retry: false,
  });

  const activeProperty = properties?.find(p => p.isActive);

  const { data: stats } = useQuery<{
    overdueTasks: number;
    dueSoonTasks: number;
    completedThisMonth: number;
  }>({
    queryKey: ["/api/properties", activeProperty?.id, "dashboard"],
    retry: false,
    enabled: !!activeProperty,
  });

  if (!activeProperty) {
    return (
      <section className="px-4 pt-2 pb-3">
        <div className="text-center py-6">
          <p className="text-gray-500 text-sm">No active property selected</p>
        </div>
      </section>
    );
  }

  if (variant !== "default") {
    return (
      <section className="px-4 pt-2 pb-3">
        <div className="grid grid-cols-3 gap-2.5">
          <EnhancedStatusCards
            title="Overdue"
            value={stats?.overdueTasks || 0}
            total={10}
            color="red"
          />
          <EnhancedStatusCards
            title="Due Soon"
            value={stats?.dueSoonTasks || 0}
            total={10}
            color="orange"
          />
          <EnhancedStatusCards
            title="Completed"
            value={stats?.completedThisMonth || 0}
            total={10}
            color="green"
          />
        </div>
      </section>
    );
  }

  return (
    <section className="px-4 py-1">
      <div className="flex gap-2">
        <NavChip
          onClick={() => setLocation("/tasks?filter=overdue")}
          colorClass="bg-red-50"
          borderColor="border-red-200"
          hoverClass="hover:bg-red-100 hover:border-red-300"
          textColor="text-red-600"
          subTextColor="text-red-500"
        >
          <span className="text-sm font-bold text-red-600">
            <AnimatedNumber value={stats?.overdueTasks || 0} />
          </span>
          <span className="text-[10px] text-red-500 font-medium">Overdue</span>
        </NavChip>

        <NavChip
          onClick={() => setLocation("/tasks?filter=due-soon")}
          colorClass="bg-orange-50"
          borderColor="border-orange-200"
          hoverClass="hover:bg-orange-100 hover:border-orange-300"
          textColor="text-orange-600"
          subTextColor="text-orange-500"
        >
          <span className="text-sm font-bold text-orange-600">
            <AnimatedNumber value={stats?.dueSoonTasks || 0} />
          </span>
          <span className="text-[10px] text-orange-500 font-medium">Due Soon</span>
        </NavChip>

        <NavChip
          onClick={() => setLocation("/tasks?filter=completed")}
          colorClass="bg-blue-50"
          borderColor="border-blue-200"
          hoverClass="hover:bg-blue-100 hover:border-blue-300"
          textColor="text-blue-600"
          subTextColor="text-blue-500"
        >
          <span className="text-sm font-bold text-blue-600">
            <AnimatedNumber value={stats?.completedThisMonth || 0} />
          </span>
          <span className="text-[10px] text-blue-500 font-medium">Done</span>
        </NavChip>
      </div>
    </section>
  );
}
