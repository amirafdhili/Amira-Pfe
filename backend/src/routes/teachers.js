const router = require("express").Router();
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const prisma = require("../lib/prisma");
const auth = require("../middleware/auth");
const { sendWelcomeTeacherEmail, sendTeacherRestoredEmail } = require("../lib/email");

// GET /api/teachers
router.get("/", auth, async (req, res) => {
  try {
    console.log("🔍 Fetching teachers...");
    const teachers = await prisma.user.findMany({
      where: { role: "teacher" },
      select: {
        id: true, name: true, email: true, matieres: true, status: true, avatar: true,
      },
      orderBy: { createdAt: "desc" },
    });

    console.log(`✅ Found ${teachers.length} teachers`);

    const result = await Promise.all(
      teachers.map(async (t) => {
        const groupCount = await prisma.group.count({ where: { teacherId: t.id, status: "confirme" } });
        const seanceCount = await prisma.reservation.count({ where: { teacherId: t.id } });
        return {
          id: t.id,
          name: t.name,
          email: t.email,
          matieres: t.matieres,
          groupes: groupCount,
          seances: seanceCount,
          status: t.status === "active" ? "actif" : "archive",
          avatar: t.avatar,
        };
      })
    );
    res.json(result);
  } catch (err) {
    console.error("❌ Teachers endpoint error:", err.message, err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// POST /api/teachers — Admin creates a teacher directly (no registration flow)
router.post("/", auth, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Accès réservé aux administrateurs" });
  }
  try {
    const { nom, prenom, email, telephone } = req.body;
    if (!nom?.trim() || !prenom?.trim() || !email?.trim()) {
      return res.status(400).json({ error: "Nom, prénom et email sont obligatoires" });
    }
    const normalized = email.toLowerCase().trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalized)) {
      return res.status(400).json({ error: "Format d'email invalide" });
    }
    const existing = await prisma.user.findUnique({ where: { email: normalized } });
    if (existing) {
      return res.status(409).json({ error: "Un compte avec cet email existe déjà" });
    }
    // Generate a secure temporary password (10-char hex)
    const tempPassword = crypto.randomBytes(5).toString("hex");
    const hashed = await bcrypt.hash(tempPassword, 10);
    const user = await prisma.user.create({
      data: {
        name: `${prenom.trim()} ${nom.trim()}`,
        email: normalized,
        password: hashed,
        role: "teacher",
        status: "active",
        phone: telephone?.trim() || null,
      },
    });
    // Non-blocking — failure to send email does not reject the request
    sendWelcomeTeacherEmail(normalized, user.name, tempPassword);
    res.status(201).json({
      id: user.id,
      name: user.name,
      email: user.email,
      matieres: [],
      groupes: 0,
      seances: 0,
      status: "actif",
      avatar: null,
    });
  } catch (err) {
    console.error("❌ Create teacher error:", err.message, err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// PATCH /api/teachers/:id/archive
router.patch("/:id/archive", auth, async (req, res) => {
  try {
    await prisma.user.update({ where: { id: req.params.id }, data: { status: "archived" } });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// PATCH /api/teachers/:id/restore
router.patch("/:id/restore", auth, async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Non autorisé" });
  try {
    const restoredTeacher = await prisma.user.update({
      where: { id: req.params.id },
      data: { status: "active" },
      select: { email: true, name: true },
    });

    // Non-blocking email, regardless of whether restore came from page action or notification action
    sendTeacherRestoredEmail(restoredTeacher.email, restoredTeacher.name);

    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

module.exports = router;
