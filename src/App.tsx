import React, { useState, useEffect } from "react";
import { 
  Lock, 
  Mail, 
  UserPlus, 
  Key, 
  BadgeAlert, 
  HelpCircle, 
  CheckCircle2, 
  ShieldAlert, 
  Compass, 
  Bell, 
  LogOut, 
  Settings, 
  Shield, 
  Map, 
  RefreshCw, 
  Calendar, 
  UploadCloud, 
  Camera, 
  Phone, 
  UserCheck, 
  FileSpreadsheet, 
  CheckCircle, 
  Plus, 
  Trash2,
  LockKeyhole,
  MapPin,
  Clock,
  AlertTriangle,
  User,
  ExternalLink,
  ChevronRight
} from "lucide-react";
import Sidebar from "./components/Sidebar.js";
import StatsGrid from "./components/StatsGrid.js";
import BiometricScanner from "./components/BiometricScanner.js";
import AttendanceTable from "./components/AttendanceTable.js";
import GeofenceMap from "./components/GeofenceMap.js";
import StaffProfiles from "./components/StaffProfiles.js";
import AdminControls from "./components/AdminControls.js";
import AuditLogTrail from "./components/AuditLogTrail.js";
import { 
  User as UserType, 
  Department, 
  Attendance, 
  Notification, 
  AuditLog, 
  AttendancePolicy, 
  SchoolSetting, 
  DashboardSummary, 
  DashboardCharts, 
  PunctualityRanking 
} from "./types.js";

export default function App() {
  
  // Auth & Session States
  const [token, setToken] = useState<string | null>(localStorage.getItem("iaova_jwt_token"));
  const [user, setUser] = useState<UserType | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isRegistering, setIsRegistering] = useState(false);

  // Navigation tab state
  const [currentTab, setCurrentTab] = useState("dashboard");

  // Global Loaded Database States
  const [departments, setDepartments] = useState<Department[]>([]);
  const [logs, setLogs] = useState<Attendance[]>([]);
  const [staffList, setStaffList] = useState<UserType[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [policy, setPolicy] = useState<AttendancePolicy | null>(null);
  const [schoolSettings, setSchoolSettings] = useState<SchoolSetting | null>(null);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [charts, setCharts] = useState<DashboardCharts | null>(null);
  const [rankings, setRankings] = useState<PunctualityRanking[]>([]);

  // Workflow Camera snapshots & Geolocation states
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number; accuracy: number } | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [todayRecord, setTodayRecord] = useState<Attendance | null>(null);
  const [scannerAction, setScannerAction] = useState<"IN" | "OUT" | null>(null);
  const [scannerLoading, setScannerLoading] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);

  // Authentication credentials forms
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  // Custom Register stepped form state
  const [regStep, setRegStep] = useState(1);
  const [regName, setRegName] = useState("");
  const [regStaffId, setRegStaffId] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regDept, setRegDept] = useState("");
  const [regPosition, setRegPosition] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regFaceEnrolled, setRegFaceEnrolled] = useState<string | null>(null);
  const [regError, setRegError] = useState<string | null>(null);
  const [regCamActive, setRegCamActive] = useState(false);
  const [regProgress, setRegProgress] = useState(0);

  // Password reset flow fields
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passSuccess, setPassSuccess] = useState<string | null>(null);
  const [passError, setPassError] = useState<string | null>(null);

  // Quick message banner toasts
  const [toast, setToast] = useState<{ message: string; type: "SUCCESS" | "ERROR" | "INFO" } | null>(null);

  const triggerToast = (message: string, type: "SUCCESS" | "ERROR" | "INFO" = "SUCCESS") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // 1. Fetch current authentic user session details on start
  useEffect(() => {
    if (token) {
      fetchCurrentUser();
    } else {
      setAuthLoading(false);
    }
  }, [token]);

  const fetchCurrentUser = async () => {
    try {
      const res = await fetch("/api/auth/me", {
        headers: { "Authorization": `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data);
        
        // Redirect based on role
        if (data.role === "STAFF") {
          setCurrentTab("biometric-gate");
        } else {
          setCurrentTab("dashboard");
        }
      } else {
        handleLogout();
      }
    } catch (e) {
      console.error(e);
      handleLogout();
    } finally {
      setAuthLoading(false);
    }
  };

  // 2. Load general global settings, lists, audit trails, and schedules
  useEffect(() => {
    if (user) {
      syncDatabasePayload();
      
      // Auto fetch GPS location for check-in speed and early warning checks
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setGpsCoords({
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              accuracy: pos.coords.accuracy,
            });
            setGpsError(null);
          },
          (err) => {
            console.error("GPS fetching error:", err);
            setGpsError("GPS Geolocation disabled. Geofence checks may fail if required by school.");
          },
          { enableHighAccuracy: true, timeout: 10000 }
        );
      }
    }
  }, [user, currentTab]);

  const syncDatabasePayload = async () => {
    if (!token) return;
    const headers = { "Authorization": `Bearer ${token}` };

    try {
      // Departments list
      const dRes = await fetch("/api/departments", { headers });
      if (dRes.ok) setDepartments(await dRes.json());

      // Settings policy rules
      const sRes = await fetch("/api/settings", { headers });
      if (sRes.ok) {
        const payload = await sRes.json();
        setPolicy(payload.policy);
        setSchoolSettings(payload.settings);
      }

      // Notifications logs
      const nRes = await fetch("/api/notifications", { headers });
      if (nRes.ok) setNotifications(await nRes.json());

      if (user?.role !== "STAFF") {
        // Executive Summary Metrics Card Info
        const sumRes = await fetch("/api/reports/summary", { headers });
        if (sumRes.ok) setSummary(await sumRes.json());

        // Charts
        const cRes = await fetch("/api/reports/charts", { headers });
        if (cRes.ok) setCharts(await cRes.json());

        // Rankings
        const rRes = await fetch("/api/reports/rankings", { headers });
        if (rRes.ok) setRankings(await rRes.json());

        // Complete staff registry
        const staffRes = await fetch("/api/users", { headers });
        if (staffRes.ok) setStaffList(await staffRes.json());

        // Audit Logs Trail ledger
        const auditRes = await fetch("/api/admin/audit-logs", { headers });
        if (auditRes.ok) setAuditLogs(await auditRes.json());
      }

      // Attendance records (admin pulls all, staff pulls personal logs automatically on backend)
      const logsRes = await fetch("/api/attendance/all", { headers });
      if (logsRes.ok) setLogs(await logsRes.json());

      // Today's Checkin / Checkout status
      const todayRes = await fetch("/api/attendance/today", { headers });
      if (todayRes.ok) setTodayRecord(await todayRes.json());

    } catch (err) {
      console.error("Payload synchronization error:", err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("iaova_jwt_token");
    setToken(null);
    setUser(null);
    setCurrentTab("dashboard");
    triggerToast("You have exited the system secure portal.", "INFO");
  };

  // 3. User Authentication Login Submission Handlers
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("iaova_jwt_token", data.token);
        setToken(data.token);
        setUser(data.user);
        triggerToast(`Welcome back, ${data.user.name}!`);
        
        if (data.user.role === "STAFF") {
          setCurrentTab("biometric-gate");
        } else {
          setCurrentTab("dashboard");
        }
      } else {
        setLoginError(data.error || "Incorrect password or credentials.");
      }
    } catch (err) {
      setLoginError("Failed to reach auth gateway server.");
    }
  };

  // 4. Stepped Staff Self Registration Handlers
  const handleStartRegCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: { width: 400, height: 300 } });
      const video = document.getElementById("reg-video") as HTMLVideoElement;
      if (video) {
        video.srcObject = mediaStream;
        setRegCamActive(true);
      }
    } catch (e) {
      setRegError("Could not access camera for biometric facial registration.");
    }
  };

  const handleCaptureRegFace = () => {
    const video = document.getElementById("reg-video") as HTMLVideoElement;
    const canvas = document.createElement("canvas");
    if (video) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
        setRegFaceEnrolled(dataUrl);
        
        // Stop camera stream
        const stream = video.srcObject as MediaStream;
        if (stream) {
          stream.getTracks().forEach(t => t.stop());
        }
        setRegCamActive(false);
      }
    }
  };

  const handleRegisterStaffSubmit = async () => {
    setRegError(null);
    if (!regFaceEnrolled) {
      setRegError("Biometric face enrollment capture is required.");
      return;
    }

    try {
      const payload = {
        name: regName,
        staffId: regStaffId,
        email: regEmail,
        phone: regPhone,
        departmentId: regDept,
        position: regPosition,
        password: regPassword,
        enrolledFace: regFaceEnrolled,
      };

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("iaova_jwt_token", data.token);
        setToken(data.token);
        setUser(data.user);
        setIsRegistering(false);
        triggerToast("Account registered and face biometric enrollment complete!");
        setCurrentTab("biometric-gate");
      } else {
        setRegError(data.error || "Failed to process enrollment.");
      }
    } catch (e) {
      setRegError("Server communication failure.");
    }
  };

  // 5. ATTENDANCE GATEWAY HANDLERS (CHECK-IN & OUT WORKFLOWS)
  const handleBiometricCapture = async (faceImage: string, gesture: string) => {
    setScannerError(null);
    setScannerLoading(true);

    try {
      // Double check active GPS coordinates before submitting check
      let currentLat = gpsCoords?.lat;
      let currentLng = gpsCoords?.lng;

      if (!currentLat || !currentLng) {
        // Try requesting coords one last time dynamically
        await new Promise<void>((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              currentLat = pos.coords.latitude;
              currentLng = pos.coords.longitude;
              setGpsCoords({ lat: currentLat, lng: currentLng, accuracy: pos.coords.accuracy });
              resolve();
            },
            () => {
              resolve(); // resolve anyway and let server handle missing coords or reject
            }
          );
        });
      }

      const endpoint = scannerAction === "IN" ? "/api/attendance/check-in" : "/api/attendance/check-out";
      const payload = {
        faceImage,
        lat: currentLat,
        lng: currentLng,
        gesture,
        gpsAccuracy: gpsCoords?.accuracy || 10,
        devSettingsBypass: false, // Standard client safety
      };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        setTodayRecord(data);
        setScannerAction(null);
        triggerToast(scannerAction === "IN" ? "Checked In Successfully!" : "Checked Out Successfully!");
        syncDatabasePayload();
      } else {
        setScannerError(data.error || "Attendance verification rejected by security node.");
      }
    } catch (e) {
      setScannerError("System network time-out. Face biometrics could not be validated.");
    } finally {
      setScannerLoading(false);
    }
  };

  // 6. ADMINISTRATIVE COMMAND EXECUTIONS (STAFF DIRECTORY)
  const handleAddStaffAdmin = async (newStaff: any) => {
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(newStaff),
      });
      if (res.ok) {
        triggerToast("New staff record enrolled successfully.");
        syncDatabasePayload();
      } else {
        const d = await res.json();
        triggerToast(d.error || "Enrollment failure.", "ERROR");
      }
    } catch (e) {
      triggerToast("Server transmission error.", "ERROR");
    }
  };

  const handleUpdateStaffAdmin = async (id: string, updates: any) => {
    try {
      const res = await fetch(`/api/users/${id}`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        triggerToast("Profile updated successfully.");
        syncDatabasePayload();
      } else {
        triggerToast("Failed to modify record.", "ERROR");
      }
    } catch (e) {
      triggerToast("Server communication error.", "ERROR");
    }
  };

  const handleDeleteStaffAdmin = async (id: string) => {
    if (!window.confirm("Are you absolutely sure you want to permanently delete this staff member and all associated attendance histories? This action is immutable.")) return;
    try {
      const res = await fetch(`/api/users/${id}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` },
      });
      if (res.ok) {
        triggerToast("Staff member completely expunged from database.");
        syncDatabasePayload();
      } else {
        triggerToast("Could not complete expunction.", "ERROR");
      }
    } catch (e) {
      triggerToast("Server connection error.", "ERROR");
    }
  };

  const handleResetPasswordAdmin = async (id: string) => {
    try {
      const res = await fetch(`/api/users/${id}/reset-password`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        triggerToast(`Password reset! Default: password123`);
      } else {
        triggerToast(data.error || "Reset failure.", "ERROR");
      }
    } catch (e) {
      triggerToast("Connection failure.", "ERROR");
    }
  };

  // 7. DEPARTMENTS & SYSTEM SETTINGS COMMANDS
  const handleCreateDepartment = async (dept: { name: string; code: string }) => {
    try {
      const res = await fetch("/api/departments", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(dept),
      });
      if (res.ok) {
        triggerToast("New academic department registered.");
        syncDatabasePayload();
      } else {
        const d = await res.json();
        triggerToast(d.error || "Creation failure.", "ERROR");
      }
    } catch (e) {
      triggerToast("Connection error.", "ERROR");
    }
  };

  const handleDeleteDepartment = async (id: string) => {
    if (!window.confirm("Remove this department? This will not delete staff but they will have no department assigned.")) return;
    try {
      const res = await fetch(`/api/departments/${id}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` },
      });
      if (res.ok) {
        triggerToast("Department removed.");
        syncDatabasePayload();
      }
    } catch (e) {
      triggerToast("Server connection error.", "ERROR");
    }
  };

  const handleUpdatePolicy = async (updates: any) => {
    try {
      const res = await fetch("/api/settings/policy", {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        triggerToast("Attendance gates security policies updated successfully.");
        syncDatabasePayload();
      }
    } catch (e) {
      triggerToast("Error updating system policy.", "ERROR");
    }
  };

  const handleUpdateSchoolSettings = async (updates: any) => {
    try {
      const res = await fetch("/api/settings/school", {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        triggerToast("Institutional profile updated.");
        syncDatabasePayload();
      }
    } catch (e) {
      triggerToast("Error saving coordinates.", "ERROR");
    }
  };

  const handleExportAttendanceCSV = () => {
    window.open("/api/reports/export", "_blank");
    triggerToast("Attendance report spreadsheet generated.", "INFO");
  };

  // 8. STAFF ALERT NOTIFICATIONS MARKING
  const handleMarkNotificationRead = async (id: string) => {
    try {
      const res = await fetch(`/api/notifications/${id}/read`, {
        method: "PUT",
        headers: { "Authorization": `Bearer ${token}` },
      });
      if (res.ok) {
        setNotifications(notifications.map(n => n.id === id ? { ...n, isRead: true } : n));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handlePersonalPasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError(null);
    setPassSuccess(null);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ currentPassword: oldPassword, newPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        setPassSuccess("Your security password was successfully changed.");
        setOldPassword("");
        setNewPassword("");
      } else {
        setPassError(data.error || "Failed to update security credentials.");
      }
    } catch (e) {
      setPassError("Could not reach secure authentication server.");
    }
  };

  // Calculations for STAFF personal stats
  const getStaffStats = () => {
    const personalLogs = logs.filter(l => l.userId === user?.id);
    const totalDays = personalLogs.length;
    const earlys = personalLogs.filter(l => l.checkInStatus === "EARLY").length;
    const onTimes = personalLogs.filter(l => l.checkInStatus === "ON_TIME").length;
    const lates = personalLogs.filter(l => l.checkInStatus === "LATE" || l.checkInStatus === "VERY_LATE").length;
    
    const punctualityPercent = totalDays > 0 ? Math.round(((earlys + onTimes) / totalDays) * 100) : 100;
    
    // Streaks (contiguous attendance days)
    let streak = 0;
    const sortedDates = personalLogs.map(l => l.date).sort((a,b) => b.localeCompare(a));
    if (sortedDates.length > 0) {
      streak = 1;
      let checkDate = new Date();
      // Simple streak count for the last few entries
      for (let i = 0; i < sortedDates.length - 1; i++) {
        const d1 = new Date(sortedDates[i]);
        const d2 = new Date(sortedDates[i+1]);
        const diffDays = Math.round((d1.getTime() - d2.getTime()) / (1000 * 30 * 60 * 60 * 24));
        if (diffDays <= 1) {
          streak++;
        } else {
          break;
        }
      }
    }

    return { totalDays, lates, punctualityPercent, streak };
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center font-sans">
        <div className="text-center space-y-4">
          <RefreshCw className="h-10 w-10 text-blue-500 animate-spin mx-auto" />
          <h2 className="text-sm font-bold text-slate-300 tracking-wider">SECURE WORKFORCE NODE STARTING...</h2>
          <p className="text-xs text-slate-500 max-w-xs">Connecting to school biometric databases & cloud policy guidelines.</p>
        </div>
      </div>
    );
  }

  // UNAUTHENTICATED: Render Login or stepped Register forms
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 sm:p-6 font-sans relative overflow-hidden">
        
        {/* Animated Background decorative grids */}
        <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:20px_20px] opacity-10 pointer-events-none"></div>

        {/* Brand Banner upper */}
        <div className="absolute top-8 left-8 hidden md:flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center border border-blue-400/20">
            <Lock className="h-4.5 w-4.5 text-white" />
          </div>
          <span className="text-xs font-black text-white uppercase tracking-widest">IAOVA ACADEMY</span>
        </div>

        {isRegistering ? (
          /* STEPPED SIGN UP PORTAL FOR SELF REGISTRATION */
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative z-10 animate-slide-up">
            <div className="text-center mb-6">
              <h2 className="text-lg font-extrabold text-white tracking-wide">Workforce Enrolment Portal</h2>
              <p className="text-xs text-slate-400 mt-1">Register record credentials and map reference face biometrics</p>
              
              {/* Steps Progress Visualizer */}
              <div className="flex justify-center items-center gap-2 mt-4 text-[10px] font-mono tracking-widest font-bold">
                <span className={`px-2 py-0.5 rounded ${regStep === 1 ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-400"}`}>1. DETAILS</span>
                <span className="text-slate-600">➔</span>
                <span className={`px-2 py-0.5 rounded ${regStep === 2 ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-400"}`}>2. BIOMETRIC FACE</span>
              </div>
            </div>

            {regError && (
              <div className="bg-rose-500/10 border border-rose-500/20 p-3 rounded-xl mb-4 text-xs text-rose-400 flex items-center gap-2">
                <ShieldAlert className="h-4.5 w-4.5 shrink-0" />
                <p>{regError}</p>
              </div>
            )}

            {regStep === 1 ? (
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Full Legal Name</label>
                  <input
                    type="text"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Clara Hughes"
                    className="w-full bg-slate-950 text-xs text-white p-3 border border-slate-800 rounded-xl focus:outline-none focus:border-blue-500 transition"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Staff ID Number</label>
                    <input
                      type="text"
                      value={regStaffId}
                      onChange={(e) => setRegStaffId(e.target.value)}
                      placeholder="IAOVA-201"
                      className="w-full bg-slate-950 text-xs text-white p-3 border border-slate-800 rounded-xl focus:outline-none focus:border-blue-500 transition"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Phone Contact</label>
                    <input
                      type="text"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="+234 (0) 80..."
                      className="w-full bg-slate-950 text-xs text-white p-3 border border-slate-800 rounded-xl focus:outline-none focus:border-blue-500 transition"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">School Email Address</label>
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="c.hughes@iaova.edu"
                    className="w-full bg-slate-950 text-xs text-white p-3 border border-slate-800 rounded-xl focus:outline-none focus:border-blue-500 transition"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Department</label>
                    <select
                      value={regDept}
                      onChange={(e) => setRegDept(e.target.value)}
                      className="w-full bg-slate-950 text-xs text-white p-3 border border-slate-800 rounded-xl focus:outline-none focus:border-blue-500 transition"
                    >
                      <option value="">Choose Dept</option>
                      <option value="dept-1">Science & Tech</option>
                      <option value="dept-2">Languages & Humanities</option>
                      <option value="dept-3">Mathematics</option>
                      <option value="dept-4">Arts & Culture</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Current Position</label>
                    <input
                      type="text"
                      value={regPosition}
                      onChange={(e) => setRegPosition(e.target.value)}
                      placeholder="Head of Dept"
                      className="w-full bg-slate-950 text-xs text-white p-3 border border-slate-800 rounded-xl focus:outline-none focus:border-blue-500 transition"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Gateway Password Access</label>
                  <input
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="password123"
                    className="w-full bg-slate-950 text-xs text-white p-3 border border-slate-800 rounded-xl focus:outline-none focus:border-blue-500 transition"
                  />
                </div>

                <button
                  onClick={() => {
                    if (!regName || !regStaffId || !regEmail || !regPassword) {
                      setRegError("Please fill out Name, Staff ID, Email, and Password coordinates.");
                      return;
                    }
                    setRegStep(2);
                    setRegError(null);
                  }}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl transition shadow-lg shadow-blue-500/10 flex items-center justify-center gap-1.5"
                >
                  Continue to Face Biometrics
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            ) : (
              /* STEP 2: REF BIOMETRICS CAPTURE */
              <div className="space-y-4">
                <div className="relative aspect-video w-full bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 flex flex-col items-center justify-center text-center p-4">
                  {regCamActive && !regFaceEnrolled ? (
                    <>
                      <video id="reg-video" autoPlay playsInline muted className="w-full h-full object-cover scale-x-[-1]" />
                      <div className="absolute top-2 left-2 bg-slate-900/80 px-2 py-0.5 rounded text-[9px] font-mono font-semibold text-emerald-400 tracking-wider">
                        CAMERA ACTIVE
                      </div>
                      <button
                        onClick={handleCaptureRegFace}
                        className="absolute bottom-4 bg-blue-600 hover:bg-blue-500 text-white p-2.5 rounded-full border border-blue-400/20 shadow-lg transition"
                      >
                        <Camera className="h-5 w-5" />
                      </button>
                    </>
                  ) : regFaceEnrolled ? (
                    <div className="relative w-full h-full">
                      <img src={regFaceEnrolled} alt="Enrolled face snapshot" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      <button
                        onClick={() => { setRegFaceEnrolled(null); handleStartRegCamera(); }}
                        className="absolute bottom-4 right-4 bg-slate-900/80 hover:bg-slate-800 text-white text-xs px-3 py-1.5 rounded-lg border border-slate-700 transition"
                      >
                        Retake Snapshot
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <Camera className="h-10 w-10 text-slate-500 mx-auto" />
                      <p className="text-xs text-slate-300 max-w-xs mx-auto">Click below to activate device webcam and register your baseline facial profile coordinates.</p>
                      <button
                        onClick={handleStartRegCamera}
                        className="text-xs bg-slate-800 hover:bg-slate-750 text-white font-bold px-4 py-2 rounded-xl border border-slate-700/65 transition"
                      >
                        Enable Camera Stream
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => { setRegStep(1); setRegError(null); }}
                    className="w-1/2 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition"
                  >
                    Go Back
                  </button>
                  <button
                    onClick={handleRegisterStaffSubmit}
                    className="w-1/2 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold rounded-xl transition shadow-lg shadow-emerald-500/10"
                  >
                    Complete Enrolment
                  </button>
                </div>
              </div>
            )}

            <p className="text-center text-xs text-slate-400 mt-6">
              Already enrolled?{" "}
              <button onClick={() => { setIsRegistering(false); setRegError(null); }} className="text-blue-400 font-bold hover:underline">
                Sign In Instead
              </button>
            </p>
          </div>
        ) : (
          /* SECURE SIGN IN GATEWAY CARD */
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative z-10 animate-fade-in">
            <div className="text-center mb-8">
              <h2 className="text-xl font-black text-white tracking-widest uppercase">IAOVA SYSTEMS</h2>
              <p className="text-xs text-slate-400 mt-1">Authorized Workforce & Academic Attendance Gateway</p>
            </div>

            {loginError && (
              <div className="bg-rose-500/10 border border-rose-500/20 p-3 rounded-xl mb-4 text-xs text-rose-400 flex items-center gap-2">
                <ShieldAlert className="h-4.5 w-4.5 shrink-0" />
                <p>{loginError}</p>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Secure Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 h-4.5 w-4.5 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="administrator@iaova.edu"
                    className="w-full bg-slate-950 text-xs text-white pl-10 pr-4 py-3.5 border border-slate-800 rounded-xl focus:outline-none focus:border-blue-500 transition"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Credential Password</label>
                <div className="relative">
                  <Key className="absolute left-3.5 top-3.5 h-4.5 w-4.5 text-slate-500" />
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full bg-slate-950 text-xs text-white pl-10 pr-4 py-3.5 border border-slate-800 rounded-xl focus:outline-none focus:border-blue-500 transition"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center gap-2 text-slate-400 cursor-pointer select-none">
                  <input type="checkbox" className="rounded text-blue-600 focus:ring-blue-500/10 bg-slate-950 border-slate-800" />
                  <span>Remember Session</span>
                </label>
                <button type="button" className="text-blue-400 hover:underline font-semibold" onClick={() => alert("Please contact your School Administrator or HR Officer to reset your credentials security passcode.")}>
                  Password Help?
                </button>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-xs uppercase tracking-wider rounded-xl transition shadow-xl shadow-blue-500/10 flex items-center justify-center gap-2"
              >
                <LockKeyhole className="h-4 w-4" />
                Sign In To System
              </button>
            </form>

            <div className="border-t border-slate-800 mt-6 pt-6 text-center text-xs">
              <p className="text-slate-400">
                New staff member?{" "}
                <button onClick={() => { setIsRegistering(true); setRegStep(1); }} className="text-blue-400 font-bold hover:underline">
                  Self-Enroll Profile Here
                </button>
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }

  // AUTHENTICATED: Render primary dashboard framework
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans relative overflow-hidden" id="workspace-primary-frame">
      
      {/* Toast Alert Popups */}
      {toast && (
        <div className="fixed top-6 right-6 z-50 p-4 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl flex items-center gap-3 animate-slide-up max-w-sm">
          <div className={`p-2 rounded-lg ${
            toast.type === "SUCCESS" ? "bg-emerald-500/10 text-emerald-400" :
            toast.type === "ERROR" ? "bg-rose-500/10 text-rose-400" : "bg-blue-500/10 text-blue-400"
          }`}>
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <p className="text-xs text-white font-medium">{toast.message}</p>
        </div>
      )}

      {/* Global SaaS-style Top Navigation Header */}
      <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between z-10 shrink-0">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 w-8 h-8 rounded flex items-center justify-center text-white font-bold tracking-tighter">IA</div>
          <h1 className="text-md font-bold text-slate-800 tracking-tight">IAOVA <span className="text-blue-600 font-medium">Workforce</span></h1>
        </div>
        
        <div className="flex items-center gap-4">
          {/* GPS Signal Status bar */}
          <div className="flex items-center gap-2 px-3 py-1 bg-slate-100 border border-slate-200 rounded-lg text-[10px] font-mono text-slate-500">
            <div className={`h-1.5 w-1.5 rounded-full ${gpsCoords ? "bg-emerald-500 animate-pulse" : "bg-rose-500"}`}></div>
            <span>GPS: {gpsCoords ? "Locked" : "Offline"}</span>
          </div>

          <div className="flex flex-col items-end hidden sm:flex">
            <span className="text-xs font-semibold text-slate-800">{user.name}</span>
            <span className="text-[10px] text-slate-500">{(user.role || "").replace("_", " ")} • Main Campus</span>
          </div>

          <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 shadow-sm flex items-center justify-center text-slate-600 text-xs font-bold overflow-hidden">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              user.name.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase()
            )}
          </div>
        </div>
      </header>

      {/* Primary Workspace Split View */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
        
        {/* Primary Sidebar Layout */}
        <Sidebar 
          user={user} 
          currentTab={currentTab} 
          onTabChange={(tab) => { setCurrentTab(tab); setScannerAction(null); }} 
          onLogout={handleLogout} 
          unreadCount={unreadCount}
        />

        {/* Main Active Page Content Stage */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6">
          
          {/* Breadcrumb Navigation Block */}
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div className="flex items-center gap-2 text-[10px] text-slate-400 font-bold tracking-widest font-sans uppercase">
              <span>IAOVA PORTAL</span>
              <span>/</span>
              <span className="text-blue-600 font-semibold">{currentTab.replace("-", " ")}</span>
            </div>
            <span className="text-xs font-semibold text-slate-500">{schoolSettings?.name || "IAOVA Academy"}</span>
          </div>

        {/* TAB CONDITIONAL RENDERING STAGE */}

        {/* 1. EXECUTIVE DASHBOARD (ADMIN & HR ONLY) */}
        {currentTab === "dashboard" && user.role !== "STAFF" && (
          <div className="space-y-6">
            
            {/* KPI METRIC SUMMARY CARDS */}
            {summary && <StatsGrid summary={summary} />}

            {/* INTEGRATED CHARTS ROW */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Doughnut Pie Distribution of arrival statuses */}
              <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-sm md:col-span-1">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Punctuality Share Today</h4>
                
                {charts?.distribution ? (
                  <div className="space-y-6">
                    <div className="flex justify-center relative">
                      {/* Premium Custom SVG Doughnut Chart */}
                      <svg width="180" height="180" viewBox="0 0 42 42" className="transform -rotate-90">
                        <circle cx="21" cy="21" r="15.91" fill="transparent" stroke="#f1f5f9" strokeWidth="3" />
                        
                        {/* Status Shares Calculations: early, on-time, late, very-late */}
                        {(() => {
                          const dist = charts.distribution;
                          const total = (dist.early + dist.onTime + dist.late + dist.veryLate) || 1;
                          const pEarly = (dist.early / total) * 100;
                          const pOnTime = (dist.onTime / total) * 100;
                          const pLate = (dist.late / total) * 100;
                          const pVeryLate = (dist.veryLate / total) * 100;

                          let offset = 0;
                          return (
                            <>
                              {/* Early (Blue) */}
                              <circle cx="21" cy="21" r="15.91" fill="transparent" stroke="#3b82f6" strokeWidth="3" strokeDasharray={`${pEarly} ${100 - pEarly}`} strokeDashoffset={100 - offset} />
                              {/* On-Time (Emerald) */}
                              {(() => { offset += pEarly; return null; })()}
                              <circle cx="21" cy="21" r="15.91" fill="transparent" stroke="#10b981" strokeWidth="3" strokeDasharray={`${pOnTime} ${100 - pOnTime}`} strokeDashoffset={100 - offset} />
                              {/* Late (Amber) */}
                              {(() => { offset += pOnTime; return null; })()}
                              <circle cx="21" cy="21" r="15.91" fill="transparent" stroke="#f59e0b" strokeWidth="3" strokeDasharray={`${pLate} ${100 - pLate}`} strokeDashoffset={100 - offset} />
                              {/* Very Late (Rose) */}
                              {(() => { offset += pLate; return null; })()}
                              <circle cx="21" cy="21" r="15.91" fill="transparent" stroke="#ef4444" strokeWidth="3" strokeDasharray={`${pVeryLate} ${100 - pVeryLate}`} strokeDashoffset={100 - offset} />
                            </>
                          );
                        })()}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <p className="text-2xl font-black text-slate-800">
                          {charts.distribution.early + charts.distribution.onTime + charts.distribution.late + charts.distribution.veryLate}
                        </p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">Log Entries</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-[11px] font-mono font-semibold">
                      <div className="flex items-center gap-2"><div className="h-2.5 w-2.5 bg-blue-500 rounded"></div><span>Early: {charts.distribution.early}</span></div>
                      <div className="flex items-center gap-2"><div className="h-2.5 w-2.5 bg-emerald-500 rounded"></div><span>On-Time: {charts.distribution.onTime}</span></div>
                      <div className="flex items-center gap-2"><div className="h-2.5 w-2.5 bg-amber-500 rounded"></div><span>Late: {charts.distribution.late}</span></div>
                      <div className="flex items-center gap-2"><div className="h-2.5 w-2.5 bg-rose-500 rounded"></div><span>V. Late: {charts.distribution.veryLate}</span></div>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">Loading metrics...</p>
                )}
              </div>

              {/* Weekly Attendance Rate line/bar mock */}
              <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-sm md:col-span-2 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Daily Attendance Velocity</h4>
                  
                  {charts?.weeklyTrends ? (
                    <div className="flex items-end justify-between h-[160px] gap-2 pt-6 font-mono text-[9px] text-slate-400">
                      {charts.weeklyTrends.map((t, idx) => {
                        const total = t.present + t.late;
                        // Max scaling height
                        const maxH = 120;
                        const fillH = total > 0 ? (total / (summary?.activeStaff || 5)) * maxH : 10;
                        const lateH = total > 0 ? (t.late / total) * fillH : 0;
                        const onTimeH = fillH - lateH;

                        return (
                          <div key={idx} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                            <div className="relative w-7 sm:w-10 rounded-t-md overflow-hidden bg-slate-100 flex flex-col justify-end" style={{ height: `${maxH}px` }}>
                              <div className="bg-rose-400 w-full" style={{ height: `${lateH}px` }} title={`Late: ${t.late}`}></div>
                              <div className="bg-emerald-500 w-full" style={{ height: `${onTimeH}px` }} title={`On Time: ${t.onTime}`}></div>
                            </div>
                            <span className="font-bold">{t.day.substring(0,3)}</span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">Loading data...</p>
                  )}
                </div>

                <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-[10px] text-slate-400 font-semibold font-mono">
                  <div className="flex gap-4">
                    <div className="flex items-center gap-1.5"><div className="h-2 w-2 bg-emerald-500 rounded-full"></div><span>Punctual CheckIn</span></div>
                    <div className="flex items-center gap-1.5"><div className="h-2 w-2 bg-rose-400 rounded-full"></div><span>Tardy Arrivals</span></div>
                  </div>
                  <span>Standard 5-day cycle</span>
                </div>
              </div>

            </div>

            {/* PUNCTUALITY RANKINGS TABLE */}
            <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-sm">
              <h3 className="text-sm font-semibold text-slate-800 mb-4">Academy Punctuality & Dedication Rankings</h3>
              <div className="overflow-x-auto border border-slate-100 rounded-xl">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 font-mono text-slate-400 uppercase text-[10px]">
                    <tr>
                      <th className="p-3">Rank</th>
                      <th className="p-3">Staff Name</th>
                      <th className="p-3">Department</th>
                      <th className="p-3 text-center">Logs Recorded</th>
                      <th className="p-3 text-center">Tardiness Count</th>
                      <th className="p-3 text-right">Punctuality Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rankings.slice(0, 5).map((rank, i) => (
                      <tr key={rank.id} className="hover:bg-slate-50/40">
                        <td className="p-3 font-black text-slate-800">#{i + 1}</td>
                        <td className="p-3 font-bold text-slate-800">{rank.name} <span className="font-mono text-[10px] font-normal text-slate-400 ml-1">({rank.staffId})</span></td>
                        <td className="p-3 font-mono">{rank.department}</td>
                        <td className="p-3 text-center font-mono">{rank.totalDays} Days</td>
                        <td className="p-3 text-center font-mono text-amber-600 font-bold">{rank.lateCount}</td>
                        <td className="p-3 text-right">
                          <span className={`font-bold px-2.5 py-0.5 rounded-full text-[10px] ${rank.punctualityRate >= 90 ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                            {rank.punctualityRate}% Match
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* 2. BIOMETRIC RADAR GEOFENCE TRACKER (ADMIN ONLY) */}
        {currentTab === "map" && user.role !== "STAFF" && policy && (
          <GeofenceMap 
            plots={logs} 
            geofenceLat={policy.geofenceLat} 
            geofenceLng={policy.geofenceLng} 
            geofenceRadiusMeters={policy.geofenceRadiusMeters} 
            onRefresh={syncDatabasePayload}
          />
        )}

        {/* 3. HISTORICAL ATTENDANCE LOGS (ALL ROLES) */}
        {currentTab === "logs" && (
          <AttendanceTable 
            logs={logs} 
            departments={departments} 
            onExport={handleExportAttendanceCSV}
            onFilterChange={({ search, departmentId, status, startDate, endDate }) => {
              // API proxies queries natively: we can fetch filtered data or execute client-side filter
              const headers = { "Authorization": `Bearer ${token}` };
              const params = new URLSearchParams({ search, departmentId, status, startDate, endDate }).toString();
              fetch(`/api/attendance/all?${params}`, { headers })
                .then(r => r.json())
                .then(d => setLogs(d));
            }}
            isStaffOnlyView={user.role === "STAFF"}
          />
        )}

        {/* 4. STAFF DIRECTORY CARD (ADMIN ONLY) */}
        {currentTab === "staff" && user.role !== "STAFF" && (
          <StaffProfiles 
            staffList={staffList} 
            departments={departments} 
            onAddStaff={handleAddStaffAdmin} 
            onUpdateStaff={handleUpdateStaffAdmin} 
            onDeleteStaff={handleDeleteStaffAdmin} 
            onResetPassword={handleResetPasswordAdmin}
          />
        )}

        {/* 5. AUDIT TRAILS CARD (ADMIN ONLY) */}
        {currentTab === "audit" && user.role !== "STAFF" && (
          <AuditLogTrail logs={auditLogs} onRefresh={syncDatabasePayload} />
        )}

        {/* 6. POLICY CONFIGURATIONS (SUPER/SCHOOL ADMIN ONLY) */}
        {currentTab === "settings" && (user.role === "SUPER_ADMIN" || user.role === "SCHOOL_ADMIN") && policy && schoolSettings && (
          <AdminControls 
            policy={policy} 
            settings={schoolSettings} 
            departments={departments} 
            onUpdatePolicy={handleUpdatePolicy} 
            onUpdateSchoolSettings={handleUpdateSchoolSettings} 
            onCreateDepartment={handleCreateDepartment}
            onDeleteDepartment={handleDeleteDepartment}
          />
        )}

        {/* ==================== STAFF ONLY VIEWS ==================== */}

        {/* 7. STAFF ONLY: BIOMETRIC GATE CAMERA CHECK-IN/OUT */}
        {currentTab === "biometric-gate" && user.role === "STAFF" && policy && (
          <div className="space-y-6">
            
            {/* Status Panel Banner */}
            <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-5 relative overflow-hidden" id="staff-attendance-summary-card">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-50/20 to-transparent pointer-events-none"></div>
              
              <div className="flex items-center gap-4 text-center md:text-left flex-col md:flex-row">
                <div className="h-14 w-14 bg-blue-100 border border-blue-200 rounded-2xl flex items-center justify-center text-blue-600 text-lg font-black">
                  {user.name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-800">Hello, {user.name}</h3>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">WORKER ID: {user.staffId} • {user.position || "Staff associate"}</p>
                  
                  {/* Today status indicator string */}
                  <div className="mt-2.5 flex flex-wrap gap-2 justify-center md:justify-start">
                    {todayRecord?.checkInTime ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-800 text-[11px] font-bold rounded-lg border border-emerald-100">
                        <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
                        Checked In: {new Date(todayRecord.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({todayRecord.checkInStatus})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-50 text-rose-800 text-[11px] font-bold rounded-lg border border-rose-100">
                        <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                        Awaiting Morning Check-In
                      </span>
                    )}

                    {todayRecord?.checkOutTime && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 text-indigo-800 text-[11px] font-bold rounded-lg border border-indigo-100">
                        <CheckCircle className="h-3.5 w-3.5 text-indigo-600" />
                        Checked Out: {new Date(todayRecord.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Personal Statistics summary meters */}
              <div className="grid grid-cols-3 gap-5 text-center font-mono border-t md:border-t-0 border-slate-100 pt-4 md:pt-0 w-full md:w-auto shrink-0">
                <div>
                  <p className="text-lg font-black text-slate-800">{getStaffStats().totalDays}</p>
                  <p className="text-[10px] text-slate-400 font-semibold font-sans">Days Present</p>
                </div>
                <div>
                  <p className="text-lg font-black text-blue-600">{getStaffStats().punctualityPercent}%</p>
                  <p className="text-[10px] text-slate-400 font-semibold font-sans">Punctual Rate</p>
                </div>
                <div>
                  <p className="text-lg font-black text-amber-500">{getStaffStats().streak}</p>
                  <p className="text-[10px] text-slate-400 font-semibold font-sans">Active Streak</p>
                </div>
              </div>
            </div>

            {/* Attendance verification execution stage */}
            {!scannerAction ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="attendance-execution-triggers">
                
                {/* CHECK-IN CARD BLOCK */}
                <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-4 flex flex-col justify-between hover:shadow-md transition">
                  <div className="space-y-2">
                    <div className="h-10 w-10 bg-emerald-100 text-emerald-700 rounded-xl flex items-center justify-center">
                      <UserCheck className="h-5 w-5" />
                    </div>
                    <h4 className="text-sm font-extrabold text-slate-800">Clock-In Biometric Verification</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">Submit your morning attendance. This will automatically record your reference coordinates, device metadata, liveness triggers, and verify against your database enrollment profile via Gemini.</p>
                  </div>

                  <button
                    disabled={!!todayRecord?.checkInTime}
                    onClick={() => { setScannerAction("IN"); setScannerError(null); }}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition disabled:opacity-45 disabled:pointer-events-none shadow-lg shadow-emerald-500/10 flex items-center justify-center gap-2"
                  >
                    <Compass className="h-4 w-4 animate-spin-slow" />
                    Verify & Check-In
                  </button>
                </div>

                {/* CHECK-OUT CARD BLOCK */}
                <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-4 flex flex-col justify-between hover:shadow-md transition">
                  <div className="space-y-2">
                    <div className="h-10 w-10 bg-indigo-100 text-indigo-700 rounded-xl flex items-center justify-center">
                      <LogOut className="h-5 w-5" />
                    </div>
                    <h4 className="text-sm font-extrabold text-slate-800">Clock-Out Biometric Gate</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">Sign off from the academic campus. Calculates total work duration, geofence radius coordinates, browser metadata, and registers liveness biometrics to secure overtime or early leave logs.</p>
                  </div>

                  <button
                    disabled={!todayRecord?.checkInTime || !!todayRecord?.checkOutTime}
                    onClick={() => { setScannerAction("OUT"); setScannerError(null); }}
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition disabled:opacity-45 disabled:pointer-events-none shadow-lg shadow-indigo-500/10 flex items-center justify-center gap-2"
                  >
                    <LogOut className="h-4 w-4" />
                    Verify & Check-Out
                  </button>
                </div>

              </div>
            ) : (
              /* ACTIVE CAM SCANNER GATE STAGE */
              <div className="max-w-2xl mx-auto space-y-4 animate-slide-up">
                <div className="flex items-center justify-between px-2.5">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                    GATE WORKFLOW: {scannerAction === "IN" ? "CAMPUS CHECK-IN CHECK" : "CAMPUS CHECK-OUT CHECK"}
                  </h4>
                  <button 
                    onClick={() => setScannerAction(null)} 
                    className="text-xs text-slate-500 hover:text-slate-800 font-bold"
                  >
                    Cancel Portal
                  </button>
                </div>

                <BiometricScanner 
                  onCapture={handleBiometricCapture}
                  isLoading={scannerLoading}
                  error={scannerError}
                  buttonText={scannerAction === "IN" ? "Perform Liveness & Check-In" : "Perform Liveness & Check-Out"}
                />
              </div>
            )}
          </div>
        )}

        {/* 8. STAFF ONLY: PERSONAL ALERTS NOTIFICATIONS */}
        {currentTab === "notifications" && user.role === "STAFF" && (
          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-800">My System Alerts & Notifications</h3>
              <p className="text-xs text-slate-400">View real-time records logs alerts, lateness notices and school compliance notices</p>
            </div>

            <div className="divide-y divide-slate-100">
              {notifications.length > 0 ? (
                notifications.map((n) => (
                  <div key={n.id} className={`py-4 flex items-start gap-4 text-xs transition duration-150 ${!n.isRead ? "bg-blue-500/5 px-2 rounded-xl" : ""}`}>
                    <div className={`p-2 rounded-lg shrink-0 ${
                      n.type === "SUCCESS" ? "bg-emerald-50 text-emerald-600" :
                      n.type === "WARNING" ? "bg-amber-50 text-amber-600" : "bg-blue-50 text-blue-600"
                    }`}>
                      <Bell className="h-4.5 w-4.5" />
                    </div>
                    
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <p className="font-bold text-slate-800">{n.title}</p>
                        <span className="font-mono text-[10px] text-slate-400">{new Date(n.createdAt).toLocaleTimeString()}</span>
                      </div>
                      <p className="text-slate-600 leading-relaxed">{n.message}</p>
                      
                      {!n.isRead && (
                        <button
                          onClick={() => handleMarkNotificationRead(n.id)}
                          className="mt-1.5 text-[10px] text-blue-600 hover:underline font-semibold cursor-pointer"
                        >
                          Dismiss as Read
                        </button>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-16 text-center text-slate-400">
                  <Bell className="h-10 w-10 text-slate-300 mx-auto mb-2 animate-bounce" />
                  <p className="text-sm font-semibold text-slate-500">All Reminders Clear</p>
                  <p className="text-xs text-slate-400">Your school compliance and biometrics notifications mailbox is empty.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 9. STAFF ONLY: PERSONAL AVATAR/PROFILE CARD */}
        {currentTab === "profile" && user.role === "STAFF" && (
          <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm max-w-xl mx-auto space-y-6">
            <div className="flex flex-col items-center text-center space-y-3">
              <img 
                src={user.avatarUrl || "https://api.dicebear.com/7.x/adventurer/svg"} 
                alt="avatar" 
                className="h-24 w-24 rounded-full border-2 border-blue-500 bg-slate-50"
                referrerPolicy="no-referrer"
              />
              <div>
                <h3 className="text-lg font-extrabold text-slate-800">{user.name}</h3>
                <p className="text-xs text-slate-400 font-mono">STAFF ID: {user.staffId}</p>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase font-mono">Designation Position</p>
                  <p className="text-slate-700 font-semibold mt-1">{user.position || "Staff Lecturer"}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase font-mono">Date of Enrolment</p>
                  <p className="text-slate-700 font-semibold mt-1">{new Date(user.employmentDate).toLocaleDateString()}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase font-mono">Email Address</p>
                  <p className="text-slate-700 font-semibold mt-1">{user.email}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase font-mono">Contact Phone</p>
                  <p className="text-slate-700 font-semibold mt-1">{user.phone || "-"}</p>
                </div>
              </div>

              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase font-mono">Biometric References Hash</p>
                <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 mt-1 flex items-center justify-between font-mono text-[10px] text-slate-500">
                  <span className="truncate max-w-[280px]" title={user.enrolledFace}>{user.enrolledFace || "No baseline face registered."}</span>
                  <span className="text-emerald-600 font-bold font-sans">ENROLLED</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 10. STAFF ONLY: PERSONAL SECURITY CREDENTIALS RESET */}
        {currentTab === "password-reset" && (
          <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm max-w-md mx-auto" id="personal-password-reset-module">
            <h3 className="text-sm font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <LockKeyhole className="h-5 w-5 text-blue-600" />
              Security Password Modification
            </h3>

            {passError && <p className="text-xs text-rose-500 mb-3 font-semibold">{passError}</p>}
            {passSuccess && <p className="text-xs text-emerald-600 mb-3 font-semibold">{passSuccess}</p>}

            <form onSubmit={handlePersonalPasswordChange} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Current Account Passcode</label>
                <input
                  type="password"
                  required
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-slate-50 text-xs text-slate-700 p-2.5 border border-slate-200 rounded-lg focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">New Security Passcode</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-slate-50 text-xs text-slate-700 p-2.5 border border-slate-200 rounded-lg focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition shadow-md shadow-blue-500/10"
              >
                Change System Passcode
              </button>
            </form>
          </div>
        )}

        {/* Institutional copyright footer */}
        <footer className="text-center text-[10px] font-mono text-slate-400 pt-6 border-t border-slate-200/50 mt-12 pb-6">
          IAOVA Attendance System v2.10.4 • Authorized School Operations Ledger Node • Secure Cloud Core
        </footer>

      </main>
      </div>

      {/* Footer Status Bar */}
      <footer className="h-8 bg-white border-t border-slate-200 px-6 flex items-center justify-between text-[10px] text-slate-500 font-medium shrink-0">
        <div className="flex gap-4">
          <span>Enterprise Version 2.10.4</span>
          <span className="text-slate-300">|</span>
          <span className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div> Real-time Node Sync</span>
        </div>
        <div>© 2026 IAOVA Attendance & Workforce Management Systems</div>
      </footer>
    </div>
  );
}
