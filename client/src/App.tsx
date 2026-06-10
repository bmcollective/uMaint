import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { useAuth } from "@/hooks/useAuth";
import Home from "@/pages/home";
import Properties from "@/pages/properties";
import Tasks from "@/pages/tasks";
import Calendar from "@/pages/calendar";
import Profile from "@/pages/profile";
import Equipment from "@/pages/equipment";
import EquipmentDetails from "@/pages/equipment-details";
import Schedule from "@/pages/schedule";
import Insights from "@/pages/insights";
import DesignPreview from "@/pages/design-preview";
import DesignSamples from "@/pages/design-samples";
import NotFound from "@/pages/not-found";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  // Show loading state only while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // If not authenticated, redirect immediately to login
  if (!isAuthenticated) {
    window.location.href = "/api/login";
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-muted-foreground">Signing in...</p>
        </div>
      </div>
    );
  }

  return (
    <Switch>
      {/* Public routes - accessible without authentication */}
      <Route path="/design-samples" component={DesignSamples} />

      <Route path="/" component={Home} />
      <Route path="/properties" component={Properties} />
      <Route path="/tasks" component={Tasks} />
      <Route path="/equipment" component={Equipment} />
      <Route path="/equipment/:equipmentId" component={EquipmentDetails} />
      <Route path="/schedule" component={Schedule} />
      <Route path="/calendar" component={Calendar} />
      <Route path="/insights" component={Insights} />
      <Route path="/profile" component={Profile} />
      <Route path="/design-preview" component={DesignPreview} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
