import { Card, CardContent } from "@/components/ui/card";
import { useDesignTokens } from "@/components/design/variant-provider";
import { cn } from "@/lib/utils";

interface StatusCardProps {
  title: string;
  value: number;
  total?: number;
  color: "red" | "orange" | "green" | "blue" | "purple";
  variant?: "default" | "radial" | "minimal" | "data-tile";
}

interface RadialProgressProps {
  value: number;
  total: number;
  size?: number;
  strokeWidth?: number;
  color: string;
}

function RadialProgress({ value, total, size = 60, strokeWidth = 6, color }: RadialProgressProps) {
  const percentage = Math.min((value / total) * 100, 100);
  const circumference = 2 * Math.PI * (size / 2 - strokeWidth);
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="transform -rotate-90">
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={size / 2 - strokeWidth}
          fill="transparent"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-gray-200"
        />
        {/* Progress circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={size / 2 - strokeWidth}
          fill="transparent"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="transition-all duration-300 ease-out"
        />
      </svg>
      <div className="absolute text-sm font-semibold text-gray-900">
        {value}
      </div>
    </div>
  );
}

export default function EnhancedStatusCards({ 
  title, 
  value, 
  total = 10, 
  color, 
  variant = "default" 
}: StatusCardProps) {
  const { variant: designVariant, classes } = useDesignTokens();

  const colorClasses = {
    red: {
      bg: "bg-red-50/30 border-red-100",
      text: "text-red-600",
      glow: "shadow-red-500/20",
      progress: "#ef4444"
    },
    orange: {
      bg: "bg-orange-50/30 border-orange-100", 
      text: "text-orange-600",
      glow: "shadow-orange-500/20",
      progress: "#f97316"
    },
    green: {
      bg: "bg-green-50/30 border-green-100",
      text: "text-green-600", 
      glow: "shadow-green-500/20",
      progress: "#10b981"
    },
    blue: {
      bg: "bg-blue-50/30 border-blue-100",
      text: "text-blue-600",
      glow: "shadow-blue-500/20", 
      progress: "#3b82f6"
    },
    purple: {
      bg: "bg-purple-50/30 border-purple-100",
      text: "text-purple-600",
      glow: "shadow-purple-500/20",
      progress: "#8b5cf6"
    }
  };

  const colors = colorClasses[color];

  // Determine the variant to use based on design theme
  const effectiveVariant = 
    designVariant === "data" ? "data-tile" :
    designVariant === "minimal" ? "minimal" :
    ["glassmorphism", "neumorphism", "material"].includes(designVariant) ? "radial" :
    variant;

  if (effectiveVariant === "data-tile") {
    return (
      <Card className={cn(
        "shadow-sm transition-all duration-200 hover:shadow-md",
        colors.bg,
        classes.surface,
        classes.glowing && `shadow-lg ${colors.glow}`,
        classes.elevated && "hover:scale-105"
      )}>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-3">
                <RadialProgress 
                  value={value}
                  total={total}
                  size={48}
                  strokeWidth={4}
                  color={colors.progress}
                />
                <div>
                  <div className={cn("text-2xl font-bold", colors.text)}>
                    {value}
                  </div>
                  <div className="text-xs text-gray-500 font-medium uppercase tracking-wide">
                    {title}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (effectiveVariant === "minimal") {
    return (
      <Card className={cn(
        "transition-all duration-200",
        designVariant === "minimal" ? "border border-gray-300 shadow-none rounded-none" : colors.bg,
        classes.surface
      )}>
        <CardContent className="p-4">
          <div className="text-center">
            <div className={cn(
              "text-2xl font-light",
              designVariant === "minimal" ? "text-black" : colors.text
            )}>
              {value}
            </div>
            <div className="text-xs text-gray-400 mt-1 font-normal uppercase tracking-wider">
              {title}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (effectiveVariant === "radial") {
    return (
      <Card className={cn(
        "shadow-sm transition-all duration-200",
        colors.bg,
        classes.surface,
        classes.glowing && `shadow-lg ${colors.glow}`,
        designVariant === "neumorphism" && "shadow-inner"
      )}>
        <CardContent className="p-3">
          <div className="flex flex-col items-center space-y-2">
            <RadialProgress
              value={value}
              total={total}
              size={50}
              strokeWidth={5}
              color={colors.progress}
            />
            <div className="text-xs text-gray-500 font-medium text-center">
              {title}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Default variant
  return (
    <Card className={cn(
      "shadow-sm transition-all duration-200",
      colors.bg,
      classes.surface,
      classes.glowing && `shadow-lg ${colors.glow}`
    )}>
      <CardContent className="p-3 text-center">
        <div className={cn("text-xl font-bold", colors.text)}>
          {value}
        </div>
        <div className={cn("text-xs mt-0.5 font-medium", colors.text.replace('600', '500'))}>
          {title}
        </div>
      </CardContent>
    </Card>
  );
}