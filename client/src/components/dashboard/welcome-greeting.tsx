import { useAuth } from "@/hooks/useAuth";
import { Sun, Sunrise, Moon, CloudSun } from "lucide-react";

export default function WelcomeGreeting() {
  const { user } = useAuth();
  
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) {
      return { text: "Good morning", icon: Sunrise, color: "text-amber-500" };
    } else if (hour >= 12 && hour < 17) {
      return { text: "Good afternoon", icon: Sun, color: "text-yellow-500" };
    } else if (hour >= 17 && hour < 21) {
      return { text: "Good evening", icon: CloudSun, color: "text-orange-500" };
    } else {
      return { text: "Good night", icon: Moon, color: "text-indigo-500" };
    }
  };

  const greeting = getGreeting();
  const Icon = greeting.icon;
  const firstName = user?.firstName || user?.email?.split('@')[0] || 'there';

  return (
    <div className="px-4 pt-3 pb-1">
      <div className="flex items-center gap-2">
        <Icon className={`w-5 h-5 ${greeting.color} animate-pulse`} />
        <div>
          <h1 className="text-lg font-semibold text-gray-900">
            {greeting.text}, {firstName}!
          </h1>
          <p className="text-sm text-gray-500">Here's your home maintenance overview</p>
        </div>
      </div>
    </div>
  );
}
