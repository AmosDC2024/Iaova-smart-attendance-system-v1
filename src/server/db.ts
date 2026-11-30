import fs from "fs";
import path from "path";
import crypto from "crypto";

// Ensure the data directory exists
const DATA_DIR = path.join(process.cwd(), "data");
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_FILE = path.join(DATA_DIR, "database.json");

// Core Types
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
  passwordHash: string;
  passwordSalt: string;
  enrolledFace?: string; // base64 face enrollment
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
  checkInCoords?: string; // "lat,lng"
  checkOutCoords?: string; // "lat,lng"
  checkInStatus?: AttendanceStatus;
  checkOutStatus?: string; // "NORMAL", "OVERTIME", "EARLY_LEAVE"
  totalHours?: number;
  verificationFace: boolean;
  verificationGPS: boolean;
  device?: string;
  browser?: string;
  notes?: string;
  createdAt: string;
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
  action: string;
  details: string;
  ip?: string;
  device?: string;
  browser?: string;
  timestamp: string;
}

export interface LoginHistory {
  id: string;
  userId: string;
  status: string; // "SUCCESS", "FAILED_PASSWORD", "FAILED_ROLE", "SUSPENDED"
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

interface DatabaseSchema {
  users: User[];
  departments: Department[];
  attendance: Attendance[];
  notifications: Notification[];
  auditLogs: AuditLog[];
  loginHistory: LoginHistory[];
  policy: AttendancePolicy;
  settings: SchoolSetting;
}

// Custom security helpers (pure node crypto - no heavy native compilation needed!)
export function hashPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
  return { hash, salt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  const checkHash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
  return hash === checkHash;
}

// Token signer using HS256 algorithm with standard node crypto
const JWT_SECRET = process.env.JWT_SECRET || "iaova-super-secret-key-321-789";

export function createToken(payload: object, expiresInMinutes = 60 * 24): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + expiresInMinutes * 60;
  const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString("base64url");
  const signatureInput = `${header}.${body}`;
  const signature = crypto.createHmac("sha256", JWT_SECRET).update(signatureInput).digest("base64url");
  return `${signatureInput}.${signature}`;
}

export function verifyToken(token: string): any {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [header, body, signature] = parts;
    const signatureInput = `${header}.${body}`;
    const checkSignature = crypto.createHmac("sha256", JWT_SECRET).update(signatureInput).digest("base64url");
    if (signature !== checkSignature) return null;
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (payload.exp && Date.now() / 1000 > payload.exp) return null; // expired
    return payload;
  } catch (e) {
    return null;
  }
}

// Base database layout and seeding
const DEFAULT_DEPARTMENTS: Department[] = [
  { id: "dept-1", name: "Science & Technology", code: "SCT", createdAt: new Date().toISOString() },
  { id: "dept-2", name: "Languages & Humanities", code: "LHU", createdAt: new Date().toISOString() },
  { id: "dept-3", name: "Mathematics", code: "MTH", createdAt: new Date().toISOString() },
  { id: "dept-4", name: "Arts & Culture", code: "ATC", createdAt: new Date().toISOString() },
  { id: "dept-5", name: "Administration", code: "ADM", createdAt: new Date().toISOString() },
];

const DEFAULT_POLICY: AttendancePolicy = {
  id: "policy-default",
  name: "IAOVA Default Campus Policy",
  gracePeriodMinutes: 15,
  geofenceLat: 6.5244, // Default Lagos (Nigeria) coordinates or user-set school lat
  geofenceLng: 3.3792,
  geofenceRadiusMeters: 150.0, // Strict geofence check
  workStartHour: "08:00",
  workEndHour: "17:00",
  requireFaceVerification: true,
  requireGPSVerification: true,
  requireLiveness: true,
  updatedAt: new Date().toISOString(),
};

const DEFAULT_SETTINGS: SchoolSetting = {
  id: "setting-default",
  name: "IAOVA International Academy",
  address: "101 Education Avenue, Lagos, Nigeria",
  website: "https://iaova.edu",
  email: "administration@iaova.edu",
  phone: "+234 (1) 456-7890",
  updatedAt: new Date().toISOString(),
};

// Initial database schema
const defaultDatabase: DatabaseSchema = {
  users: [],
  departments: DEFAULT_DEPARTMENTS,
  attendance: [],
  notifications: [],
  auditLogs: [],
  loginHistory: [],
  policy: DEFAULT_POLICY,
  settings: DEFAULT_SETTINGS,
};

// Singleton Database manager
class DatabaseManager {
  private data: DatabaseSchema = defaultDatabase;

  constructor() {
    this.load();
  }

  private load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const fileContent = fs.readFileSync(DB_FILE, "utf-8");
        this.data = JSON.parse(fileContent);
      } else {
        this.data = defaultDatabase;
        this.seedInitialData();
        this.save();
      }
    } catch (error) {
      console.error("Failed to load database. Reinitializing defaults.", error);
      this.data = defaultDatabase;
      this.seedInitialData();
      this.save();
    }
  }

  private save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), "utf-8");
    } catch (error) {
      console.error("Failed to save database to disk.", error);
    }
  }

  private seedInitialData() {
    console.log("Seeding initial users to workforce database...");
    
    // Seed default administrative and staff members with salted hashes
    const usersToSeed = [
      {
        id: "user-superadmin",
        staffId: "IAOVA-001",
        name: "Director Osia",
        email: "director@iaova.edu",
        phone: "+234 (0) 801-234-5678",
        departmentId: "dept-5",
        position: "Executive Director",
        role: "SUPER_ADMIN" as Role,
        password: "password123",
      },
      {
        id: "user-schooladmin",
        staffId: "IAOVA-101",
        name: "Dr. Sarah Jenkins",
        email: "admin@iaova.edu",
        phone: "+234 (0) 802-345-6789",
        departmentId: "dept-5",
        position: "Principal Academic Officer",
        role: "SCHOOL_ADMIN" as Role,
        password: "password123",
      },
      {
        id: "user-hr",
        staffId: "IAOVA-102",
        name: "Marcus Vance",
        email: "m.vance@iaova.edu",
        phone: "+234 (0) 803-456-7890",
        departmentId: "dept-1",
        position: "HR & Recruitment Lead",
        role: "HR_OFFICER" as Role,
        password: "password123",
      },
      {
        id: "user-staff1",
        staffId: "IAOVA-201",
        name: "Clara Hughes",
        email: "c.hughes@iaova.edu",
        phone: "+234 (0) 804-567-8901",
        departmentId: "dept-2",
        position: "Head of Languages",
        role: "STAFF" as Role,
        password: "password123",
      },
      {
        id: "user-staff2",
        staffId: "IAOVA-202",
        name: "David Miller",
        email: "d.miller@iaova.edu",
        phone: "+234 (0) 805-678-9012",
        departmentId: "dept-3",
        position: "Mathematics Lecturer",
        role: "STAFF" as Role,
        password: "password123",
      }
    ];

    usersToSeed.forEach((u) => {
      const { hash, salt } = hashPassword(u.password);
      this.data.users.push({
        id: u.id,
        staffId: u.staffId,
        name: u.name,
        email: u.email,
        phone: u.phone,
        departmentId: u.departmentId,
        position: u.position,
        employmentDate: new Date().toISOString(),
        status: "ACTIVE",
        role: u.role,
        avatarUrl: `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(u.name)}`,
        passwordHash: hash,
        passwordSalt: salt,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    });

    // Seed some mock historical attendance for the last 5 days
    console.log("Seeding rich historical attendance and audit logs...");
    const users = ["user-staff1", "user-staff2", "user-hr"];
    const now = new Date();
    
    for (let i = 5; i >= 1; i--) {
      const pastDate = new Date(now);
      pastDate.setDate(now.getDate() - i);
      const dateString = pastDate.toISOString().split("T")[0];

      users.forEach((userId) => {
        const uObj = this.data.users.find(u => u.id === userId);
        const name = uObj ? uObj.name : "Staff";
        // early checkin
        const checkInHour = 7 + Math.floor(Math.random() * 2); // 7am or 8am
        const checkInMin = Math.floor(Math.random() * 60);
        const checkInTime = new Date(pastDate);
        checkInTime.setHours(checkInHour, checkInMin, 0);

        const checkOutTime = new Date(pastDate);
        checkOutTime.setHours(17, Math.floor(Math.random() * 30), 0);

        // Status calculation based on 8:00 start + 15 min grace
        let status: AttendanceStatus = "ON_TIME";
        if (checkInHour === 8 && checkInMin > 15) {
          status = "LATE";
        } else if (checkInHour > 8) {
          status = "VERY_LATE";
        } else if (checkInHour < 8) {
          status = "EARLY";
        }

        const checkInCoords = `${DEFAULT_POLICY.geofenceLat + (Math.random() - 0.5) * 0.0005},${DEFAULT_POLICY.geofenceLng + (Math.random() - 0.5) * 0.0005}`;
        const checkOutCoords = `${DEFAULT_POLICY.geofenceLat + (Math.random() - 0.5) * 0.0004},${DEFAULT_POLICY.geofenceLng + (Math.random() - 0.5) * 0.0004}`;

        const diffHours = (checkOutTime.getTime() - checkInTime.getTime()) / (1000 * 60 * 60);

        this.data.attendance.push({
          id: `att-${userId}-${dateString}`,
          userId,
          date: dateString,
          checkInTime: checkInTime.toISOString(),
          checkOutTime: checkOutTime.toISOString(),
          checkInCoords,
          checkOutCoords,
          checkInStatus: status,
          checkOutStatus: "NORMAL",
          totalHours: Math.round(diffHours * 10) / 10,
          verificationFace: true,
          verificationGPS: true,
          device: "MacBook Pro",
          browser: "Chrome",
          notes: i % 4 === 0 ? "Approved remote work day" : "Regular school check-in",
          createdAt: checkInTime.toISOString(),
        });

        // Add corresponding audit logs
        this.data.auditLogs.push({
          id: `audit-${userId}-${dateString}-in`,
          userId,
          action: "CHECK_IN",
          details: `Staff member checked in on date ${dateString} at ${checkInHour}:${checkInMin}. Verified face and GPS coordinates.`,
          ip: "192.168.1.11",
          device: "MacBook Pro",
          browser: "Chrome",
          timestamp: checkInTime.toISOString(),
        });
      });
    }

    // Add some random audit log activity
    this.data.auditLogs.push({
      id: "audit-seed-1",
      userId: "user-superadmin",
      action: "POLICY_UPDATE",
      details: "Default attendance grace period changed to 15 minutes by Director Osia.",
      ip: "10.0.0.5",
      device: "Admin Panel Client",
      browser: "Firefox",
      timestamp: new Date().toISOString(),
    });
  }

  // Getters
  getUsers(): User[] { return this.data.users; }
  getDepartments(): Department[] { return this.data.departments; }
  getAttendance(): Attendance[] { return this.data.attendance; }
  getNotifications(): Notification[] { return this.data.notifications; }
  getAuditLogs(): AuditLog[] { return this.data.auditLogs; }
  getLoginHistory(): LoginHistory[] { return this.data.loginHistory; }
  getPolicy(): AttendancePolicy { return this.data.policy; }
  getSettings(): SchoolSetting { return this.data.settings; }

  // Setters and DB mutations (saves instantly to JSON)
  addUser(user: User) {
    this.data.users.push(user);
    this.save();
  }

  updateUser(userId: string, updates: Partial<User>) {
    this.data.users = this.data.users.map((u) => {
      if (u.id === userId) {
        return { ...u, ...updates, updatedAt: new Date().toISOString() };
      }
      return u;
    });
    this.save();
  }

  deleteUser(userId: string) {
    this.data.users = this.data.users.filter((u) => u.id !== userId);
    this.data.attendance = this.data.attendance.filter((a) => a.userId !== userId);
    this.save();
  }

  addDepartment(dept: Department) {
    this.data.departments.push(dept);
    this.save();
  }

  deleteDepartment(id: string) {
    this.data.departments = this.data.departments.filter(d => d.id !== id);
    this.save();
  }

  saveAttendance(record: Attendance) {
    const idx = this.data.attendance.findIndex((a) => a.userId === record.userId && a.date === record.date);
    if (idx !== -1) {
      this.data.attendance[idx] = { ...this.data.attendance[idx], ...record };
    } else {
      this.data.attendance.push(record);
    }
    this.save();
  }

  addNotification(notif: Notification) {
    this.data.notifications.push(notif);
    this.save();
  }

  markNotificationRead(id: string) {
    this.data.notifications = this.data.notifications.map(n => n.id === id ? { ...n, isRead: true } : n);
    this.save();
  }

  addAuditLog(log: Omit<AuditLog, "id" | "timestamp">) {
    const newLog: AuditLog = {
      ...log,
      id: "log-" + crypto.randomUUID(),
      timestamp: new Date().toISOString(),
    };
    this.data.auditLogs.unshift(newLog); // newer first
    this.save();
  }

  addLoginHistory(history: Omit<LoginHistory, "id" | "timestamp">) {
    const newHist: LoginHistory = {
      ...history,
      id: "login-" + crypto.randomUUID(),
      timestamp: new Date().toISOString(),
    };
    this.data.loginHistory.unshift(newHist);
    this.save();
  }

  updatePolicy(updates: Partial<AttendancePolicy>) {
    this.data.policy = {
      ...this.data.policy,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.save();
  }

  updateSettings(updates: Partial<SchoolSetting>) {
    this.data.settings = {
      ...this.data.settings,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.save();
  }
}

export const db = new DatabaseManager();
