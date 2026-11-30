import React from "react";
import { 
  LayoutDashboard, 
  Map, 
  ClipboardList, 
  Users, 
  FolderLock, 
  Settings, 
  LogOut, 
  ShieldCheck, 
  Bell, 
  Key, 
  UserCircle2,
  Lock,
  Compass
} from "lucide-react";
import { User } from "../types.js";

interface SidebarProps {
  user: User;
  currentTab: string;
  onTabChange: (tab: string) => void;
  onLogout: () => void;
  unreadCount: number;
}

export default function Sidebar({ user, currentTab, onTabChange, onLogout, unreadCount }: SidebarProps) {
  
  const getNavItems = () => {
    const role = user.role;
    
    if (role === "SUPER_ADMIN" || role === "SCHOOL_ADMIN") {
      return [
        { id: "dashboard", label: "Executive Dashboard", icon: LayoutDashboard },
        { id: "map", label: "Geofence Map Tracker", icon: Map },
        { id: "logs", label: "Attendance Logs", icon: ClipboardList },
        { id: "staff", label: "Staff Directory", icon: Users },
        { id: "audit", label: "Security Audit Logs", icon: FolderLock },
        { id: "settings", label: "System Settings", icon: Settings },
      ];
    }
    
    if (role === "HR_OFFICER") {
      return [
        { id: "dashboard", label: "Executive Dashboard", icon: LayoutDashboard },
        { id: "map", label: "Geofence Map Tracker", icon: Map },
        { id: "logs", label: "Attendance Logs", icon: ClipboardList },
        { id: "staff", label: "Staff Directory", icon: Users },
        { id: "audit", label: "Security Audit Logs", icon: FolderLock },
      ];
    }
    
    // Default STAFF Member
    return [
      { id: "biometric-gate", label: "Biometric Attendance Gate", icon: Compass },
      { id: "logs", label: "My Attendance Logs", icon: ClipboardList },
      { id: "notifications", label: "My Alerts & Reminders", icon: Bell, badge: unreadCount > 0 ? unreadCount : undefined },
      { id: "profile", label: "Personal Profile", icon: UserCircle2 },
      { id: "password-reset", label: "Security Settings", icon: Key },
    ];
  };

  const navItems = getNavItems();

  return (
    <aside className="w-full lg:w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between shrink-0" id="workforce-system-sidebar">
      
      {/* Upper Brand Section */}
      <div>
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-blue-600 flex items-center justify-center border border-blue-400/20">
              <Lock className="h-5 w-5 text-white animate-pulse" />
            </div>
            <div>
              <h1 className="text-sm font-black text-white tracking-widest uppercase">IAOVA SYSTEMS</h1>
              <p className="text-[10px] text-slate-400 font-semibold tracking-wider">WORKFORCE PORTAL</p>
            </div>
          </div>
        </div>

        {/* User Card inside Sidebar */}
        <div className="p-4 bg-slate-950/40 border-b border-slate-850 flex items-center gap-3">
          <img 
            src={user.avatarUrl || "https://api.dicebear.com/7.x/adventurer/svg"} 
            alt={user.name} 
            className="h-10 w-10 rounded-xl border border-slate-700 bg-slate-800 shrink-0"
            referrerPolicy="no-referrer"
          />
          <div className="overflow-hidden">
            <h4 className="text-xs font-bold text-white truncate leading-snug">{user.name}</h4>
            <span className="inline-block mt-0.5 px-2 py-0.5 bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[9px] font-bold uppercase rounded-md tracking-wider">
              {user.role.replace("_", " ")}
            </span>
          </div>
        </div>

        {/* Navigation list */}
        <nav className="p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium tracking-wide transition-colors group cursor-pointer ${
                  isActive 
                    ? "bg-slate-800 text-white font-semibold" 
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-1.5 rounded-md flex items-center justify-center transition-colors ${
                    isActive 
                      ? "bg-blue-500/20 text-blue-400" 
                      : "bg-transparent text-slate-400 group-hover:text-white"
                  }`}>
                    <Icon className="h-4 w-4 shrink-0" />
                  </div>
                  <span>{item.label}</span>
                </div>

                {item.badge !== undefined && (
                  <span className="px-1.5 py-0.5 bg-rose-500 text-white text-[9px] font-black rounded-md leading-none animate-pulse">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Security Status Card & System Footer & Logout */}
      <div className="p-4 mt-auto space-y-4">
        <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50">
          <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-2">Security Status</p>
          <div className="flex items-center gap-2 mb-1.5">
            <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
            <span className="text-[11px] text-slate-300">GPS Geofencing Active</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
            <span className="text-[11px] text-slate-300">Face Verification Enabled</span>
          </div>
        </div>

        <div className="border-t border-slate-800 pt-3">
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-bold text-slate-400 hover:bg-rose-500/10 hover:text-rose-400 transition cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Exit Account Portal</span>
          </button>
        </div>
      </div>

    </aside>
  );
}
