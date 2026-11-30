import React, { useState } from "react";
import { Search, Filter, ArrowUpDown, ChevronLeft, ChevronRight, FileSpreadsheet, Eye, MapPin, BadgeAlert } from "lucide-react";
import { Attendance, Department } from "../types.js";

interface AttendanceTableProps {
  logs: Attendance[];
  departments: Department[];
  onExport: () => void;
  onFilterChange: (filters: {
    search: string;
    departmentId: string;
    status: string;
    startDate: string;
    endDate: string;
  }) => void;
  isStaffOnlyView?: boolean;
}

export default function AttendanceTable({ logs, departments, onExport, onFilterChange, isStaffOnlyView = false }: AttendanceTableProps) {
  const [search, setSearch] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [status, setStatus] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [sortField, setSortField] = useState<keyof Attendance>("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const handleApplyFilters = () => {
    onFilterChange({ search, departmentId, status, startDate, endDate });
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setSearch("");
    setDepartmentId("");
    setStatus("");
    setStartDate("");
    setEndDate("");
    onFilterChange({ search: "", departmentId: "", status: "", startDate: "", endDate: "" });
    setCurrentPage(1);
  };

  const handleSort = (field: keyof Attendance) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
  };

  // Sorting logic
  const sortedLogs = [...logs].sort((a, b) => {
    let valA = a[sortField];
    let valB = b[sortField];

    if (valA === undefined) valA = "";
    if (valB === undefined) valB = "";

    if (valA < valB) return sortOrder === "asc" ? -1 : 1;
    if (valA > valB) return sortOrder === "asc" ? 1 : -1;
    return 0;
  });

  // Pagination logic
  const totalItems = sortedLogs.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const paginatedLogs = sortedLogs.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const getStatusBadge = (status: string | undefined) => {
    switch (status) {
      case "EARLY":
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700">Early Arrival</span>;
      case "ON_TIME":
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700">On Time</span>;
      case "LATE":
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700">Late</span>;
      case "VERY_LATE":
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700">Very Late</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700">Absent</span>;
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6" id="attendance-historical-records">
      
      {/* Title & Action Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">Historical Attendance Logs</h3>
          <p className="text-xs text-slate-400">Search, filter, and audit all clock-in and clock-out timelines</p>
        </div>
        <button
          onClick={onExport}
          className="flex items-center gap-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs px-4 py-2.5 rounded-lg border border-emerald-200/50 transition-all cursor-pointer self-start sm:self-auto"
        >
          <FileSpreadsheet className="h-4 w-4" />
          Export Report (CSV)
        </button>
      </div>

      {/* Filter Options Controls Accordion */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
          
          {/* Staff Search bar (only show if not staff profile specific) */}
          {!isStaffOnlyView ? (
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Name or ID..."
                className="w-full bg-white text-xs text-slate-700 pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
            </div>
          ) : (
            <div className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center h-full px-2">
              Personal Log Filters
            </div>
          )}

          {/* Department Filter */}
          {!isStaffOnlyView ? (
            <select
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="bg-white text-xs text-slate-700 px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
            >
              <option value="">All Departments</option>
              {departments.map(d => (
                <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
              ))}
            </select>
          ) : (
            <div></div>
          )}

          {/* Status Filter */}
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="bg-white text-xs text-slate-700 px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
          >
            <option value="">All Punctuality Status</option>
            <option value="EARLY">Early Arrival</option>
            <option value="ON_TIME">On Time</option>
            <option value="LATE">Late</option>
            <option value="VERY_LATE">Very Late</option>
          </select>

          {/* Start Date */}
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="bg-white text-xs text-slate-700 px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
            title="Start Date"
          />

          {/* End Date */}
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="bg-white text-xs text-slate-700 px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
            title="End Date"
          />

        </div>

        <div className="flex justify-end gap-3 mt-4">
          <button
            onClick={handleClearFilters}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold rounded-xl transition"
          >
            Reset Filters
          </button>
          <button
            onClick={handleApplyFilters}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5"
          >
            <Filter className="h-3.5 w-3.5" />
            Apply Constraints
          </button>
        </div>
      </div>

      {/* Main Responsive Data Table */}
      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full border-collapse text-left text-xs text-slate-600">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold tracking-widest text-[10px]">
            <tr>
              {!isStaffOnlyView && (
                <th className="py-3 px-4 font-bold">
                  <button onClick={() => handleSort("userId")} className="flex items-center gap-1 hover:text-slate-800">
                    Staff Member <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
              )}
              <th className="py-3 px-4 font-bold">
                <button onClick={() => handleSort("date")} className="flex items-center gap-1 hover:text-slate-800">
                  Date <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="py-3 px-4 font-bold">Check-In</th>
              <th className="py-3 px-4 font-bold">Check-Out</th>
              <th className="py-3 px-4 font-bold">
                <button onClick={() => handleSort("totalHours")} className="flex items-center gap-1 hover:text-slate-800">
                  Hours <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="py-3 px-4 font-bold">Punctuality</th>
              <th className="py-3 px-4 font-bold text-center">Biometrics</th>
              <th className="py-3 px-4 font-bold text-center">GPS</th>
              <th className="py-3 px-4 font-bold">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {paginatedLogs.length > 0 ? (
              paginatedLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/50 transition duration-150">
                  {!isStaffOnlyView && (
                    <td className="py-3.5 px-4 font-medium text-slate-800">
                      <div className="flex items-center gap-3">
                        <img 
                          src={log.avatarUrl || "https://api.dicebear.com/7.x/adventurer/svg"} 
                          alt="avatar" 
                          className="h-7 w-7 rounded-full border border-slate-100"
                          referrerPolicy="no-referrer"
                        />
                        <div>
                          <p className="font-semibold text-slate-800">{log.staffName}</p>
                          <p className="text-[10px] text-slate-400 font-mono">{log.staffId} • {log.departmentCode}</p>
                        </div>
                      </div>
                    </td>
                  )}
                  <td className="py-3.5 px-4 font-mono font-medium text-slate-700">
                    {new Date(log.date).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
                  </td>
                  <td className="py-3.5 px-4">
                    {log.checkInTime ? (
                      <div>
                        <p className="font-bold text-slate-700 font-mono">{new Date(log.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                        <p className="text-[9px] text-slate-400 font-mono truncate max-w-[100px]" title={log.device}>{log.device}</p>
                      </div>
                    ) : (
                      <span className="text-slate-400 italic">Unrecorded</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    {log.checkOutTime ? (
                      <div>
                        <p className="font-bold text-slate-700 font-mono">{new Date(log.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                        <p className="text-[9px] text-slate-400 font-mono">{log.checkOutStatus}</p>
                      </div>
                    ) : log.checkInTime ? (
                      <span className="inline-block px-1.5 py-0.5 bg-amber-50 border border-amber-200/50 text-amber-700 rounded text-[9px] font-bold animate-pulse">
                        STILL ON CAMPUS
                      </span>
                    ) : (
                      <span className="text-slate-400 italic">-</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-slate-800">
                    {log.totalHours !== undefined ? `${log.totalHours}h` : "-"}
                  </td>
                  <td className="py-3.5 px-4">
                    {getStatusBadge(log.checkInStatus)}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    {log.verificationFace ? (
                      <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" title="Face Biometrics Verified"></span>
                    ) : (
                      <span className="inline-block h-2 w-2 rounded-full bg-red-400" title="Unverified/Bypassed"></span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    {log.verificationGPS ? (
                      <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" title="Geofence GPS Verified"></span>
                    ) : (
                      <span className="inline-block h-2 w-2 rounded-full bg-red-400" title="Outside Geofence or unrecorded"></span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-slate-500 max-w-[180px] truncate" title={log.notes}>
                    {log.notes || "Regular attendance recorded."}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={isStaffOnlyView ? 8 : 9} className="py-12 text-center text-slate-400">
                  <BadgeAlert className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                  <p className="text-sm font-semibold text-slate-500">No Historical Records Found</p>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto mt-0.5">Try clearing filter parameters or synchronize logs from school cloud node.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination control footer */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-slate-100 pt-4 mt-4 text-xs">
          <p className="text-slate-400 font-medium">
            Showing <span className="font-bold text-slate-700">{(currentPage - 1) * itemsPerPage + 1}</span> to <span className="font-bold text-slate-700">{Math.min(currentPage * itemsPerPage, totalItems)}</span> of <span className="font-bold text-slate-700">{totalItems}</span> records
          </p>
          <div className="flex gap-1.5">
            <button
              onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-45 disabled:pointer-events-none transition"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            {Array.from({ length: totalPages }).map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentPage(idx + 1)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition ${currentPage === idx + 1 ? "bg-blue-600 border-blue-600 text-white" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"}`}
              >
                {idx + 1}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-45 disabled:pointer-events-none transition"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
