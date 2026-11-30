import React, { useState } from "react";
import { Search, UserPlus, ShieldAlert, Key, Edit, Trash2, CheckCircle2, UserX, ToggleLeft, Shield, AlertCircle } from "lucide-react";
import { User, Department } from "../types.js";

interface StaffProfilesProps {
  staffList: User[];
  departments: Department[];
  onAddStaff: (user: Partial<User> & { password?: string }) => void;
  onUpdateStaff: (userId: string, updates: Partial<User>) => void;
  onDeleteStaff: (userId: string) => void;
  onResetPassword: (userId: string) => void;
}

export default function StaffProfiles({
  staffList,
  departments,
  onAddStaff,
  onUpdateStaff,
  onDeleteStaff,
  onResetPassword,
}: StaffProfilesProps) {
  const [search, setSearch] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [status, setStatus] = useState("");

  const [isAdding, setIsAdding] = useState(false);
  const [isEditing, setIsEditing] = useState<User | null>(null);

  // Form states
  const [formData, setFormData] = useState({
    name: "",
    staffId: "",
    email: "",
    phone: "",
    departmentId: "",
    position: "",
    role: "STAFF",
    password: "",
  });

  const handleOpenEdit = (user: User) => {
    setIsEditing(user);
    setFormData({
      name: user.name,
      staffId: user.staffId,
      email: user.email,
      phone: user.phone || "",
      departmentId: user.departmentId || "",
      position: user.position || "",
      role: user.role,
      password: "", // do not fill password
    });
  };

  const handleCloseModal = () => {
    setIsAdding(false);
    setIsEditing(null);
    setFormData({
      name: "",
      staffId: "",
      email: "",
      phone: "",
      departmentId: "",
      position: "",
      role: "STAFF",
      password: "",
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEditing) {
      onUpdateStaff(isEditing.id, {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        departmentId: formData.departmentId,
        position: formData.position,
        role: formData.role as any,
      });
    } else {
      onAddStaff(formData);
    }
    handleCloseModal();
  };

  // Toggle account activation status
  const toggleAccountStatus = (user: User) => {
    const nextStatus = user.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    onUpdateStaff(user.id, { status: nextStatus });
  };

  const filteredStaff = staffList.filter((u) => {
    const sQuery = search.toLowerCase();
    const matchSearch =
      u.name.toLowerCase().includes(sQuery) ||
      u.staffId.toLowerCase().includes(sQuery) ||
      u.email.toLowerCase().includes(sQuery);
    const matchDept = !departmentId || u.departmentId === departmentId;
    const matchStatus = !status || u.status === status;
    return matchSearch && matchDept && matchStatus;
  });

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6" id="staff-records-management">
      
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">Staff Records Management</h3>
          <p className="text-xs text-slate-400">View and manage institutional roles, account activity, and biometric profiles</p>
        </div>
        <button
          onClick={() => setIsAdding(true)}
          className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-md shadow-blue-500/10 flex items-center gap-2"
        >
          <UserPlus className="h-4 w-4" />
          Enroll New Staff
        </button>
      </div>

      {/* Grid Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Name, Staff ID, or Email..."
            className="w-full bg-white text-xs text-slate-700 pl-9 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
          />
        </div>

        <select
          value={departmentId}
          onChange={(e) => setDepartmentId(e.target.value)}
          className="bg-white text-xs text-slate-700 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name} ({d.code})
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="bg-white text-xs text-slate-700 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active Accounts</option>
          <option value="SUSPENDED">Suspended Accounts</option>
          <option value="INACTIVE">Deactivated Accounts</option>
        </select>
      </div>

      {/* Staff Grid Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredStaff.length > 0 ? (
          filteredStaff.map((user) => {
            const dept = departments.find((d) => d.id === user.departmentId);
            const isSuspended = user.status === "SUSPENDED";
            
            return (
              <div 
                key={user.id} 
                className={`border rounded-xl p-5 shadow-sm hover:shadow-md transition bg-white ${isSuspended ? "border-rose-200 bg-rose-50/10" : "border-slate-200"}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <img 
                      src={user.avatarUrl || "https://api.dicebear.com/7.x/adventurer/svg"} 
                      alt={user.name} 
                      className="h-12 w-12 rounded-full border border-slate-100 bg-slate-50"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <h4 className="text-sm font-bold text-slate-800 leading-tight">{user.name}</h4>
                      <p className="text-xs text-slate-400 font-medium">{user.position || "Staff Associate"}</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">{user.staffId} • {dept ? dept.code : "N/A"}</p>
                    </div>
                  </div>

                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    user.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700 border border-emerald-100" :
                    user.status === "SUSPENDED" ? "bg-rose-50 text-rose-700 border border-rose-100" :
                    "bg-slate-100 text-slate-600"
                  }`}>
                    {user.status}
                  </span>
                </div>

                <div className="border-t border-slate-100 pt-4 mt-4 space-y-2 text-[11px] text-slate-500 font-mono">
                  <p className="flex justify-between"><span>Email:</span> <span className="font-semibold text-slate-700 truncate max-w-[180px]" title={user.email}>{user.email}</span></p>
                  <p className="flex justify-between"><span>Phone:</span> <span className="font-semibold text-slate-700">{user.phone || "-"}</span></p>
                  <p className="flex justify-between"><span>Auth Privilege:</span> <span className="font-semibold text-blue-600 font-sans text-[10px] font-bold uppercase">{user.role}</span></p>
                  <p className="flex justify-between"><span>Bio Enrolled:</span> <span className={user.enrolledFace ? "text-emerald-600 font-bold" : "text-amber-500 font-bold"}>{user.enrolledFace ? "YES (PASSED)" : "NO"}</span></p>
                </div>

                {/* Account administrative action controls */}
                <div className="border-t border-slate-100 pt-3 mt-4 flex items-center justify-between">
                  <div className="flex gap-2">
                    <button
                      onClick={() => toggleAccountStatus(user)}
                      className={`p-1.5 rounded-lg border transition ${isSuspended ? "bg-emerald-50 text-emerald-600 border-emerald-200" : "bg-rose-50 text-rose-600 border-rose-200"}`}
                      title={isSuspended ? "Activate Account" : "Suspend Account"}
                    >
                      {isSuspended ? <CheckCircle2 className="h-4 w-4" /> : <UserX className="h-4 w-4" />}
                    </button>
                    <button
                      onClick={() => onResetPassword(user.id)}
                      className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-lg transition"
                      title="Reset Password to default"
                    >
                      <Key className="h-4 w-4" />
                    </button>
                  </div>
                  
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleOpenEdit(user)}
                      className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-lg transition"
                      title="Edit Staff Member"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => onDeleteStaff(user.id)}
                      className="p-1.5 bg-rose-500/5 hover:bg-rose-500/10 text-rose-600 border border-rose-200 rounded-lg transition"
                      title="Delete Record"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-full py-16 text-center text-slate-400 bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
            <ShieldAlert className="h-10 w-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-500">No Staff Members Found</p>
            <p className="text-xs text-slate-400">Try tweaking your search constraints or enroll a new staff record.</p>
          </div>
        )}
      </div>

      {/* ADD / EDIT POPUP DIALOG MODAL */}
      {(isAdding || isEditing) && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in" id="staff-modal">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg overflow-hidden animate-slide-up">
            <div className="p-5 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
              <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Shield className="h-5 w-5 text-blue-600" />
                {isEditing ? "Modify Staff Record" : "Enroll New Workforce Profile"}
              </h4>
              <button 
                onClick={handleCloseModal}
                className="text-slate-400 hover:text-slate-600 font-bold text-lg"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Full Name</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder="Clara Hughes"
                    className="w-full bg-slate-50 text-xs text-slate-700 p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Staff ID</label>
                  <input
                    type="text"
                    required
                    disabled={!!isEditing}
                    value={formData.staffId}
                    onChange={(e) => setFormData({...formData, staffId: e.target.value})}
                    placeholder="IAOVA-201"
                    className="w-full bg-slate-50 disabled:opacity-45 text-xs text-slate-700 p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Email Address</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    placeholder="clara@iaova.edu"
                    className="w-full bg-slate-50 text-xs text-slate-700 p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Phone Number</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    placeholder="+234 (0) 801-123-4567"
                    className="w-full bg-slate-50 text-xs text-slate-700 p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Academic Department</label>
                  <select
                    value={formData.departmentId}
                    onChange={(e) => setFormData({...formData, departmentId: e.target.value})}
                    className="w-full bg-slate-50 text-xs text-slate-700 p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                  >
                    <option value="">Select Department</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Staff Designation Position</label>
                  <input
                    type="text"
                    value={formData.position}
                    onChange={(e) => setFormData({...formData, position: e.target.value})}
                    placeholder="Languages Lecturer"
                    className="w-full bg-slate-50 text-xs text-slate-700 p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Administrative Role</label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({...formData, role: e.target.value})}
                    className="w-full bg-slate-50 text-xs text-slate-700 p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                  >
                    <option value="STAFF">Staff Member</option>
                    <option value="HR_OFFICER">HR Officer</option>
                    <option value="SCHOOL_ADMIN">School Administrator</option>
                    <option value="SUPER_ADMIN">Super Admin</option>
                  </select>
                </div>
                {!isEditing && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Temporary Password</label>
                    <input
                      type="password"
                      value={formData.password}
                      onChange={(e) => setFormData({...formData, password: e.target.value})}
                      placeholder="Default: password123"
                      className="w-full bg-slate-50 text-xs text-slate-700 p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {!isEditing && (
                <div className="bg-amber-50 border border-amber-200/50 p-3 rounded-lg flex gap-2 text-[10px] text-amber-800">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <p>Upon registration, the staff member can perform standard login and enroll their biometric face snapshot from their secure dashboard during first attendance.</p>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition shadow-md shadow-blue-500/10"
                >
                  {isEditing ? "Save Modifications" : "Complete Enrollment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
