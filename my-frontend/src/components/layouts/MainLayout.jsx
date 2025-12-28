import { useState } from "react";
import { Sidebar } from "./Sidebar";
import { cn } from "../../lib/utils";
import { Menu } from "lucide-react";
import { Button } from "../ui/button";

export function MainLayout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile Header */}
      <div className="lg:hidden flex items-center p-4 border-b bg-background sticky top-0 z-30">
        <Button variant="ghost" size="icon" onClick={() => setMobileOpen(!mobileOpen)} className="mr-2">
          <Menu className="h-6 w-6" />
        </Button>
        <span className="font-semibold text-lg">CYMS</span>
      </div>

      <Sidebar 
        collapsed={collapsed} 
        onToggle={() => setCollapsed(!collapsed)} 
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />
      
      {/* Overlay */}
      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <main
        className={cn(
          "min-h-screen transition-all duration-300 ease-in-out",
          collapsed ? "lg:ml-16" : "lg:ml-64"
        )}
      >
        <div className="p-4 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
