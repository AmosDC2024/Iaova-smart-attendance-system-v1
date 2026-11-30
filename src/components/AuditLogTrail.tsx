import React, { useState } from "react";
import { ShieldCheck, Search, Database, HardDrive, Smartphone, Globe, Calendar, RefreshCw } from "lucide-react";
import { AuditLog } from "../types.js";

interface AuditLogTrailProps {
  logs: AuditLog[];
  onRefresh?: () => void;
}

export default function AuditLogTrail({ logs, onRefresh }: AuditLogTrailProps) {
  const [search, setSearch] = useState("");

  const filteredLogs = logs.filter((log) => {
    const sQuery = search.toLowerCase();
    return (
      log.action.toLowerCase().includes(sQuery) ||
      log.details.toLowerCase().includes(sQuery) ||
      (log.userName && log.userName.toLowerCase().includes(sQuery)) ||
      (log.userStaffId && log.userStaffId.toLowerCase().includes(sQuery))
    );
  });

  const getActionColor = (action: string) => {
    if (action.includes("FAILED") || action.includes("DELETE") || action.includes("SUSPEND")) {
      return "bg-rose-50 border-rose-100 text-rose-700";
    }
    if (action.includes("POLICY") || action.includes("UPDATE")) {
      return "bg-amber-50 border-amber-100 text-amber-700";
    }
    if (action.includes("CHECK_IN") || action.includes("CHECK_OUT")) {
      return "bg-emerald-50 border-emerald-100 text-emerald-700";
    }
    return "bg-blue-50 border-blue-100 text-blue-700";
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6" id="security-audit-panel">
      
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4 mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-slate-950 text-white rounded-xl">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-800">Immutable Security Audit Logs</h3>
            <p className="text-xs text-slate-400">Chronological ledger of administrative modifications, logins, and biometrics</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search actions or logs..."
              className="w-full sm:w-64 bg-slate-50 text-xs text-slate-700 pl-9 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
            />
          </div>
          {onRefresh && (
            <button 
              onClick={onRefresh}
              className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-lg border border-slate-200 transition"
              title="Refresh ledger logs"
            >
              <RefreshCw className="h-4.5 w-4.5" />
            </button>
          )}
        </div>
      </div>

      {/* Audit Logs List */}
      <div className="overflow-hidden border border-slate-200 rounded-xl">
        <div className="divide-y divide-slate-200 max-h-[500px] overflow-y-auto">
          {filteredLogs.length > 0 ? (
            filteredLogs.map((log) => (
              <div key={log.id} className="p-4 hover:bg-slate-50/50 transition duration-150 flex flex-col md:flex-row md:items-start justify-between gap-3 text-xs">
                
                {/* Left part: Action type badge, actor information and description */}
                <div className="space-y-2 max-w-2xl">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getActionColor(log.action)}`}>
                      {log.action}
                    </span>
                    <span className="text-slate-400">•</span>
                    <span className="font-semibold text-slate-700">
                      {log.userName || "System"} 
                      {log.userStaffId && <span className="font-mono text-[10px] text-slate-400 ml-1">({log.userStaffId})</span>}
                    </span>
                    {log.userRole && log.userRole !== "N/A" && (
                      <span className="px-1.5 py-0.5 bg-slate-100 text-slate-600 text-[9px] font-bold uppercase rounded">
                        {log.userRole}
                      </span>
                    )}
                  </div>
                  
                  <p className="text-slate-600 leading-relaxed font-sans">{log.details}</p>
                </div>

                {/* Right part: Metadata, system footprints, browser, devices, timestamps */}
                <div className="md:text-right flex flex-row md:flex-col items-center md:items-end justify-between md:justify-start gap-2 border-t md:border-none border-slate-200 pt-2.5 md:pt-0 shrink-0 font-mono text-[10px] text-slate-400">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>{new Date(log.timestamp).toLocaleString()}</span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {log.ip && (
                      <div className="flex items-center gap-1" title="Host IPAddress">
                        <Globe className="h-3.5 w-3.5" />
                        <span>{log.ip}</span>
                      </div>
                    )}
                    {log.device && (
                      <div className="flex items-center gap-1" title="Device Category">
                        <Smartphone className="h-3.5 w-3.5" />
                        <span>{log.device}</span>
                      </div>
                    )}
                  </div>
                </div>

              </div>
            ))
          ) : (
            <div className="py-16 text-center text-slate-400">
              <Database className="h-10 w-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-500">Audit Ledger Clean</p>
              <p className="text-xs text-slate-400">No matching system audit lines exist for this lookup query.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
