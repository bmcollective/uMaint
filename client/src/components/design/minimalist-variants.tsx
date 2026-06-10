import { Card, CardContent } from "@/components/ui/card";
import { ChevronLeft, ChevronRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export const minimalistDesigns = {
  "elegant-monochrome": {
    name: "Elegant Monochrome",
    description: "Pure black & white with subtle grays",
    css: {
      "--bg-primary": "0 0% 100%",
      "--bg-secondary": "0 0% 98%",
      "--bg-tertiary": "0 0% 95%",
      "--text-primary": "0 0% 10%",
      "--text-secondary": "0 0% 40%",
      "--text-muted": "0 0% 60%",
      "--accent": "0 0% 20%",
      "--border": "0 0% 90%",
      "--card-shadow": "0 0% 0% / 0.04",
      "--status-overdue": "0 0% 30%",
      "--status-overdue-bg": "0 0% 96%",
      "--status-due": "0 0% 35%",
      "--status-due-bg": "0 0% 96%",
      "--status-complete": "0 0% 25%",
      "--status-complete-bg": "0 0% 96%",
    }
  },
  "nordic-minimal": {
    name: "Nordic Minimal",
    description: "Soft whites with cool blue undertones",
    css: {
      "--bg-primary": "210 30% 98%",
      "--bg-secondary": "210 25% 96%",
      "--bg-tertiary": "210 20% 94%",
      "--text-primary": "215 25% 20%",
      "--text-secondary": "215 15% 45%",
      "--text-muted": "215 10% 65%",
      "--accent": "210 60% 55%",
      "--border": "210 20% 88%",
      "--card-shadow": "215 30% 15% / 0.05",
      "--status-overdue": "215 25% 35%",
      "--status-overdue-bg": "210 25% 95%",
      "--status-due": "210 50% 50%",
      "--status-due-bg": "210 30% 96%",
      "--status-complete": "210 40% 45%",
      "--status-complete-bg": "210 25% 96%",
    }
  },
  "japanese-zen": {
    name: "Japanese Zen",
    description: "Calm neutrals with warm earth tones",
    css: {
      "--bg-primary": "30 20% 98%",
      "--bg-secondary": "30 15% 96%",
      "--bg-tertiary": "30 12% 94%",
      "--text-primary": "25 15% 25%",
      "--text-secondary": "25 10% 50%",
      "--text-muted": "25 8% 70%",
      "--accent": "25 45% 50%",
      "--border": "30 15% 90%",
      "--card-shadow": "25 20% 20% / 0.04",
      "--status-overdue": "20 30% 40%",
      "--status-overdue-bg": "20 25% 96%",
      "--status-due": "35 40% 50%",
      "--status-due-bg": "35 30% 96%",
      "--status-complete": "25 35% 45%",
      "--status-complete-bg": "25 25% 96%",
    }
  },
  "swiss-modern": {
    name: "Swiss Modern",
    description: "Clean typography with bold red accent",
    css: {
      "--bg-primary": "0 0% 100%",
      "--bg-secondary": "0 0% 99%",
      "--bg-tertiary": "0 0% 97%",
      "--text-primary": "0 0% 15%",
      "--text-secondary": "0 0% 45%",
      "--text-muted": "0 0% 65%",
      "--accent": "0 75% 50%",
      "--border": "0 0% 92%",
      "--card-shadow": "0 0% 0% / 0.03",
      "--status-overdue": "0 70% 50%",
      "--status-overdue-bg": "0 60% 97%",
      "--status-due": "0 0% 40%",
      "--status-due-bg": "0 0% 96%",
      "--status-complete": "0 0% 30%",
      "--status-complete-bg": "0 0% 96%",
    }
  },
  "scandinavian-light": {
    name: "Scandinavian Light",
    description: "Bright whites with gentle pastels",
    css: {
      "--bg-primary": "0 0% 100%",
      "--bg-secondary": "200 30% 98%",
      "--bg-tertiary": "200 25% 96%",
      "--text-primary": "200 20% 20%",
      "--text-secondary": "200 15% 50%",
      "--text-muted": "200 10% 70%",
      "--accent": "180 40% 60%",
      "--border": "200 15% 92%",
      "--card-shadow": "200 20% 30% / 0.04",
      "--status-overdue": "200 25% 40%",
      "--status-overdue-bg": "200 30% 97%",
      "--status-due": "180 35% 55%",
      "--status-due-bg": "180 30% 97%",
      "--status-complete": "160 30% 50%",
      "--status-complete-bg": "160 25% 97%",
    }
  },
};

export type MinimalistDesignKey = keyof typeof minimalistDesigns;

interface MinimalistStatusCardsProps {
  overdue: number;
  dueSoon: number;
  completed: number;
}

export function MinimalistStatusCards({ overdue, dueSoon, completed }: MinimalistStatusCardsProps) {
  return (
    <div className="grid grid-cols-3 gap-3">
      <Card 
        className="border transition-all hover:shadow-md"
        style={{
          borderColor: `hsl(var(--border))`,
          backgroundColor: `hsl(var(--status-overdue-bg))`,
          boxShadow: `0 1px 3px hsl(var(--card-shadow))`,
        }}
      >
        <CardContent className="p-4 text-center">
          <div 
            className="text-2xl font-semibold mb-1"
            style={{ color: `hsl(var(--status-overdue))` }}
          >
            {overdue}
          </div>
          <div 
            className="text-xs font-medium tracking-wide uppercase"
            style={{ color: `hsl(var(--text-muted))` }}
          >
            Overdue
          </div>
        </CardContent>
      </Card>

      <Card 
        className="border transition-all hover:shadow-md"
        style={{
          borderColor: `hsl(var(--border))`,
          backgroundColor: `hsl(var(--status-due-bg))`,
          boxShadow: `0 1px 3px hsl(var(--card-shadow))`,
        }}
      >
        <CardContent className="p-4 text-center">
          <div 
            className="text-2xl font-semibold mb-1"
            style={{ color: `hsl(var(--status-due))` }}
          >
            {dueSoon}
          </div>
          <div 
            className="text-xs font-medium tracking-wide uppercase"
            style={{ color: `hsl(var(--text-muted))` }}
          >
            Due Soon
          </div>
        </CardContent>
      </Card>

      <Card 
        className="border transition-all hover:shadow-md"
        style={{
          borderColor: `hsl(var(--border))`,
          backgroundColor: `hsl(var(--status-complete-bg))`,
          boxShadow: `0 1px 3px hsl(var(--card-shadow))`,
        }}
      >
        <CardContent className="p-4 text-center">
          <div 
            className="text-2xl font-semibold mb-1"
            style={{ color: `hsl(var(--status-complete))` }}
          >
            {completed}
          </div>
          <div 
            className="text-xs font-medium tracking-wide uppercase"
            style={{ color: `hsl(var(--text-muted))` }}
          >
            Completed
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

interface DesignNavigationProps {
  currentDesign: MinimalistDesignKey;
  onPrevious: () => void;
  onNext: () => void;
  onSelect: () => void;
  totalDesigns: number;
  currentIndex: number;
}

export function DesignNavigation({
  currentDesign,
  onPrevious,
  onNext,
  onSelect,
  totalDesigns,
  currentIndex,
}: DesignNavigationProps) {
  const design = minimalistDesigns[currentDesign];

  return (
    <div 
      className="fixed bottom-0 left-0 right-0 border-t p-4"
      style={{
        backgroundColor: `hsl(var(--bg-primary))`,
        borderColor: `hsl(var(--border))`,
      }}
    >
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 
              className="font-semibold text-lg"
              style={{ color: `hsl(var(--text-primary))` }}
            >
              {design.name}
            </h3>
            <p 
              className="text-sm"
              style={{ color: `hsl(var(--text-muted))` }}
            >
              {design.description}
            </p>
          </div>
          <div 
            className="text-sm font-medium"
            style={{ color: `hsl(var(--text-secondary))` }}
          >
            {currentIndex + 1} / {totalDesigns}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            onClick={onPrevious}
            disabled={currentIndex === 0}
            variant="outline"
            size="sm"
            className="flex-1"
            data-testid="button-previous-design"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Previous
          </Button>

          <Button
            onClick={onSelect}
            variant="default"
            size="sm"
            className="flex-1"
            data-testid="button-select-design"
            style={{
              backgroundColor: `hsl(var(--accent))`,
              color: "white",
            }}
          >
            <Check className="w-4 h-4 mr-1" />
            Select This Design
          </Button>

          <Button
            onClick={onNext}
            disabled={currentIndex === totalDesigns - 1}
            variant="outline"
            size="sm"
            className="flex-1"
            data-testid="button-next-design"
          >
            Next
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  );
}
