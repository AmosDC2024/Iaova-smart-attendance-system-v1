import React, { useState } from "react";
import { Settings, Shield, Plus, Trash2, MapPin, CheckCircle2, Clock, Eye, Sparkles } from "lucide-react";
import { AttendancePolicy, SchoolSetting, Department } from "../types.js";

interface AdminControlsProps {
  policy: AttendancePolicy;
  settings: SchoolSetting;
  departments: Department[];
  onUpdatePolicy: (updates: Partial<AttendancePolicy>) => void;
  onUpdateSchoolSettings: (updates: Partial<SchoolSetting>) => void;
  onCreateDepartment: (dept: { name: string; code: string }) => void;
  onDeleteDepartment: (id: string) => void;
}

export default function AdminControls({
  policy,
  settings,
  departments,
  onUpdatePolicy,
  onUpdateSchoolSettings,
  onCreateDepartment,
  onDeleteDepartment,
}: AdminControlsProps) {
  
  // Department Form State
  const [deptName, setDeptName] = useState("");
  const [deptCode, setDeptCode] = useState("");
  const [deptSuccess, setDeptSuccess] = useState<string | null>(null);

  // Policy Form Local States
  const [gracePeriod, setGracePeriod] = useState(policy.gracePeriodMinutes);
  const [gLat, setGLat] = useState(policy.geofenceLat);
  const [gLng, setGLng] = useState(policy.geofenceLng);
  const [gRadius, setGRadius] = useState(policy.geofenceRadiusMeters);
  const [startTime, setStartTime] = useState(policy.workStartHour);
  const [endTime, setEndTime] = useState(policy.workEndHour);

  const [requireFace, setRequireFace] = useState(policy.requireFaceVerification);
  const [requireGPS, setRequireGPS] = useState(policy.requireGPSVerification);
  const [requireLiveness, setRequireLiveness] = useState(policy.requireLiveness);

  const [policySuccess, setPolicySuccess] = useState(false);

  // School Settings Local States
  const [schoolName, setSchoolName] = useState(settings.name);
  const [schoolAddress, setSchoolAddress] = useState(settings.address);
  const [schoolPhone, setSchoolPhone] = useState(settings.phone);
  const [schoolEmail, setSchoolEmail] = useState(settings.email);
  const [schoolWebsite, setSchoolWebsite] = useState(settings.website);

  const [settingsSuccess, setSettingsSuccess] = useState(false);

  const handleUpdatePolicy = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdatePolicy({
      gracePeriodMinutes: Number(gracePeriod),
      geofenceLat: Number(gLat),
      geofenceLng: Number(gLng),
      geofenceRadiusMeters: Number(gRadius),
      workStartHour: startTime,
      workEndHour: endTime,
      requireFaceVerification: requireFace,
      requireGPSVerification: requireGPS,
      requireLiveness: requireLiveness,
    });
    setPolicySuccess(true);
    setTimeout(() => setPolicySuccess(false), 3000);
  };

  const handleUpdateSchoolSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSchoolSettings({
      name: schoolName,
      address: schoolAddress,
      phone: schoolPhone,
      email: schoolEmail,
      website: schoolWebsite,
    });
    setSettingsSuccess(true);
    setTimeout(() => setSettingsSuccess(false), 3000);
  };

  const handleAddDept = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptName || !deptCode) return;
    onCreateDepartment({ name: deptName, code: deptCode });
    setDeptName("");
    setDeptCode("");
    setDeptSuccess(`Department created!`);
    setTimeout(() => setDeptSuccess(null), 3000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5" id="system-configurations-board">
      
      {/* 1. ATTENDANCE GATEWAY POLICIES */}
      <div className="lg:col-span-2 space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-4">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-800">Biometric & GPS Rule Policy</h3>
              <p className="text-xs text-slate-400">Configure geofencing margins, liveness checks, and tardiness guidelines</p>
            </div>
          </div>

          <form onSubmit={handleUpdatePolicy} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-blue-500" />
                  Grace Period (Minutes)
                </label>
                <input
                  type="number"
                  value={gracePeriod}
                  onChange={(e) => setGracePeriod(Number(e.target.value))}
                  className="w-full bg-slate-50 text-xs text-slate-700 p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-blue-500" />
                  Geofence Allowed Radius (Meters)
                </label>
                <input
                  type="number"
                  value={gRadius}
                  onChange={(e) => setGRadius(Number(e.target.value))}
                  className="w-full bg-slate-50 text-xs text-slate-700 p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Geofence Latitude Coordinate</label>
                <input
                  type="number"
                  step="0.000001"
                  value={gLat}
                  onChange={(e) => setGLat(Number(e.target.value))}
                  className="w-full bg-slate-50 text-xs text-slate-700 p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Geofence Longitude Coordinate</label>
                <input
                  type="number"
                  step="0.000001"
                  value={gLng}
                  onChange={(e) => setGLng(Number(e.target.value))}
                  className="w-full bg-slate-50 text-xs text-slate-700 p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Standard Check-In Opening Hour</label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full bg-slate-50 text-xs text-slate-700 p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Closing Shift End Hour</label>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full bg-slate-50 text-xs text-slate-700 p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            {/* Verification Hardware and AI Toggles */}
            <div className="border-t border-slate-100 pt-4 mt-4 space-y-3">
              <h4 className="text-xs font-bold text-slate-500 uppercase mb-2">Gate Verification Security Hardware</h4>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-150 rounded-xl cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requireFace}
                    onChange={(e) => setRequireFace(e.target.checked)}
                    className="h-4 w-4 rounded text-blue-600 focus:ring-blue-500"
                  />
                  <div>
                    <p className="text-xs font-bold text-slate-800 leading-none">Face Check</p>
                    <p className="text-[9px] text-slate-400 mt-0.5">Required biometric snaps</p>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-150 rounded-xl cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requireGPS}
                    onChange={(e) => setRequireGPS(e.target.checked)}
                    className="h-4 w-4 rounded text-blue-600 focus:ring-blue-500"
                  />
                  <div>
                    <p className="text-xs font-bold text-slate-800 leading-none">GPS Geofence</p>
                    <p className="text-[9px] text-slate-400 mt-0.5">Radius constraint gate</p>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-150 rounded-xl cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requireLiveness}
                    onChange={(e) => setRequireLiveness(e.target.checked)}
                    className="h-4 w-4 rounded text-blue-600 focus:ring-blue-500"
                  />
                  <div>
                    <p className="text-xs font-bold text-slate-800 leading-none">Gemini Liveness</p>
                    <p className="text-[9px] text-slate-400 mt-0.5">Gesture proof portal</p>
                  </div>
                </label>
              </div>
            </div>

            <div className="flex justify-between items-center pt-4 border-t border-slate-100">
              <span className="text-[10px] text-slate-400 font-mono">ID: {policy.id}</span>
              <div className="flex items-center gap-3">
                {policySuccess && (
                  <span className="text-xs text-emerald-600 font-bold flex items-center gap-1">
                    <CheckCircle2 className="h-4 w-4" /> Policies Saved!
                  </span>
                )}
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition shadow-md shadow-blue-500/10"
                >
                  Apply System Policy Rules
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* 2. SCHOOL CONFIGURATIONS */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-4">
            <div className="p-2 bg-slate-50 text-slate-600 rounded-xl">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-800">School Profile Information</h3>
              <p className="text-xs text-slate-400">Manage institutional contact nodes, addresses and website portals</p>
            </div>
          </div>

          <form onSubmit={handleUpdateSchoolSettings} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">School Name</label>
                <input
                  type="text"
                  required
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  className="w-full bg-slate-50 text-xs text-slate-700 p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Primary Contact Phone</label>
                <input
                  type="text"
                  required
                  value={schoolPhone}
                  onChange={(e) => setSchoolPhone(e.target.value)}
                  className="w-full bg-slate-50 text-xs text-slate-700 p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase">Physical Campus Address</label>
              <input
                type="text"
                required
                value={schoolAddress}
                onChange={(e) => setSchoolAddress(e.target.value)}
                className="w-full bg-slate-50 text-xs text-slate-700 p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Administrative Email</label>
                <input
                  type="email"
                  required
                  value={schoolEmail}
                  onChange={(e) => setSchoolEmail(e.target.value)}
                  className="w-full bg-slate-50 text-xs text-slate-700 p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Website URL Link</label>
                <input
                  type="text"
                  required
                  value={schoolWebsite}
                  onChange={(e) => setSchoolWebsite(e.target.value)}
                  className="w-full bg-slate-50 text-xs text-slate-700 p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            <div className="flex justify-end items-center gap-3 pt-4 border-t border-slate-100">
              {settingsSuccess && (
                <span className="text-xs text-emerald-600 font-bold flex items-center gap-1">
                  <CheckCircle2 className="h-4 w-4" /> School Profile Updated!
                </span>
              )}
              <button
                type="submit"
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition shadow-md shadow-blue-500/10"
              >
                Save Profile Coordinates
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* 3. ACADEMIC DEPARTMENTS LIST CREATOR */}
      <div className="space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-4">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-800">Academic Departments</h3>
              <p className="text-xs text-slate-400">Enroll new course boards, schools or operational blocks</p>
            </div>
          </div>

          <form onSubmit={handleAddDept} className="space-y-3 mb-5 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase">Dept Title Name</label>
              <input
                type="text"
                required
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
                placeholder="Arts & Creative Sciences"
                className="w-full bg-white text-xs text-slate-700 p-2.5 border border-slate-200 rounded-lg focus:outline-none"
              />
            </div>
            
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase">Acronym Code</label>
              <input
                type="text"
                required
                maxLength={4}
                value={deptCode}
                onChange={(e) => setDeptCode(e.target.value)}
                placeholder="ACS"
                className="w-full bg-white text-xs text-slate-700 p-2.5 border border-slate-200 rounded-lg focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition shadow-md flex items-center justify-center gap-1.5"
            >
              <Plus className="h-4 w-4" />
              Deploy Department
            </button>
            {deptSuccess && <p className="text-[10px] text-center text-emerald-600 font-bold mt-1">{deptSuccess}</p>}
          </form>

          {/* Department List Scroll */}
          <div className="max-h-[250px] overflow-y-auto space-y-2 pr-1">
            {departments.map((dept) => (
              <div 
                key={dept.id} 
                className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between hover:border-slate-300 transition"
              >
                <div>
                  <h4 className="text-xs font-bold text-slate-800 leading-tight">{dept.name}</h4>
                  <p className="text-[10px] text-slate-400 font-mono mt-0.5">Code Tag: {dept.code}</p>
                </div>
                <button
                  onClick={() => onDeleteDepartment(dept.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                  title="Expunge Department"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

    </div>
  );
}
