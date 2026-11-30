import React from "react";
import { Users, UserCheck, UserX, AlertTriangle, LogOut, FileSpreadsheet } from "lucide-react";
import { DashboardSummary } from "../types.js";

interface StatsGridProps {
  summary: DashboardSummary;
}

export default function StatsGrid({ summary }: StatsGridProps) {
  const cards = [
    {
      title: "Total Registered Staff",
      value: summary.totalStaff,
      subtext: `${summary.activeStaff} Active Accounts`,
      icon: Users,
      color: "bg-blue-500",
      textColor: "text-blue-600",
      bgLight: "bg-blue-50/75",
    },
    {
      title: "Present Today",
      value: summary.presentToday,
      subtext: `${Math.round((summary.presentToday / (summary.activeStaff || 1)) * 100)}% attendance rate`,
      icon: UserCheck,
      color: "bg-emerald-500",
      textColor: "text-emerald-600",
      bgLight: "bg-emerald-50/75",
    },
    {
      title: "Absent Today",
      value: summary.absentToday,
      subtext: "Expected but unchecked",
      icon: UserX,
      color: "bg-rose-500",
      textColor: "text-rose-600",
      bgLight: "bg-rose-50/75",
    },
    {
      title: "Late Arrivals",
      value: summary.lateToday,
      subtext: "Exceeded grace period",
      icon: AlertTriangle,
      color: "bg-amber-500",
      textColor: "text-amber-600",
      bgLight: "bg-amber-50/75",
    },
    {
      title: "Checked Out",
      value: summary.checkedOut,
      subtext: `${summary.pendingCheckOuts} active on campus`,
      icon: LogOut,
      color: "bg-indigo-500",
      textColor: "text-indigo-600",
      bgLight: "bg-indigo-50/75",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4" id="executive-stats-grid">
      {cards.map((card, i) => {
        const Icon = card.icon;
        return (
          <div 
            key={i} 
            className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow duration-150 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">{card.title}</span>
              <div className={`p-2 rounded-lg ${card.bgLight} ${card.textColor}`}>
                <Icon className="h-4.5 w-4.5" />
              </div>
            </div>
            
            <div>
              <p className="text-2xl font-bold text-slate-900 tracking-tight mb-1">{card.value}</p>
              <p className="text-xs text-slate-500 font-medium">{card.subtext}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
