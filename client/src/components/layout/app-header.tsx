import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { EllipsisVertical, User, Sparkles } from "lucide-react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Property } from "@shared/schema";
import logoImg from "@assets/Logo copy_1763696354236.jpeg";
import AiAgentDrawer from "@/components/ai-agent/ai-agent-drawer";

export default function AppHeader() {
  const [location, setLocation] = useLocation();
  const [isAiOpen, setIsAiOpen] = useState(false);

  const { data: properties } = useQuery<Property[]>({
    queryKey: ["/api/properties"],
    retry: false,
  });

  const activeProperty = properties?.find(p => p.isActive);

  return (
    <>
      <header className="bg-background border-b border-border px-4 py-3 shadow-sm relative z-10 pt-[0px] pb-[0px]">
        <div className="flex items-center justify-between mt-[6px] mb-[6px]">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center overflow-hidden">
              <img src={logoImg} alt="HomeKeeper Logo" className="w-full h-full object-contain" />
            </div>
            <div>
              <h1 className="text-base font-semibold text-foreground">HomeKeeper</h1>
              <p className="text-xs text-muted-foreground">
                {activeProperty?.name || "No Active Property"}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-1">
            <button
              onClick={() => setIsAiOpen(true)}
              title="AI Assistant"
              data-testid="button-ai-agent"
              className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white shadow-sm hover:shadow-md transition-all duration-200"
            >
              <Sparkles className="w-3.5 h-3.5" />
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="ghost" className="text-muted-foreground hover:text-foreground p-1.5" data-testid="button-header-menu">
                  <EllipsisVertical className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={() => setLocation("/profile")} data-testid="menu-profile">
                  <User className="w-4 h-4 mr-2" />
                  Profile
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <AiAgentDrawer
        open={isAiOpen}
        onClose={() => setIsAiOpen(false)}
        pageContext={location}
      />
    </>
  );
}
