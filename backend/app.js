const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const bodyParser = require("body-parser");

dotenv.config();

const { swaggerUi, swaggerSpec } = require("./swagger");
const { DEFAULT_APP_NAME } = require("./utils/organizationBranding");

// ================== Here Import Routes=================

// User Management Routes
const userRoute = require("./routers/user/userRoutes");
const roleRoute = require("./routers/user/roleRoutes");
const userRoleRoute = require("./routers/user/userRoleRoutes");
const authRoute = require("./routers/user/authRoutes");
const permissionRoute = require("./routers/user/permissionRoutes");
const permissionGroupRoute = require("./routers/user/permissionGroupRoutes");
const changePasswordRoutes = require("./routers/user/passwordChangeRoutes");
const forgotPasswordRoutes = require("./routers/user/forgotPasswordRoutes");
const changePasswordAuthRoutes = require("./routers/user/changePasswordAuthRoutes");

// Cron Service
const { initCronJobs } = require("./services/cronService");



const notificationRoutes = require("./routers/notification/notificationRoutes");
const { onlineUsers, setSocketIo } = require("./utils/socketRegistry");



// ================== Attachment Routes ==========================
const attachmentRoute = require("./routers/attachment-routes/attachmentRoute");
const systemBrandingRoutes = require("./routers/system-branding/systemBrandingRoutes");
const notificationSettingsRoutes = require("./routers/notification-settings/notificationSettingsRoutes");
const adminRoutes = require("./routers/admin/adminRoutes");
const { checkSmsGatewayConnection } = require("./services/notifications/smsGatewayHealth");

// Event Management Routes
const eventRoute = require("./routers/event/eventRoutes");
const eventScheduleRoute = require("./routers/event/eventScheduleRoutes");
const eventParticipantRoute = require("./routers/event/eventParticipantRoutes");
const checkInRoute = require("./routers/event/checkInRoutes");

const dashboardRoutes = require("./routers/dashboardRoutes");

const app = express();
const appServer = http.createServer(app);

if (process.env.TRUST_PROXY === "true" || process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.use(
  express.json({
    verify: (req, res, buf) => {
      if (!buf.length) return; // allow empty body
      try {
        JSON.parse(buf);
      } catch (e) {
        // Don't throw the error after sending response
        const error = new Error("Invalid JSON payload");
        error.status = 400;
        error.expose = true;
        throw error;
      }
    },
  })
);

app.use(bodyParser.json({ limit: "10mb" }));
app.use(bodyParser.urlencoded({ extended: true, limit: "10mb" }));

// ===========Serve static files (PDFs, uploads)=====================
app.use(
  express.static(path.join(__dirname, "public"), {
    setHeaders: (res, filePath) => {
      res.set("Access-Control-Allow-Origin", "*");
      res.set("Access-Control-Allow-Methods", "GET,HEAD,OPTIONS");
      res.set("Access-Control-Allow-Headers", "Content-Type");
      if (filePath.endsWith(".pdf")) {
        res.set("Content-Disposition", "inline");
      }
    },
  })
);

app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"), {
    setHeaders: (res, filePath) => {
      res.set("Access-Control-Allow-Origin", "*");
      res.set("Access-Control-Allow-Methods", "GET,HEAD,OPTIONS");
      res.set("Access-Control-Allow-Headers", "Content-Type");
    },
  })
);

// ================== CORS Configuration ==================
const APP_DOMAIN = process.env.APP_DOMAIN || "10.100.14.6";
const PUBLIC_SERVER_IP = process.env.PUBLIC_SERVER_IP || "10.100.14.6";
const SERVER_PUBLIC_ORIGIN = process.env.FRONTEND_URL || `http://${APP_DOMAIN}`;
const SERVER_API_ORIGIN = process.env.BASE_URL || `http://${APP_DOMAIN}`;

const domainOrigins = [
  `http://${APP_DOMAIN}`,
  `https://${APP_DOMAIN}`,
  `http://${APP_DOMAIN}:3000`,
  `https://${APP_DOMAIN}:3000`,
  `http://${PUBLIC_SERVER_IP}`,
  `https://${PUBLIC_SERVER_IP}`,
  `http://${PUBLIC_SERVER_IP}:3000`,
  `http://${PUBLIC_SERVER_IP}:4000`,
  `http://${PUBLIC_SERVER_IP}:5000`,
];

const allowedOrigins = [
  ...domainOrigins,
  "http://10.32.141.22",
  "http://10.32.141.22:3000",
  "http://10.32.141.22:4000",
  "http://10.32.141.22:5000",
  "http://localhost:3000",
  "http://localhost:3001",
  "http://localhost:4000",
  "http://localhost:5000",
  "http://localhost:8081",
  SERVER_PUBLIC_ORIGIN,
  SERVER_API_ORIGIN,
  process.env.FRONTEND_URL,
  process.env.BASE_URL,
  process.env.APP_URL,
  process.env.AUTH_URL,
  ...(process.env.CORS_ALLOWED_ORIGINS
    ? process.env.CORS_ALLOWED_ORIGINS.split(",").map((o) => o.trim())
    : []),
  ...(process.env.MOBILE_APP_ORIGINS
    ? process.env.MOBILE_APP_ORIGINS.split(",").map((o) => o.trim())
    : []),
].filter(Boolean);

const uniqueOrigins = [...new Set(allowedOrigins)];
// Temporary escape hatch: CORS_ALLOW_ALL=true (or "*" in CORS_ALLOWED_ORIGINS) allows every origin.
const CORS_ALLOW_ALL = process.env.CORS_ALLOW_ALL === "true" || uniqueOrigins.includes("*");
if (CORS_ALLOW_ALL) console.warn("[CORS] CORS_ALLOW_ALL is on: every origin is allowed.");
const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || CORS_ALLOW_ALL || uniqueOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    // Expo Go / dev clients often send no Origin or a LAN IP — allow in development.
    if (process.env.NODE_ENV !== "production") {
      callback(null, true);
      return;
    }
    callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  methods: "GET,HEAD,PUT,PATCH,POST,DELETE",
  credentials: true,
  optionsSuccessStatus: 204,
};
app.use(cors(corsOptions));

// ================== Database Connection ==================
const { sequelize } = require("./models");

sequelize
  .authenticate()
  .then(async () => {
    console.log(" Database connected successfully");
    initCronJobs();
    await checkSmsGatewayConnection();
  })
  .catch((err) => console.error(" Database connection error:", err));

// ================== Swagger Setup ==================
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// ================== API Routes go here ==================


// User Management Routes
app.use("/api/users", userRoute);
app.use("/api/roles", roleRoute);
app.use("/api/user-roles", userRoleRoute);
app.use("/api/auth", authRoute);
app.use("/api/auth/forgot-password", forgotPasswordRoutes);
app.use("/api/auth/change-password", changePasswordAuthRoutes);
app.use("/api/change-password", changePasswordRoutes);
app.use("/api/permissions", permissionRoute);
app.use("/api/permission-groups", permissionGroupRoute);
app.use("/api/mobile-apk-roles", require("./routers/user/mobileApkRoleRoutes"));
app.use("/api/mobile", require("./routers/mobile/mobileEventRoutes"));
app.use("/api/mobile", require("./routers/mobile"));




app.use("/api/notifications", notificationRoutes);

// Event Management Routes
app.use("/api/public/events", require("./routers/event/publicEventPortalRoutes"));
app.use(
  "/api/public/past-event-registration",
  require("./routers/event/pastEventRegistrationRoutes")
);
app.use("/api/events", eventRoute);
app.use("/api/event-schedules", eventScheduleRoute);
app.use("/api/event-participants", eventParticipantRoute);
app.use("/api/check-in", checkInRoute);
app.use("/api/dashboard", dashboardRoutes);

// ================== Dynamic Registration System Routes =====================
app.use("/api/public/registration", require("./routers/registration/publicRegistrationRoutes"));
app.use("/api/admin/registration-forms", require("./routers/registration/registrationFormRoutes"));
app.use("/api/admin/registration-cards", require("./routers/registration/registrationCardRoutes"));
app.use("/api/admin/registrations", require("./routers/registration/registrationSubmissionRoutes"));

// ================== Dynamic Sponsorship System Routes =====================
app.use("/api/public/sponsorship", require("./routers/sponsorship/publicSponsorshipRoutes"));
app.use("/api/admin/sponsorship-levels", require("./routers/sponsorship/sponsorshipLevelRoutes"));
app.use("/api/admin/sponsorship-applications", require("./routers/sponsorship/sponsorshipApplicationRoutes"));

// ================== Comprehensive Event Management System Routes =====================
app.use("/api/public/event-portal", require("./routers/event/publicEventRoutes"));
app.use("/api/public/event-portal/my-agenda", require("./routers/event/personalAgendaRoutes"));
app.use("/api/admin/event-editions", require("./routers/event/eventEditionRoutes"));
app.use("/api/admin/event-programs", require("./routers/event/eventProgramRoutes"));
app.use("/api/admin/speakers", require("./routers/event/speakerRoutes"));
app.use("/api/admin/exhibition", require("./routers/event/exhibitionRoutes"));
app.use("/api/admin/company-showcase", require("./routers/event/companyShowcaseRoutes"));

// ================== Advanced Event Ecosystem Routes =====================
app.use("/api/event-attendance", require("./routers/event/attendeeCheckInRoutes"));
app.use("/api/b2b-meetings", require("./routers/event/b2bMatchmakingRoutes"));
app.use("/api/event-notifications", require("./routers/event/eventNotificationRoutes"));
app.use("/api/event-analytics", require("./routers/event/eventAnalyticsRoutes"));
app.use("/api/event-operations", require("./routers/event/eventOperationsRoutes"));
app.use("/api/sponsor-fulfillment", require("./routers/event/sponsorFulfillmentRoutes"));
app.use("/api/event-feedback", require("./routers/event/eventFeedbackRoutes"));

// ================== Api Attachment Routes =====================
app.use("/api/attachments", attachmentRoute);
app.use("/api/system-branding", systemBrandingRoutes);
app.use("/api/notification-settings", notificationSettingsRoutes);
app.use("/api/portal-settings", require("./routers/portal-settings/portalSettingsRoutes"));
// Website: Help & Contact messages, newsletter subscribers
app.use("/api/public", require("./routers/website/publicWebsiteRoutes"));
app.use("/api/admin", require("./routers/website/adminWebsiteRoutes"));
app.use("/api/admin", adminRoutes);

// ================== Root Endpoint ==================
app.get("/", (req, res) => {
  res.json({ message: `Welcome to ${process.env.APP_NAME || DEFAULT_APP_NAME} API 🚀` });
});

// ================== 404 Not Found Handler ==================
app.use("/api", (req, res) => {
  res.status(404).json({ success: false, message: "API Route Not Found" });
});

// ================== Error Handler ==================
app.use((err, req, res, next) => {
  console.error("Error:", err.message);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

// ================== Start App Server ==================
const appPort = process.env.PORT || 4000;
const appHost = process.env.HOST || "0.0.0.0";
const publicServerIp = process.env.PUBLIC_SERVER_IP || "10.100.14.6";
const appDomain = process.env.APP_DOMAIN || "10.100.14.6";
appServer.listen(appPort, appHost, () => {
  console.log(
    ` App server running at http://${appDomain} (LAN: http://${publicServerIp}:${appPort}, bound to ${appHost})`
  );
});

// ================== Socket.IO Setup ==================
const socketServer = http.createServer();
const io = new Server(socketServer, {
  cors: corsOptions,
});

setSocketIo(io);

io.on("connection", (socket) => {
  const userId = socket.handshake.query.userId;

  if (userId) {
    onlineUsers.set(userId, socket.id);
    console.log(` User ${userId} connected: ${socket.id}`);
  }

  socket.on("disconnect", () => {
    onlineUsers.delete(userId);
    console.log(`User ${userId} disconnected`);
  });
});

const socketPort = process.env.SOCKET_PORT || 5000;
const socketHost = process.env.SOCKET_HOST || process.env.HOST || "0.0.0.0";
socketServer.listen(socketPort, socketHost, () => {
  console.log(
    `Socket.IO server running at http://${appDomain}/socket.io/ (direct: http://${publicServerIp}:${socketPort}, bound to ${socketHost})`
  );
});

// Make Socket.IO accessible globally
app.set("socketio", io);

module.exports = { appServer, io, onlineUsers };

// Expose the server using
// cloudflared tunnel --url http://localhost:4000
