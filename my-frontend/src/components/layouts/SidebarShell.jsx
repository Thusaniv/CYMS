import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeftRight, ChevronLeft, LayoutGrid, LogOut, Search } from "lucide-react";
import { NavLink } from "../NavLink";
import { cn } from "../../lib/utils";
import { useAuth, getAvailableSystems } from "../../hooks/useAuth";
import { hasPermission } from "../../lib/permissions";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";

export function SidebarShell({ collapsed, onToggle, mobileOpen, setMobileOpen, navItems, title, subtitle, icon: Icon, theme }) {
  const [search, setSearch] = useState("");
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const available = getAvailableSystems(user);
  const expanded = !collapsed || mobileOpen;
  const name = user?.fullName || user?.full_name || user?.username || "Account";
  const items = navItems.filter((item) => hasPermission(user, item.permission) && item.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <aside className={cn("fixed inset-y-0 left-0 z-40 flex h-screen w-64 flex-col border-r border-sidebar-border bg-sidebar transition-all duration-300 lg:translate-x-0 [--sidebar-background:225_38%_7%] [--sidebar-foreground:230_25%_88%] [--sidebar-primary-foreground:0_0%_100%] [--sidebar-accent:230_24%_15%] [--sidebar-border:225_18%_19%]", theme === "cyms" ? "[--sidebar-primary:195_91%_52%] [--sidebar-ring:195_91%_52%]" : "[--sidebar-primary:259_80%_66%] [--sidebar-ring:259_80%_66%]", mobileOpen ? "translate-x-0" : "-translate-x-full", collapsed ? "lg:w-16" : "lg:w-64")}>
      <div className={cn("flex h-[72px] shrink-0 items-center gap-3 px-5", !expanded && "justify-center px-0")}>
        <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sidebar-primary text-white", theme === "cyms" && "bg-[linear-gradient(135deg,#318cf1,#19c8dc)]")}><Icon size={20} /></div>
        {expanded && <div className="min-w-0"><h1 className="truncate text-sm font-semibold text-white">{title}</h1><p className="truncate text-xs text-sidebar-foreground/50">{subtitle}</p></div>}
      </div>

      {expanded && <div className="px-4 pb-2"><label className="flex h-10 items-center gap-2 rounded-lg bg-sidebar-accent px-3 text-sidebar-foreground/50"><Search size={16} /><input aria-label="Search navigation" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search" className="w-full min-w-0 bg-transparent text-sm text-sidebar-foreground outline-none placeholder:text-sidebar-foreground/40" /></label></div>}

      <nav aria-label="Main navigation" className="sidebar-nav min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        {expanded && <p className="px-3 pb-2 pt-3 text-[11px] font-bold tracking-[0.04em] text-[#646878]">GENERAL</p>}
        <div className="flex flex-col gap-1">
          {items.map((item) => <NavLink key={item.url} to={item.url} onClick={() => setMobileOpen?.(false)} className={cn("flex min-h-10 items-center gap-3 rounded-lg px-3 text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-white", !expanded && "justify-center px-0")} activeClassName="bg-sidebar-accent text-white font-medium"><item.icon className="h-[18px] w-[18px] shrink-0" />{expanded && <span className="truncate text-[13px]">{item.title}</span>}</NavLink>)}
          {expanded && items.length === 0 && <p className="px-3 py-3 text-sm text-sidebar-foreground/50">No matching pages</p>}
        </div>
      </nav>

      <div className={cn("flex min-h-[76px] shrink-0 items-center gap-3 border-t border-sidebar-border px-4", !expanded && "flex-col justify-center gap-2 px-0 py-3")}>
        <Popover>
          <PopoverTrigger asChild>
            <button type="button" aria-label="Account options" className={cn("flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-sidebar-primary", !expanded && "flex-none")}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sidebar-primary/25 text-sm font-semibold text-sidebar-primary">{name.charAt(0).toUpperCase()}</span>
              {expanded && <span className="min-w-0"><span className="block truncate text-sm text-sidebar-foreground">{name}</span><span className="block truncate text-xs capitalize text-sidebar-foreground/50">{user?.role || "User"}</span></span>}
            </button>
          </PopoverTrigger>
          <PopoverContent side={expanded ? "top" : "right"} align="start" sideOffset={10} className="w-52 rounded-xl border-[#303446] bg-[#0b1020] p-2 text-[#d9dbea] shadow-xl">
            {(available.cyms && available.warehouse || user?.role === "superadmin") && <button type="button" onClick={() => { setMobileOpen?.(false); navigate("/launcher"); }} className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-[13px] hover:bg-[#24283b] hover:text-white"><LayoutGrid size={18} />Switch System</button>}
            <button type="button" onClick={signOut} className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-[13px] hover:bg-[#24283b] hover:text-white"><LogOut size={18} />Logout</button>
          </PopoverContent>
        </Popover>
        {(available.cyms && available.warehouse || user?.role === "superadmin") && (
          <button
            type="button"
            onClick={() => { setMobileOpen?.(false); navigate("/launcher"); }}
            aria-label="Switch system"
            title="Switch system"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-sidebar-primary/60 text-sidebar-primary transition-colors hover:bg-sidebar-primary hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-primary"
          >
            <ArrowLeftRight size={15} />
          </button>
        )}
        <button type="button" onClick={onToggle} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-full border border-sidebar-primary text-sidebar-primary hover:bg-sidebar-primary hover:text-white lg:flex"><ChevronLeft size={16} className={cn("transition-transform", collapsed && "rotate-180")} /></button>
      </div>
    </aside>
  );
}
