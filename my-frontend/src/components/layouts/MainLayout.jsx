import { useState } from "react";
import { Sidebar } from "./Sidebar";
import { cn } from "../../lib/utils";
import { Menu } from "lucide-react";
import { Button } from "../ui/button";

export function MainLayout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50/90 via-slate-100 to-blue-50/80">
      <div className="sticky top-0 z-30 flex items-center p-4 border-b lg:hidden bg-background">
        <Button variant="ghost" size="icon" onClick={() => setMobileOpen(!mobileOpen)} className="mr-2">
          <Menu className="w-6 h-6" />
        </Button>
        <span className="text-lg font-semibold">CYMS</span>
      </div>

      <Sidebar 
        collapsed={collapsed} 
        onToggle={() => setCollapsed(!collapsed)} 
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />
      {mobileOpen && (
        <div 
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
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
