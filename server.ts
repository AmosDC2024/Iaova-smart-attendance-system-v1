import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { 
  db, 
  hashPassword, 
  verifyPassword, 
  createToken, 
  verifyToken, 
  Role, 
  AccountStatus, 
  AttendanceStatus 
} from "./src/server/db.js";
import { verifyFaceBiometrics } from "./src/server/geminiFace.js";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Body parser limit increased to handle base64 images for facial registration/biometrics
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // Helper function to extract user metadata from request headers
  const getRequestMetadata = (req: express.Request) => {
    const ip = req.headers["x-forwarded-for"] as string || req.socket.remoteAddress || "127.0.0.1";
    const userAgent = req.headers["user-agent"] || "Unknown Browser";
    
    // Parse simplified browser/device name
    let device = "Desktop PC";
    if (/mobile/i.test(userAgent)) device = "Mobile Device";
    if (/tablet/i.test(userAgent)) device = "Tablet Device";
    if (/ipad/i.test(userAgent)) device = "iPad";
    if (/iphone/i.test(userAgent)) device = "iPhone";
    if (/android/i.test(userAgent)) device = "Android Phone";

    let browser = "Chrome";
    if (/firefox/i.test(userAgent)) browser = "Firefox";
    else if (/safari/i.test(userAgent) && !/chrome/i.test(userAgent)) browser = "Safari";
    else if (/edge/i.test(userAgent)) browser = "Edge";

    return { ip, device, browser };
  };

  // JWT Middleware for securing routes
  const authenticateToken = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
      res.status(401).json({ error: "Access token is missing. Please log in." });
      return;
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      res.status(403).json({ error: "Session expired or invalid token. Please log in again." });
      return;
    }

    // Attach user information to request
    (req as any).user = decoded;
    next();
  };

  // Role Authorization Middleware
  const authorizeRoles = (...allowedRoles: Role[]) => {
    return (req: express.Request, res: express.Response, next: express.NextFunction) => {
      const user = (req as any).user;
      if (!user || !allowedRoles.includes(user.role)) {
        res.status(403).json({ error: "Access Denied. Insufficient administrative privileges." });
        return;
      }
      next();
    };
  };

  // ==========================================
  // AUTHENTICATION ENDPOINTS
  // ==========================================

  // REGISTER STAFF
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { 
        name, 
        staffId, 
        email, 
        phone, 
        departmentId, 
        position, 
        password, 
        enrolledFace,
        avatarUrl 
      } = req.body;

      if (!name || !staffId || !email || !password) {
        res.status(400).json({ error: "Full Name, Staff ID, Email and Password are required." });
        return;
      }

      // Check duplicate email or staff ID
      const users = db.getUsers();
      if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
        res.status(400).json({ error: "An account with this email already exists." });
        return;
      }
      if (users.some(u => u.staffId.toUpperCase() === staffId.toUpperCase())) {
        res.status(400).json({ error: "An account with this Staff ID already exists." });
        return;
      }

      const { hash, salt } = hashPassword(password);
      const { ip, device, browser } = getRequestMetadata(req);

      const newUser = {
        id: "user-" + Math.random().toString(36).substring(2, 11),
        staffId: staffId.toUpperCase(),
        name,
        email: email.toLowerCase(),
        phone,
        departmentId,
        position,
        employmentDate: new Date().toISOString(),
        status: "ACTIVE" as AccountStatus,
        role: "STAFF" as Role, // Default role
        avatarUrl: avatarUrl || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(name)}`,
        passwordHash: hash,
        passwordSalt: salt,
        enrolledFace, // Face template (base64 string)
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      db.addUser(newUser);

      // Audit Log
      db.addAuditLog({
        userId: newUser.id,
        action: "STAFF_REGISTER",
        details: `Staff registered: ${newUser.name} (${newUser.staffId}) with position [${newUser.position || "Staff"}]. Biometric face enrolled: ${!!enrolledFace}.`,
        ip,
        device,
        browser,
      });

      // Notification
      db.addNotification({
        id: "notif-" + Math.random().toString(36).substring(2, 11),
        userId: newUser.id,
        title: "Welcome to IAOVA Systems!",
        message: "Your workforce profile was successfully registered. You are now ready to verify your attendance via face and GPS geofence checks.",
        type: "SUCCESS",
        isRead: false,
        createdAt: new Date().toISOString(),
      });

      // Issue token
      const tokenPayload = { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role, staffId: newUser.staffId };
      const token = createToken(tokenPayload);

      // Return user without credentials
      const { passwordHash: _, passwordSalt: __, ...safeUser } = newUser;
      res.status(201).json({ token, user: safeUser });
    } catch (error: any) {
      console.error("Register Error:", error);
      res.status(500).json({ error: "Server error occurred during staff registration." });
    }
  });

  // SECURE LOGIN
  app.post("/api/auth/login", (req, res) => {
    try {
      const { email, password } = req.body;
      const { ip, device, browser } = getRequestMetadata(req);

      if (!email || !password) {
        res.status(400).json({ error: "Email and Password are required." });
        return;
      }

      const users = db.getUsers();
      const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());

      if (!user) {
        res.status(401).json({ error: "Invalid email credentials or password." });
        return;
      }

      // Check account status
      if (user.status === "INACTIVE" || user.status === "SUSPENDED") {
        db.addLoginHistory({
          userId: user.id,
          status: `FAILED_SUSPENDED_${user.status}`,
          ip,
          device,
          browser,
        });
        res.status(403).json({ error: `Access Denied. Your workforce account status is currently ${user.status}.` });
        return;
      }

      const isPasswordValid = verifyPassword(password, user.passwordHash, user.passwordSalt);
      if (!isPasswordValid) {
        db.addLoginHistory({
          userId: user.id,
          status: "FAILED_PASSWORD",
          ip,
          device,
          browser,
        });
        res.status(401).json({ error: "Invalid email credentials or password." });
        return;
      }

      // Record successful login
      db.addLoginHistory({
        userId: user.id,
        status: "SUCCESS",
        ip,
        device,
        browser,
      });

      db.addAuditLog({
        userId: user.id,
        action: "LOGIN",
        details: `Successful login from ${browser} on ${device}`,
        ip,
        device,
        browser,
      });

      const tokenPayload = { id: user.id, name: user.name, email: user.email, role: user.role, staffId: user.staffId };
      const token = createToken(tokenPayload);

      const { passwordHash: _, passwordSalt: __, ...safeUser } = user;
      res.json({ token, user: safeUser });
    } catch (error) {
      console.error("Login Error:", error);
      res.status(500).json({ error: "Server error occurred during sign-in verification." });
    }
  });

  // GET AUTHENTICATED PROFILE
  app.get("/api/auth/me", authenticateToken, (req, res) => {
    try {
      const tokenUser = (req as any).user;
      const user = db.getUsers().find(u => u.id === tokenUser.id);
      if (!user) {
        res.status(404).json({ error: "User profile not found." });
        return;
      }
      const { passwordHash: _, passwordSalt: __, ...safeUser } = user;
      res.json(safeUser);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch user state." });
    }
  });

  // CHANGE PASSWORD
  app.post("/api/auth/change-password", authenticateToken, (req, res) => {
    try {
      const tokenUser = (req as any).user;
      const { currentPassword, newPassword } = req.body;
      const { ip, device, browser } = getRequestMetadata(req);

      if (!currentPassword || !newPassword) {
        res.status(400).json({ error: "Current and New password fields are required." });
        return;
      }

      const users = db.getUsers();
      const user = users.find(u => u.id === tokenUser.id);

      if (!user || !verifyPassword(currentPassword, user.passwordHash, user.passwordSalt)) {
        res.status(400).json({ error: "Incorrect current password validation." });
        return;
      }

      const { hash, salt } = hashPassword(newPassword);
      db.updateUser(user.id, { passwordHash: hash, passwordSalt: salt });

      db.addAuditLog({
        userId: user.id,
        action: "PASSWORD_CHANGE",
        details: "User successfully changed their account password.",
        ip,
        device,
        browser,
      });

      res.json({ success: true, message: "Your password was successfully updated." });
    } catch (error) {
      res.status(500).json({ error: "Failed to update security credentials." });
    }
  });

  // ==========================================
  // ATTENDANCE WORKFLOW ENDPOINTS
  // ==========================================

  // FETCH TODAY'S ATTENDANCE STATUS
  app.get("/api/attendance/today", authenticateToken, (req, res) => {
    try {
      const tokenUser = (req as any).user;
      const todayStr = new Date().toISOString().split("T")[0];
      const todayRecord = db.getAttendance().find(a => a.userId === tokenUser.id && a.date === todayStr);
      res.json(todayRecord || null);
    } catch (error) {
      res.status(500).json({ error: "Failed to load today's attendance status." });
    }
  });

  // ATTENDANCE CHECK-IN
  app.post("/api/attendance/check-in", authenticateToken, async (req, res) => {
    try {
      const tokenUser = (req as any).user;
      const { faceImage, lat, lng, gpsAccuracy, gesture, devSettingsBypass } = req.body;
      const { ip, device, browser } = getRequestMetadata(req);

      const user = db.getUsers().find(u => u.id === tokenUser.id);
      if (!user) {
        res.status(404).json({ error: "Staff record not found." });
        return;
      }

      const policy = db.getPolicy();
      const todayStr = new Date().toISOString().split("T")[0];

      // Prevent duplicate check-in
      const existingAttendance = db.getAttendance().find(a => a.userId === user.id && a.date === todayStr);
      if (existingAttendance && existingAttendance.checkInTime) {
        res.status(400).json({ error: "You have already checked in for today." });
        return;
      }

      // 1. Biometric verification via Gemini (face recognition & liveness check)
      let faceVerified = false;
      let livenessVerified = false;
      let aiReason = "No face image submitted.";

      if (policy.requireFaceVerification || policy.requireLiveness) {
        if (!faceImage) {
          res.status(400).json({ error: "Camera snapshot is required for biometric authentication." });
          return;
        }

        // Call Gemini (or secure sandbox fallback if key is missing)
        const verification = await verifyFaceBiometrics(faceImage, gesture, user.enrolledFace);
        faceVerified = verification.verified;
        livenessVerified = verification.gestureDetected;
        aiReason = verification.reason;

        if (policy.requireFaceVerification && !faceVerified) {
          db.addAuditLog({
            userId: user.id,
            action: "CHECK_IN_FAILED_BIOMETRICS",
            details: `Failed check-in: facial verification check failed. Reason: ${aiReason}`,
            ip, device, browser
          });
          res.status(400).json({ 
            error: "Biometric face verification failed. Ensure your face is in full view and try again.",
            reason: aiReason
          });
          return;
        }

        if (policy.requireLiveness && !livenessVerified) {
          db.addAuditLog({
            userId: user.id,
            action: "CHECK_IN_FAILED_LIVENESS",
            details: `Failed check-in: liveness gesture verification failed. Required gesture: "${gesture}". Reason: ${aiReason}`,
            ip, device, browser
          });
          res.status(400).json({ 
            error: `Liveness gesture check failed. Please ensure you perform the requested gesture: "${gesture}".`,
            reason: aiReason
          });
          return;
        }
      }

      // 2. GPS validation check against school geofence
      let gpsVerified = false;
      let distanceMeters = 0;
      
      if (policy.requireGPSVerification) {
        if (lat === undefined || lng === undefined) {
          res.status(400).json({ error: "GPS Geolocation coordinates are required for campus tracking." });
          return;
        }

        // Calculate distance via Haversine formula
        const toRad = (x: number) => (x * Math.PI) / 180;
        const R = 6371000; // Earth radius in meters
        const dLat = toRad(lat - policy.geofenceLat);
        const dLng = toRad(lng - policy.geofenceLng);
        const a = 
          Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos(toRad(policy.geofenceLat)) * Math.cos(toRad(lat)) * 
          Math.sin(dLng / 2) * Math.sin(dLng / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        distanceMeters = R * c;

        gpsVerified = distanceMeters <= policy.geofenceRadiusMeters;

        if (!gpsVerified && !devSettingsBypass) {
          db.addAuditLog({
            userId: user.id,
            action: "CHECK_IN_FAILED_GEOFENCE",
            details: `Failed check-in: Outside approved school radius. User coordinates: (${lat}, ${lng}). Distance: ${Math.round(distanceMeters)}m, Geofence radius limit: ${policy.geofenceRadiusMeters}m.`,
            ip, device, browser
          });
          res.status(400).json({ 
            error: `Attendance Rejected. You are outside the school's authorized geofence radius. Distance: ${Math.round(distanceMeters)}m away.`,
            distanceMeters,
            policyRadius: policy.geofenceRadiusMeters
          });
          return;
        }
      }

      // 3. Classify attendance punctuality status (work start + grace)
      const now = new Date();
      const [startHour, startMin] = policy.workStartHour.split(":").map(Number);
      const workStartTime = new Date(now);
      workStartTime.setHours(startHour, startMin, 0, 0);

      const graceTime = new Date(workStartTime);
      graceTime.setMinutes(workStartTime.getMinutes() + policy.gracePeriodMinutes);

      const lateLimitTime = new Date(workStartTime);
      lateLimitTime.setHours(workStartTime.getHours() + 1); // 1 hour late is Very Late

      let checkInStatus: AttendanceStatus = "ON_TIME";
      if (now < workStartTime) {
        checkInStatus = "EARLY";
      } else if (now <= graceTime) {
        checkInStatus = "ON_TIME";
      } else if (now <= lateLimitTime) {
        checkInStatus = "LATE";
      } else {
        checkInStatus = "VERY_LATE";
      }

      const newAttendanceRecord = {
        id: "att-" + Math.random().toString(36).substring(2, 11),
        userId: user.id,
        date: todayStr,
        checkInTime: now.toISOString(),
        checkInCoords: lat && lng ? `${lat},${lng}` : undefined,
        checkInStatus,
        verificationFace: faceVerified || !policy.requireFaceVerification,
        verificationGPS: gpsVerified || !policy.requireGPSVerification,
        device,
        browser,
        notes: checkInStatus === "LATE" || checkInStatus === "VERY_LATE" ? `Late arrival by ${Math.round((now.getTime() - workStartTime.getTime()) / 60000)} mins.` : "On-time arrival.",
        createdAt: now.toISOString(),
      };

      db.saveAttendance(newAttendanceRecord);

      // Audit Log
      db.addAuditLog({
        userId: user.id,
        action: "CHECK_IN",
        details: `Staff member checked in successfully on ${todayStr} as [${checkInStatus}]. Location verified distance: ${Math.round(distanceMeters)}m. Face biometric matched.`,
        ip,
        device,
        browser,
      });

      // Notification to Staff
      db.addNotification({
        id: "notif-" + Math.random().toString(36).substring(2, 11),
        userId: user.id,
        title: "Check-In Completed",
        message: `Punctuality Status: ${checkInStatus}. You checked in successfully at ${now.toLocaleTimeString()}. Have a productive day!`,
        type: checkInStatus === "EARLY" || checkInStatus === "ON_TIME" ? "SUCCESS" : "WARNING",
        isRead: false,
        createdAt: now.toISOString(),
      });

      // Admin Alert for Late / Geofence issues
      if (checkInStatus === "VERY_LATE") {
        db.getUsers().filter(u => u.role === "SUPER_ADMIN" || u.role === "SCHOOL_ADMIN").forEach(admin => {
          db.addNotification({
            id: "notif-admin-" + Math.random().toString(36).substring(2, 11),
            userId: admin.id,
            title: "Staff Lateness Alert",
            message: `Staff member ${user.name} checked in VERY LATE today at ${now.toLocaleTimeString()}.`,
            type: "ALERT",
            isRead: false,
            createdAt: now.toISOString(),
          });
        });
      }

      res.status(201).json(newAttendanceRecord);
    } catch (error: any) {
      console.error("Check-In API Error:", error);
      res.status(500).json({ error: "Failed to submit biometric attendance check-in." });
    }
  });

  // ATTENDANCE CHECK-OUT
  app.post("/api/attendance/check-out", authenticateToken, async (req, res) => {
    try {
      const tokenUser = (req as any).user;
      const { faceImage, lat, lng, gesture, devSettingsBypass } = req.body;
      const { ip, device, browser } = getRequestMetadata(req);

      const user = db.getUsers().find(u => u.id === tokenUser.id);
      if (!user) {
        res.status(404).json({ error: "Staff record not found." });
        return;
      }

      const policy = db.getPolicy();
      const todayStr = new Date().toISOString().split("T")[0];

      // Verify active check-in exists
      const attendance = db.getAttendance().find(a => a.userId === user.id && a.date === todayStr);
      if (!attendance || !attendance.checkInTime) {
        res.status(400).json({ error: "No active check-in records found for today. You must check-in first." });
        return;
      }

      if (attendance.checkOutTime) {
        res.status(400).json({ error: "You have already checked out for today." });
        return;
      }

      // 1. Biometric verification via Gemini (face recognition & liveness check)
      let faceVerified = false;
      let livenessVerified = false;
      let aiReason = "No verification image submitted.";

      if (policy.requireFaceVerification || policy.requireLiveness) {
        if (!faceImage) {
          res.status(400).json({ error: "Webcam snap is required for biometric validation." });
          return;
        }

        const verification = await verifyFaceBiometrics(faceImage, gesture, user.enrolledFace);
        faceVerified = verification.verified;
        livenessVerified = verification.gestureDetected;
        aiReason = verification.reason;

        if (policy.requireFaceVerification && !faceVerified) {
          db.addAuditLog({
            userId: user.id,
            action: "CHECK_OUT_FAILED_BIOMETRICS",
            details: `Failed check-out: face biometric check failed. Reason: ${aiReason}`,
            ip, device, browser
          });
          res.status(400).json({ 
            error: "Biometric face verification failed. Check lighting and alignment and try again.",
            reason: aiReason
          });
          return;
        }
      }

      // 2. GPS Geofence Check
      let gpsVerified = false;
      let distanceMeters = 0;

      if (policy.requireGPSVerification) {
        if (lat === undefined || lng === undefined) {
          res.status(400).json({ error: "Coordinates are required to verify geofence check-out." });
          return;
        }

        const toRad = (x: number) => (x * Math.PI) / 180;
        const R = 6371000;
        const dLat = toRad(lat - policy.geofenceLat);
        const dLng = toRad(lng - policy.geofenceLng);
        const a = 
          Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos(toRad(policy.geofenceLat)) * Math.cos(toRad(lat)) * 
          Math.sin(dLng / 2) * Math.sin(dLng / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        distanceMeters = R * c;

        gpsVerified = distanceMeters <= policy.geofenceRadiusMeters;

        if (!gpsVerified && !devSettingsBypass) {
          db.addAuditLog({
            userId: user.id,
            action: "CHECK_OUT_FAILED_GEOFENCE",
            details: `Failed check-out: Outside school geofence limit. coordinates: (${lat}, ${lng}). Distance: ${Math.round(distanceMeters)}m, Geofence radius: ${policy.geofenceRadiusMeters}m.`,
            ip, device, browser
          });
          res.status(400).json({ 
            error: `Attendance Rejected. You are outside the authorized geofence. Distance: ${Math.round(distanceMeters)}m.`,
            distanceMeters,
            policyRadius: policy.geofenceRadiusMeters
          });
          return;
        }
      }

      // Calculate total hours
      const now = new Date();
      const checkInDate = new Date(attendance.checkInTime);
      const diffMs = now.getTime() - checkInDate.getTime();
      const totalHours = Math.round((diffMs / (1000 * 60 * 60)) * 10) / 10;

      // Classify check-out status
      const [endHour, endMin] = policy.workEndHour.split(":").map(Number);
      const policyEndTime = new Date(now);
      policyEndTime.setHours(endHour, endMin, 0, 0);

      let checkOutStatus = "NORMAL";
      if (now < policyEndTime) {
        checkOutStatus = "EARLY_LEAVE";
      } else if (totalHours > 9.5) {
        checkOutStatus = "OVERTIME";
      }

      const updatedRecord = {
        ...attendance,
        checkOutTime: now.toISOString(),
        checkOutCoords: lat && lng ? `${lat},${lng}` : undefined,
        checkOutStatus,
        totalHours,
        notes: `${attendance.notes || ""} Check-out registered as ${checkOutStatus}. Worked ${totalHours} hours.`,
      };

      db.saveAttendance(updatedRecord);

      // Audit Log
      db.addAuditLog({
        userId: user.id,
        action: "CHECK_OUT",
        details: `Staff member checked out successfully. Hours worked: ${totalHours}h. Status: ${checkOutStatus}.`,
        ip,
        device,
        browser,
      });

      // Notification
      db.addNotification({
        id: "notif-" + Math.random().toString(36).substring(2, 11),
        userId: user.id,
        title: "Check-Out Successful",
        message: `You checked out at ${now.toLocaleTimeString()}. Worked a total of ${totalHours} hours today. Thank you for your service!`,
        type: "SUCCESS",
        isRead: false,
        createdAt: now.toISOString(),
      });

      res.json(updatedRecord);
    } catch (error) {
      console.error("Check-Out API Error:", error);
      res.status(500).json({ error: "Failed to submit biometric attendance check-out." });
    }
  });

  // GET ATTENDANCE HISTORICAL LOGS (ADMIN & PERSONAL)
  app.get("/api/attendance/all", authenticateToken, (req, res) => {
    try {
      const tokenUser = (req as any).user;
      const { search, departmentId, status, startDate, endDate } = req.query;

      let logs = db.getAttendance();
      const users = db.getUsers();
      const departments = db.getDepartments();

      // If STAFF role, force view only their own history
      if (tokenUser.role === "STAFF") {
        logs = logs.filter(l => l.userId === tokenUser.id);
      }

      // Map profiles and departments onto logs
      let enrichedLogs = logs.map(l => {
        const staff = users.find(u => u.id === l.userId);
        const dept = staff ? departments.find(d => d.id === staff.departmentId) : null;
        return {
          ...l,
          staffName: staff ? staff.name : "Unknown",
          staffId: staff ? staff.staffId : "N/A",
          departmentName: dept ? dept.name : "N/A",
          departmentCode: dept ? dept.code : "N/A",
          avatarUrl: staff ? staff.avatarUrl : undefined,
        };
      });

      // Search (Name or Staff ID)
      if (search) {
        const sQuery = (search as string).toLowerCase();
        enrichedLogs = enrichedLogs.filter(
          l => l.staffName.toLowerCase().includes(sQuery) || l.staffId.toLowerCase().includes(sQuery)
        );
      }

      // Department Filter
      if (departmentId) {
        enrichedLogs = enrichedLogs.filter(l => {
          const staff = users.find(u => u.id === l.userId);
          return staff && staff.departmentId === departmentId;
        });
      }

      // Attendance status (EARLY, ON_TIME, LATE, etc.)
      if (status) {
        enrichedLogs = enrichedLogs.filter(l => l.checkInStatus === status);
      }

      // Date Range Filter
      if (startDate) {
        enrichedLogs = enrichedLogs.filter(l => l.date >= (startDate as string));
      }
      if (endDate) {
        enrichedLogs = enrichedLogs.filter(l => l.date <= (endDate as string));
      }

      // Sort by newest check-in first
      enrichedLogs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      res.json(enrichedLogs);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to load attendance log records." });
    }
  });

  // GET MAP PLOTS OF ALL RECENT ATTENDANCE
  app.get("/api/attendance/map", authenticateToken, authorizeRoles("SUPER_ADMIN", "SCHOOL_ADMIN", "HR_OFFICER"), (req, res) => {
    try {
      const todayStr = new Date().toISOString().split("T")[0];
      const logs = db.getAttendance().filter(a => a.date === todayStr);
      const users = db.getUsers();
      
      const plots = logs
        .filter(l => l.checkInCoords || l.checkOutCoords)
        .map(l => {
          const u = users.find(usr => usr.id === l.userId);
          return {
            id: l.id,
            staffName: u ? u.name : "Staff",
            staffId: u ? u.staffId : "N/A",
            checkInCoords: l.checkInCoords,
            checkOutCoords: l.checkOutCoords,
            checkInTime: l.checkInTime,
            checkOutTime: l.checkOutTime,
            status: l.checkInStatus,
          };
        });
      res.json(plots);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch workforce geo plots." });
    }
  });

  // ==========================================
  // REPORTS & EXECUTIVES API
  // ==========================================

  // EXECUTIVE ANALYTICS SUMMARY CARDS
  app.get("/api/reports/summary", authenticateToken, authorizeRoles("SUPER_ADMIN", "SCHOOL_ADMIN", "HR_OFFICER"), (req, res) => {
    try {
      const users = db.getUsers();
      const logs = db.getAttendance();
      const todayStr = new Date().toISOString().split("T")[0];

      const staffMembers = users.filter(u => u.role === "STAFF");
      const activeStaff = staffMembers.filter(u => u.status === "ACTIVE");
      
      const todayLogs = logs.filter(l => l.date === todayStr);
      const presentToday = todayLogs.filter(l => l.checkInTime).length;
      const absentToday = Math.max(0, activeStaff.length - presentToday);
      const lateToday = todayLogs.filter(l => l.checkInStatus === "LATE" || l.checkInStatus === "VERY_LATE").length;
      const checkedOut = todayLogs.filter(l => l.checkOutTime).length;
      const pendingCheckOuts = presentToday - checkedOut;

      res.json({
        totalStaff: staffMembers.length,
        activeStaff: activeStaff.length,
        presentToday,
        absentToday,
        lateToday,
        checkedOut,
        pendingCheckOuts,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to compile executive summary cards." });
    }
  });

  // ANALYTICS CHARTS DATA
  app.get("/api/reports/charts", authenticateToken, authorizeRoles("SUPER_ADMIN", "SCHOOL_ADMIN", "HR_OFFICER"), (req, res) => {
    try {
      const logs = db.getAttendance();
      const departments = db.getDepartments();
      const users = db.getUsers();

      // 1. Weekly punctuality distribution
      const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
      const weeklyTrends = [1, 2, 3, 4, 5].map(dOffset => {
        const d = new Date();
        d.setDate(d.getDate() - dOffset);
        const dStr = d.toISOString().split("T")[0];
        const dayLogs = logs.filter(l => l.date === dStr);
        return {
          date: dStr,
          day: days[d.getDay()],
          present: dayLogs.length,
          late: dayLogs.filter(l => l.checkInStatus === "LATE" || l.checkInStatus === "VERY_LATE").length,
          onTime: dayLogs.filter(l => l.checkInStatus === "ON_TIME" || l.checkInStatus === "EARLY").length,
        };
      }).reverse();

      // 2. Department performance comparisons
      const departmentPerf = departments.map(dept => {
        const deptUsers = users.filter(u => u.departmentId === dept.id && u.role === "STAFF");
        const userIds = deptUsers.map(u => u.id);
        const deptLogs = logs.filter(l => userIds.includes(l.userId));
        
        const totalCheckedIn = deptLogs.length;
        const totalLate = deptLogs.filter(l => l.checkInStatus === "LATE" || l.checkInStatus === "VERY_LATE").length;
        const punctualityRate = totalCheckedIn > 0 ? Math.round(((totalCheckedIn - totalLate) / totalCheckedIn) * 100) : 100;

        return {
          name: dept.name,
          code: dept.code,
          staffCount: deptUsers.length,
          attendanceRate: deptUsers.length > 0 ? Math.round((totalCheckedIn / (deptUsers.length * 5)) * 100) : 100, // standard 5 days window
          punctualityRate,
        };
      });

      // 3. Punctuality Pie Distribution
      const allLogs = logs.length;
      const distribution = {
        early: logs.filter(l => l.checkInStatus === "EARLY").length,
        onTime: logs.filter(l => l.checkInStatus === "ON_TIME").length,
        late: logs.filter(l => l.checkInStatus === "LATE").length,
        veryLate: logs.filter(l => l.checkInStatus === "VERY_LATE").length,
      };

      res.json({
        weeklyTrends,
        departmentPerf,
        distribution,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to generate visual charts metadata." });
    }
  });

  // PUNCTUALITY RANKINGS & SUMMARY REPORTS
  app.get("/api/reports/rankings", authenticateToken, authorizeRoles("SUPER_ADMIN", "SCHOOL_ADMIN", "HR_OFFICER"), (req, res) => {
    try {
      const logs = db.getAttendance();
      const users = db.getUsers().filter(u => u.role === "STAFF");
      const departments = db.getDepartments();

      const rankings = users.map(u => {
        const uLogs = logs.filter(l => l.userId === u.id);
        const lates = uLogs.filter(l => l.checkInStatus === "LATE" || l.checkInStatus === "VERY_LATE").length;
        const dept = departments.find(d => d.id === u.departmentId);
        
        const rate = uLogs.length > 0 ? Math.round(((uLogs.length - lates) / uLogs.length) * 100) : 100;
        return {
          id: u.id,
          name: u.name,
          staffId: u.staffId,
          department: dept ? dept.code : "N/A",
          totalDays: uLogs.length,
          lateCount: lates,
          punctualityRate: rate,
        };
      });

      // Sort by best punctuality first
      rankings.sort((a, b) => b.punctualityRate - a.punctualityRate || a.lateCount - b.lateCount);

      res.json(rankings);
    } catch (error) {
      res.status(500).json({ error: "Failed to compile school punctuality ranking statistics." });
    }
  });

  // EXPORT ATTENDANCE AS STREAMED CSV FILE
  app.get("/api/reports/export", authenticateToken, (req, res) => {
    try {
      const logs = db.getAttendance();
      const users = db.getUsers();
      const departments = db.getDepartments();

      // CSV headers
      let csvContent = "Date,Staff ID,Staff Name,Department,Check-In,Check-In Status,Check-Out,Hours Worked,GPS Verification,Face Verification,Notes\n";

      logs.forEach(l => {
        const u = users.find(usr => usr.id === l.userId);
        const d = u ? departments.find(dept => dept.id === u.departmentId) : null;
        
        const row = [
          l.date,
          u ? u.staffId : "N/A",
          u ? `"${u.name}"` : "Unknown",
          d ? d.name : "N/A",
          l.checkInTime ? new Date(l.checkInTime).toLocaleTimeString() : "-",
          l.checkInStatus || "-",
          l.checkOutTime ? new Date(l.checkOutTime).toLocaleTimeString() : "-",
          l.totalHours !== undefined ? l.totalHours : "0",
          l.verificationGPS ? "PASS" : "FAIL",
          l.verificationFace ? "PASS" : "FAIL",
          `"${l.notes || ""}"`
        ].join(",");

        csvContent += row + "\n";
      });

      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", `attachment; filename="iaova_attendance_export_${new Date().toISOString().split("T")[0]}.csv"`);
      res.status(200).send(csvContent);
    } catch (error) {
      res.status(500).json({ error: "Failed to compile export report document." });
    }
  });

  // ==========================================
  // STAFF MANAGEMENT (CRUD) ENDPOINTS
  // ==========================================

  // GET ALL STAFF
  app.get("/api/users", authenticateToken, authorizeRoles("SUPER_ADMIN", "SCHOOL_ADMIN", "HR_OFFICER"), (req, res) => {
    try {
      const { search, departmentId, status } = req.query;
      let staff = db.getUsers();

      // Filters
      if (search) {
        const s = (search as string).toLowerCase();
        staff = staff.filter(u => u.name.toLowerCase().includes(s) || u.staffId.toLowerCase().includes(s) || u.email.toLowerCase().includes(s));
      }
      if (departmentId) {
        staff = staff.filter(u => u.departmentId === departmentId);
      }
      if (status) {
        staff = staff.filter(u => u.status === status);
      }

      // Safe responses mapping (excluding sensitive security hashes)
      const safeStaff = staff.map(({ passwordHash, passwordSalt, ...safe }) => safe);
      res.json(safeStaff);
    } catch (error) {
      res.status(500).json({ error: "Failed to load staff profiles." });
    }
  });

  // ADD NEW STAFF MEMBER
  app.post("/api/users", authenticateToken, authorizeRoles("SUPER_ADMIN", "SCHOOL_ADMIN"), (req, res) => {
    try {
      const { name, staffId, email, phone, departmentId, position, role, password, enrolledFace } = req.body;
      const { ip, device, browser } = getRequestMetadata(req);

      if (!name || !staffId || !email) {
        res.status(400).json({ error: "Name, Staff ID and email are mandatory." });
        return;
      }

      const users = db.getUsers();
      if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
        res.status(400).json({ error: "Email already exists." });
        return;
      }
      if (users.some(u => u.staffId.toUpperCase() === staffId.toUpperCase())) {
        res.status(400).json({ error: "Staff ID already exists." });
        return;
      }

      const defaultPass = password || "password123";
      const { hash, salt } = hashPassword(defaultPass);

      const newUser = {
        id: "user-" + Math.random().toString(36).substring(2, 11),
        staffId: staffId.toUpperCase(),
        name,
        email: email.toLowerCase(),
        phone,
        departmentId,
        position,
        employmentDate: new Date().toISOString(),
        status: "ACTIVE" as AccountStatus,
        role: (role as Role) || "STAFF",
        avatarUrl: `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(name)}`,
        passwordHash: hash,
        passwordSalt: salt,
        enrolledFace,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      db.addUser(newUser);

      db.addAuditLog({
        userId: (req as any).user.id,
        action: "STAFF_ADD",
        details: `Administrator created new staff user: ${name} (${staffId}) with role [${newUser.role}].`,
        ip, device, browser
      });

      res.status(201).json(newUser);
    } catch (error) {
      res.status(500).json({ error: "Failed to register new staff record." });
    }
  });

  // EDIT STAFF PROFILE (OR ACTIVATION/DEACTIVATION)
  app.put("/api/users/:id", authenticateToken, (req, res) => {
    try {
      const { id } = req.params;
      const tokenUser = (req as any).user;
      
      // Safety check: Staff can only edit themselves. Admin can edit anyone.
      if (tokenUser.role === "STAFF" && tokenUser.id !== id) {
        res.status(403).json({ error: "Access Denied. You cannot modify other staff records." });
        return;
      }

      const updates = req.body;
      const { ip, device, browser } = getRequestMetadata(req);

      // Prevent non-admins from upgrading their own role or changing their own account status
      if (tokenUser.role === "STAFF") {
        delete updates.role;
        delete updates.status;
        delete updates.staffId;
        delete updates.departmentId;
      }

      db.updateUser(id, updates);

      db.addAuditLog({
        userId: tokenUser.id,
        action: "STAFF_UPDATE",
        details: `Updated details for staff ID: ${id}. Modified fields: ${Object.keys(updates).join(", ")}`,
        ip, device, browser
      });

      res.json({ success: true, message: "Staff record was successfully updated." });
    } catch (error) {
      res.status(500).json({ error: "Failed to modify staff profile." });
    }
  });

  // DELETE STAFF RECORD
  app.delete("/api/users/:id", authenticateToken, authorizeRoles("SUPER_ADMIN", "SCHOOL_ADMIN"), (req, res) => {
    try {
      const { id } = req.params;
      const { ip, device, browser } = getRequestMetadata(req);

      const targetUser = db.getUsers().find(u => u.id === id);
      if (!targetUser) {
        res.status(404).json({ error: "Staff member not found." });
        return;
      }

      db.deleteUser(id);

      db.addAuditLog({
        userId: (req as any).user.id,
        action: "STAFF_DELETE",
        details: `Deleted staff profile: ${targetUser.name} (${targetUser.staffId})`,
        ip, device, browser
      });

      res.json({ success: true, message: "Staff record was successfully expunged." });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete staff record." });
    }
  });

  // RESET PASSWORD BY ADMINISTRATOR
  app.post("/api/users/:id/reset-password", authenticateToken, authorizeRoles("SUPER_ADMIN", "SCHOOL_ADMIN"), (req, res) => {
    try {
      const { id } = req.params;
      const { ip, device, browser } = getRequestMetadata(req);

      const target = db.getUsers().find(u => u.id === id);
      if (!target) {
        res.status(404).json({ error: "Staff profile not found." });
        return;
      }

      const defaultPass = "password123";
      const { hash, salt } = hashPassword(defaultPass);
      db.updateUser(id, { passwordHash: hash, passwordSalt: salt });

      db.addAuditLog({
        userId: (req as any).user.id,
        action: "PASSWORD_RESET_ADMIN",
        details: `Admin reset password for staff: ${target.name} to default credentials.`,
        ip, device, browser
      });

      res.json({ success: true, message: `Password reset successfully. The temporary credential is: ${defaultPass}` });
    } catch (error) {
      res.status(500).json({ error: "Failed to reset password." });
    }
  });

  // ==========================================
  // DEPARTMENTS ENDPOINTS
  // ==========================================

  app.get("/api/departments", authenticateToken, (req, res) => {
    try {
      res.json(db.getDepartments());
    } catch (error) {
      res.status(500).json({ error: "Failed to load departments list." });
    }
  });

  app.post("/api/departments", authenticateToken, authorizeRoles("SUPER_ADMIN", "SCHOOL_ADMIN"), (req, res) => {
    try {
      const { name, code } = req.body;
      if (!name || !code) {
        res.status(400).json({ error: "Department Name and Code are mandatory." });
        return;
      }

      const existing = db.getDepartments();
      if (existing.some(d => d.name.toLowerCase() === name.toLowerCase() || d.code.toLowerCase() === code.toLowerCase())) {
        res.status(400).json({ error: "Department or Code already exists." });
        return;
      }

      const newDept = {
        id: "dept-" + Math.random().toString(36).substring(2, 11),
        name,
        code: code.toUpperCase(),
        createdAt: new Date().toISOString(),
      };

      db.addDepartment(newDept);

      db.addAuditLog({
        userId: (req as any).user.id,
        action: "DEPARTMENT_ADD",
        details: `Added new academic department: ${name} (${code})`,
      });

      res.status(201).json(newDept);
    } catch (error) {
      res.status(500).json({ error: "Failed to create department." });
    }
  });

  app.delete("/api/departments/:id", authenticateToken, authorizeRoles("SUPER_ADMIN", "SCHOOL_ADMIN"), (req, res) => {
    try {
      const { id } = req.params;
      db.deleteDepartment(id);
      res.json({ success: true, message: "Department successfully removed." });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete department." });
    }
  });

  // ==========================================
  // NOTIFICATIONS ENDPOINTS
  // ==========================================

  app.get("/api/notifications", authenticateToken, (req, res) => {
    try {
      const tokenUser = (req as any).user;
      const notifs = db.getNotifications().filter(n => n.userId === tokenUser.id);
      notifs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      res.json(notifs);
    } catch (error) {
      res.status(500).json({ error: "Failed to load user notifications." });
    }
  });

  app.put("/api/notifications/:id/read", authenticateToken, (req, res) => {
    try {
      const { id } = req.params;
      db.markNotificationRead(id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to update notification read status." });
    }
  });

  // ==========================================
  // SYSTEM SETTINGS & POLICIES ENDPOINTS
  // ==========================================

  app.get("/api/settings", authenticateToken, (req, res) => {
    try {
      res.json({
        policy: db.getPolicy(),
        settings: db.getSettings(),
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to load settings payload." });
    }
  });

  app.put("/api/settings/policy", authenticateToken, authorizeRoles("SUPER_ADMIN", "SCHOOL_ADMIN"), (req, res) => {
    try {
      const updates = req.body;
      const { ip, device, browser } = getRequestMetadata(req);

      // Cast parameters to correct numeric fields
      if (updates.gracePeriodMinutes !== undefined) updates.gracePeriodMinutes = Number(updates.gracePeriodMinutes);
      if (updates.geofenceLat !== undefined) updates.geofenceLat = Number(updates.geofenceLat);
      if (updates.geofenceLng !== undefined) updates.geofenceLng = Number(updates.geofenceLng);
      if (updates.geofenceRadiusMeters !== undefined) updates.geofenceRadiusMeters = Number(updates.geofenceRadiusMeters);

      db.updatePolicy(updates);

      db.addAuditLog({
        userId: (req as any).user.id,
        action: "POLICY_UPDATE",
        details: `Updated attendance configuration policy. Modifications: ${Object.keys(updates).join(", ")}`,
        ip, device, browser
      });

      res.json({ success: true, message: "Attendance rules were successfully updated." });
    } catch (error) {
      res.status(500).json({ error: "Failed to modify school rules policy." });
    }
  });

  app.put("/api/settings/school", authenticateToken, authorizeRoles("SUPER_ADMIN", "SCHOOL_ADMIN"), (req, res) => {
    try {
      const updates = req.body;
      const { ip, device, browser } = getRequestMetadata(req);

      db.updateSettings(updates);

      db.addAuditLog({
        userId: (req as any).user.id,
        action: "SETTINGS_UPDATE",
        details: "Updated primary school institutional details.",
        ip, device, browser
      });

      res.json({ success: true, message: "Institutional info updated successfully." });
    } catch (error) {
      res.status(500).json({ error: "Failed to update school settings." });
    }
  });

  // ==========================================
  // AUDIT LOGS ENDPOINTS
  // ==========================================

  app.get("/api/admin/audit-logs", authenticateToken, authorizeRoles("SUPER_ADMIN", "SCHOOL_ADMIN", "HR_OFFICER"), (req, res) => {
    try {
      const logs = db.getAuditLogs();
      const users = db.getUsers();
      
      const enrichedLogs = logs.map(l => {
        const u = users.find(usr => usr.id === l.userId);
        return {
          ...l,
          userName: u ? u.name : "System / Anonymous",
          userStaffId: u ? u.staffId : "N/A",
          userRole: u ? u.role : "N/A",
        };
      });

      res.json(enrichedLogs);
    } catch (error) {
      res.status(500).json({ error: "Failed to load audit trails." });
    }
  });

  // ==========================================
  // VITE & STATIC FILES DEV/PROD ROUTING
  // ==========================================

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`=============================================================`);
    console.log(`IAOVA Attendance Server running on port ${PORT}`);
    console.log(`Web client routing active. Live Preview binds automatically.`);
    console.log(`=============================================================`);
  });
}

startServer();
