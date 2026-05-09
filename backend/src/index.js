require("dotenv").config();
const express = require("express");
const http    = require("http");
const cors    = require("cors");
const morgan  = require("morgan");
const { Server } = require("socket.io");
const prisma  = require("./lib/prisma");

const app    = express();
const server = http.createServer(app);
const io     = new Server(server, {
  cors: { origin: true, credentials: true },
});

// ─── Middleware ──────────────────────────────────────────────────────────────
const path = require("path");

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "50mb" }));
app.use(morgan("dev"));

// Serve uploaded files
app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")));

// ─── Routes ─────────────────────────────────────────────────────────────────
app.use("/api/auth",             require("./routes/auth"));
app.use("/api/profile",          require("./routes/profile"));
app.use("/api/users",            require("./routes/users"));
app.use("/api/students",         require("./routes/students"));
app.use("/api/teachers",         require("./routes/teachers"));
app.use("/api/registrations",    require("./routes/registrations"));
app.use("/api/notifications",    require("./routes/notifications"));
app.use("/api/groups",           require("./routes/groups"));
app.use("/api/cours",            require("./routes/cours"));
app.use("/api/reservations",     require("./routes/reservations"));
app.use("/api/salles",           require("./routes/salles"));
app.use("/api/creneaux",         require("./routes/creneaux"));
app.use("/api/session-requests", require("./routes/sessionRequests"));
app.use("/api/evaluations",      require("./routes/evaluations"));
app.use("/api/stats",            require("./routes/stats"));
app.use("/api/quizzes",          require("./routes/quizzes"));
app.use("/api/recommendations",  require("./routes/recommendations"));
app.use("/api/ai/recommendations", require("./routes/recommendations")); // alias for POST /:studentId
app.use("/api/alerts",           require("./routes/alerts"));
app.use("/api/attendance",       require("./routes/attendance"));
app.use("/api/student-grades",   require("./routes/studentGrades"));
app.use("/api/student-progress", require("./routes/studentProgress"));
app.use("/api/messages",         require("./routes/messages"));

// ─── Health check ───────────────────────────────────────────────────────────
app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

// ─── 404 ────────────────────────────────────────────────────────────────────
app.use((_req, res) => res.status(404).json({ error: "Route non trouvee" }));

// ─── Socket.io ──────────────────────────────────────────────────────────────
io.on("connection", (socket) => {
  socket.on("join_room", ({ groupeId }) => {
    socket.join(`groupe_${groupeId}`);
  });

  socket.on("send_message", async ({ groupeId, senderId, content }) => {
    if (!groupeId || !senderId || !content?.trim()) return;
    try {
      const msg = await prisma.message.create({
        data: { groupeId, senderId, content: content.trim() },
        include: {
          sender: { select: { id: true, name: true, role: true, avatar: true } },
        },
      });
      io.to(`groupe_${groupeId}`).emit("new_message", msg);
    } catch (err) {
      console.error("[socket send_message]", err);
    }
  });
});

// ─── Start ──────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
