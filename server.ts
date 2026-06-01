import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

const DB_PATH = path.join(process.cwd(), "data", "gatepass_db.json");

// Ensure the data directory and db file exist
if (!fs.existsSync(path.dirname(DB_PATH))) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
}

const DEFAULT_DB = {
  passes: [
    {
      passNo: "TM-IN-10001",
      createdTime: "2026-05-29T09:14:02.000Z",
      direction: "IN",
      gateNo: "Gate 1",
      passType: "Material Returnable",
      visitorName: "Rajesh Sharma",
      contactNo: "+971 50 123 4567",
      vehicleNo: "Dubai A-58472",
      identityNo: "784-1992-1234567-1",
      company: "Al Shafar Construction",
      items: "Steel reinforcement bars - Ref 48B\nQTY: 12 bundles",
      companyTransfer: "No",
      storeIncharge: "M. Ibrahim",
      invoiceDocNo: "INV-48291a",
      grossWeight: 4500,
      tareWeight: 1500,
      netWeight: 3000,
      transporterName: "Express Logistics Services LLC",
      consigneeAddress: "Warehouse Block D",
      status: "CONFIRMED",
      imageUrl: "",
      createdBy: "security",
      approvedBy: "admin"
    },
    {
      passNo: "TM-OUT-10002",
      createdTime: "2026-05-30T08:30:15.000Z",
      direction: "OUT",
      gateNo: "Gate 2",
      passType: "Equipment Non-Returnable",
      visitorName: "Michael Corleone",
      contactNo: "+971 56 456 7890",
      vehicleNo: "AD 10292",
      identityNo: "PASS-AD482910",
      company: "Sina Tech Contracting",
      items: "Hydraulic drill block parts\nSerial: HB-948",
      companyTransfer: "Yes",
      storeIncharge: "T. Harris",
      invoiceDocNo: "LPO-281920",
      grossWeight: 0,
      tareWeight: 0,
      netWeight: 0,
      transporterName: "Internal Fleet Carrier 6",
      consigneeAddress: "Abu Dhabi Branch Yard",
      status: "PENDING",
      imageUrl: "",
      createdBy: "security",
      approvedBy: ""
    }
  ],
  visitors: [
    {
      passNo: "VP-1001",
      visitorName: "Ahmed Al Mansoori",
      identityNo: "784-1988-8271827-2",
      company: "Emaar Properties PE",
      contactNo: "+971 52 381 2912",
      address: "Downtown Dubai Boulevard",
      purpose: "Business Meeting",
      meeting: "Eng. Vasith - Project Director",
      gateNo: "Gate 1",
      inTime: "2026-05-30T08:15:00.000Z",
      status: "IN",
      photoUrl: "",
      createdBy: "security"
    },
    {
      passNo: "VP-1002",
      visitorName: "Sarah Jenkins",
      identityNo: "PASS-UK9182918",
      company: "Lloyds Quality Audits",
      contactNo: "+971 58 291 1928",
      address: "London HQ Office",
      purpose: "Audit / Inspection",
      meeting: "Compliance Board Office",
      gateNo: "Gate 1",
      inTime: "2026-05-30T09:00:00.000Z",
      outTime: "2026-05-30T11:45:00.000Z",
      status: "OUT",
      photoUrl: "",
      createdBy: "security"
    }
  ]
};

if (!fs.existsSync(DB_PATH)) {
  fs.writeFileSync(DB_PATH, JSON.stringify(DEFAULT_DB, null, 2));
}

function readDB() {
  try {
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    return JSON.parse(raw);
  } catch (e) {
    return DEFAULT_DB;
  }
}

function writeDB(data: any) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
}

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// ═══════════════════════════════════════════════════════════
// API ROUTES
// ═══════════════════════════════════════════════════════════

// Auth Login
app.post("/api/login", (req, res) => {
  const { username, password } = req.body;
  const u = (username || "").trim().toLowerCase();
  const p = (password || "").trim();

  // Allow both default handles and the demo labels
  if ((u === "admin" && (p === "admin" || p === "admin123")) || u === "admin_vasith") {
    return res.json({
      success: true,
      user: { username: "admin", name: "Vasith - Admin Director", role: "Admin" }
    });
  } else if ((u === "supervisor" && (p === "supervisor" || p === "super123")) || u === "supervisor_ibrahim") {
    return res.json({
      success: true,
      user: { username: "supervisor", name: "Ibrahim - Site Supervisor", role: "Supervisor" }
    });
  } else if ((u === "security" && (p === "security" || p === "sec123")) || u === "security_rashid") {
    return res.json({
      success: true,
      user: { username: "security", name: "Rashid - Gate Guard", role: "Security" }
    });
  }

  return res.status(401).json({ success: false, message: "Invalid username or password credentials." });
});

// Fetch Passes registers + metrics + daily flow chart
app.get("/api/passes", (req, res) => {
  const db = readDB();
  const passes = db.passes || [];
  const visitors = db.visitors || [];

  // Recalculately precise metrics for the dashboard panels
  const inTotal = passes.filter((p: any) => p.direction === "IN").length;
  const inConfirmed = passes.filter((p: any) => p.direction === "IN" && p.status === "CONFIRMED").length;
  const inPending = passes.filter((p: any) => p.direction === "IN" && p.status === "PENDING").length;
  const outTotal = passes.filter((p: any) => p.direction === "OUT").length;
  const outConfirmed = passes.filter((p: any) => p.direction === "OUT" && p.status === "CONFIRMED").length;

  const rtbMatIn = passes.filter((p: any) => p.direction === "IN" && (p.passType === "Material Returnable" || p.passType === "Material — Returnable (RTB)")).length;
  const nrtbMatIn = passes.filter((p: any) => p.direction === "IN" && (p.passType === "Material Non-Returnable" || p.passType === "Material — Non-Returnable (NRTB)")).length;
  const rtbMatOut = passes.filter((p: any) => p.direction === "OUT" && (p.passType === "Material Returnable" || p.passType === "Material — Returnable (RTB)")).length;
  const nrtbMatOut = passes.filter((p: any) => p.direction === "OUT" && (p.passType === "Material Non-Returnable" || p.passType === "Material — Non-Returnable (NRTB)")).length;

  const rtbEquipOut = passes.filter((p: any) => (p.passType === "Equipment Returnable" || p.passType === "Equipment — Returnable (RTB)")).length;
  const nrtbEquipOut = passes.filter((p: any) => (p.passType === "Equipment Non-Returnable" || p.passType === "Equipment — Non-Returnable (NRTB)")).length;

  const visitorsIn = visitors.length;
  const vehiclesIn = passes.filter((p: any) => p.vehicleNo && p.vehicleNo.trim() !== "").length;

  // Render 7-days chart flow data
  const chartData = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setHours(d.getHours() + 4); // Shift to match Jebel Ali local time zones as safety
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().substring(0, 10); // "YYYY-MM-DD"
    
    const countIn = passes.filter((p: any) => p.direction === "IN" && p.createdTime.startsWith(dateStr)).length;
    const countOut = passes.filter((p: any) => p.direction === "OUT" && p.createdTime.startsWith(dateStr)).length;

    chartData.push({
      date: dateStr, // Will be formatted by client code slice(5) to e.g. "05-29"
      inbound: countIn,
      outbound: countOut
    });
  }

  res.json({
    success: true,
    registry: passes,
    metrics: {
      inTotal,
      inConfirmed,
      inPending,
      outTotal,
      outConfirmed,
      rtbMatIn,
      nrtbMatIn,
      rtbMatOut,
      nrtbMatOut,
      rtbEquipOut,
      nrtbEquipOut,
      visitorsIn,
      vehiclesIn
    },
    chartData: chartData
  });
});

// Create new secure gatepass
app.post("/api/passes", (req, res) => {
  const db = readDB();
  const passes = db.passes || [];

  const {
    direction,
    gateNo,
    passType,
    visitorName,
    contactNo,
    vehicleNo,
    identityNo,
    company,
    items,
    companyTransfer,
    storeIncharge,
    invoiceDocNo,
    grossWeight,
    tareWeight,
    netWeight,
    transporterName,
    consigneeAddress,
    username,
    role,
    fileBase64
  } = req.body;

  const nextNoNum = passes.length > 0
    ? Math.max(...passes.map((p: any) => parseInt(p.passNo.split("-")[2]) || 10000)) + 1
    : 10001;
  const passNo = `TM-${direction}-${nextNoNum}`;

  const initialStatus = (role === "Admin" || role === "Supervisor") ? "CONFIRMED" : "PENDING";

  const newPass = {
    passNo,
    createdTime: new Date().toISOString(),
    direction,
    gateNo,
    passType,
    visitorName,
    contactNo: contactNo || "—",
    vehicleNo: vehicleNo || "—",
    identityNo: identityNo || "—",
    company: company || "—",
    items,
    companyTransfer: companyTransfer || "No",
    storeIncharge: storeIncharge || "—",
    invoiceDocNo: invoiceDocNo || "—",
    grossWeight: parseFloat(grossWeight) || 0,
    tareWeight: parseFloat(tareWeight) || 0,
    netWeight: Math.max(0, (parseFloat(grossWeight) || 0) - (parseFloat(tareWeight) || 0)),
    transporterName: transporterName || "—",
    consigneeAddress: consigneeAddress || "—",
    status: initialStatus,
    imageUrl: fileBase64 || "",
    createdBy: username || "Security",
    approvedBy: initialStatus === "CONFIRMED" ? username : ""
  };

  passes.unshift(newPass);
  db.passes = passes;
  writeDB(db);

  res.json({ success: true, passNo, status: initialStatus });
});

// Update pass workflow (approve/reject)
app.put("/api/passes/:passNo/workflow", (req, res) => {
  const { passNo } = req.params;
  const { type, username } = req.body;

  const db = readDB();
  const passes = db.passes || [];

  const foundIndex = passes.findIndex((p: any) => p.passNo.toUpperCase() === passNo.toUpperCase());
  if (foundIndex === -1) {
    return res.status(404).json({ success: false, message: "Pass not found" });
  }

  const pass = passes[foundIndex];
  pass.status = type === "approve" ? "CONFIRMED" : "REJECTED";
  pass.approvedBy = type === "approve" ? username : "";
  
  db.passes = passes;
  writeDB(db);

  res.json({ success: true, pass });
});

// Delete passes (bulk action)
app.delete("/api/passes", (req, res) => {
  const { passNumbers, userRole } = req.body;

  if (userRole !== "Admin") {
    return res.status(403).json({ success: false, message: "Only Admin users can perform bulk removals." });
  }

  const db = readDB();
  const passes = db.passes || [];
  
  const originalCount = passes.length;
  const filtered = passes.filter((p: any) => !passNumbers.includes(p.passNo));
  
  db.passes = filtered;
  writeDB(db);

  res.json({
    success: true,
    message: `${originalCount - filtered.length} records successfully purged from gate pass databases.`
  });
});

// Fetch visitor registry database
app.get("/api/visitors", (req, res) => {
  const db = readDB();
  res.json({ success: true, visitors: db.visitors || [] });
});

// Create new visitor check-in
app.post("/api/visitors", (req, res) => {
  const db = readDB();
  const visitors = db.visitors || [];

  const visitorData = req.body;
  
  // Set inTime to now if they supplied empty
  if (!visitorData.InTime) {
    visitorData.InTime = new Date().toISOString();
  }

  // Ensure fields are correctly mapped to DB attributes
  const row = {
    passNo: visitorData.PassNo || `VP-${Math.floor(1000 + Math.random() * 9000)}`,
    visitorName: visitorData.VisitorName,
    identityNo: visitorData.IdentityNo,
    company: visitorData.Company,
    contactNo: visitorData.ContactNo,
    address: visitorData.Address || "—",
    purpose: visitorData.Purpose,
    meeting: visitorData.Meeting,
    gateNo: visitorData.GateNo || "Gate 1",
    inTime: visitorData.InTime,
    outTime: visitorData.OutTime || "",
    status: visitorData.Status || "IN",
    photoUrl: visitorData.PhotoUrl || "",
    createdBy: visitorData.CreatedBy || "Security"
  };

  visitors.unshift(row);
  db.visitors = visitors;
  writeDB(db);

  res.json({ success: true, visitor: row });
});

// Record visitor check-out exit time
app.put("/api/visitors/:passNo/exit", (req, res) => {
  const { passNo } = req.params;
  const { outTime, username } = req.body;

  const db = readDB();
  const visitors = db.visitors || [];

  const index = visitors.findIndex((v: any) => v.passNo.toUpperCase() === passNo.toUpperCase());
  if (index === -1) {
    return res.status(404).json({ success: false, message: "Visitor record not found." });
  }

  const visitor = visitors[index];
  if (visitor.status === "OUT") {
    return res.status(400).json({ success: false, message: "Visitor has already exited." });
  }

  const exitTime = outTime || new Date().toISOString();
  visitor.outTime = exitTime;
  visitor.status = "OUT";

  db.visitors = visitors;
  writeDB(db);

  // Calculate duration string e.g., "2h 15m"
  const diffMs = new Date(exitTime).getTime() - new Date(visitor.inTime).getTime();
  const diffSec = Math.floor(Math.max(0, diffMs) / 1000);
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const duration = `${h}h ${m}m`;

  res.json({ success: true, visitor, duration });
});

async function startServer() {
  // Vite as development middleware for compilation & single-page application entry loading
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
    console.log(`[TM GatePass] Secure fullstack server booting on port ${PORT}`);
  });
}

startServer();
