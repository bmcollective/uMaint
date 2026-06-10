import { cn } from "@/lib/utils";
import { Home, Building2, CheckSquare, Calendar, User, Wrench, BarChart3 } from "lucide-react";

interface BottomNavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export default function BottomNavigation({ activeTab, onTabChange }: BottomNavigationProps) {
  const tabs = [
    { id: "dashboard", label: "Dashboard", icon: Home },
    { id: "tasks", label: "Tasks", icon: CheckSquare },
    { id: "equipment", label: "Equipment", icon: Wrench },
    { id: "properties", label: "Properties", icon: Building2 },
    { id: "insights", label: "Insights", icon: BarChart3 },
    { id: "schedule", label: "Schedule", icon: Calendar },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-background/95 backdrop-blur-md border-t border-border shadow-lg">
      <div className="flex items-center justify-around py-1.5 relative">
        {/* Tab Indicator */}
        <div 
          className="absolute bottom-0 left-0 h-0.5 bg-primary transition-transform duration-300 ease-in-out rounded-full"
          style={{
            width: `${100 / tabs.length}%`,
            transform: `translateX(${tabs.findIndex(tab => tab.id === activeTab) * 100}%)`,
          }}
        />
        
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "flex-1 flex flex-col items-center py-1.5 px-1 transition-all duration-200",
                isActive 
                  ? "text-primary" 
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className={cn(
                "transition-transform duration-200",
                isActive ? "w-5 h-5 scale-110" : "w-4.5 h-4.5"
              )} />
              <span className={cn(
                "text-xs mt-0.5 transition-all duration-200",
                isActive ? "font-semibold opacity-100" : "font-normal opacity-75"
              )}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
