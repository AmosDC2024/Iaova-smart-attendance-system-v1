export type Role = "SUPER_ADMIN" | "SCHOOL_ADMIN" | "HR_OFFICER" | "STAFF";
export type AccountStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED";
export type AttendanceStatus = "EARLY" | "ON_TIME" | "LATE" | "VERY_LATE" | "ABSENT";

export interface User {
  id: string;
  staffId: string;
  name: string;
  email: string;
  phone?: string;
  departmentId?: string;
  position?: string;
  employmentDate: string;
  status: AccountStatus;
  role: Role;
  avatarUrl?: string;
  enrolledFace?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  createdAt: string;
}

export interface Attendance {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  checkInTime?: string;
  checkOutTime?: string;
  checkInCoords?: string;
  checkOutCoords?: string;
  checkInStatus?: AttendanceStatus;
  checkOutStatus?: string; // "NORMAL", "OVERTIME", "EARLY_LEAVE"
  totalHours?: number;
  verificationFace: boolean;
  verificationGPS: boolean;
  device?: string;
  browser?: string;
  notes?: string;
  createdAt: string;
  
  // Enriched fields from API
  staffName?: string;
  staffId?: string;
  departmentName?: string;
  departmentCode?: string;
  avatarUrl?: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: "SUCCESS" | "WARNING" | "ALERT" | "INFO";
  isRead: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  userId?: string;
  userName?: string;
  userStaffId?: string;
  userRole?: string;
  action: string;
  details: string;
  ip?: string;
  device?: string;
  browser?: string;
  timestamp: string;
}

export interface AttendancePolicy {
  id: string;
  name: string;
  gracePeriodMinutes: number;
  geofenceLat: number;
  geofenceLng: number;
  geofenceRadiusMeters: number;
  workStartHour: string;
  workEndHour: string;
  requireFaceVerification: boolean;
  requireGPSVerification: boolean;
  requireLiveness: boolean;
  updatedAt: string;
}

export interface SchoolSetting {
  id: string;
  name: string;
  address: string;
  website: string;
  email: string;
  phone: string;
  updatedAt: string;
}

export interface DashboardSummary {
  totalStaff: number;
  activeStaff: number;
  presentToday: number;
  absentToday: number;
  lateToday: number;
  checkedOut: number;
  pendingCheckOuts: number;
}

export interface ChartTrendDay {
  date: string;
  day: string;
  present: number;
  late: number;
  onTime: number;
}

export interface ChartDeptPerf {
  name: string;
  code: string;
  staffCount: number;
  attendanceRate: number;
  punctualityRate: number;
}

export interface DashboardCharts {
  weeklyTrends: ChartTrendDay[];
  departmentPerf: ChartDeptPerf[];
  distribution: {
    early: number;
    onTime: number;
    late: number;
    veryLate: number;
  };
}

export interface PunctualityRanking {
  id: string;
  name: string;
  staffId: string;
  department: string;
  totalDays: number;
  lateCount: number;
  punctualityRate: number;
}
