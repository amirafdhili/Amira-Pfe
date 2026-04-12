const router = require("express").Router();
const bcrypt = require("bcryptjs");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const prisma = require("../lib/prisma");
const auth = require("../middleware/auth");
const { sendAcceptanceEmail, sendRejectionEmail } = require("../lib/email");

// Multer config for CV uploads
const uploadsDir = path.join(__dirname, "..", "..", "uploads", "cv");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    const allowed = [".pdf", ".doc", ".docx"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error("Seuls les fichiers PDF, DOC et DOCX sont acceptés"));
  },
});

// Simple email format check
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

// GET /api/registrations
router.get("/", auth, async (req, res) => {
  try {
    const regs = await prisma.registration.findMany({ orderBy: { createdAt: "desc" } });
    res.json(regs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// POST /api/registrations — public (no auth), with optional CV file upload
router.post("/", upload.single("cv"), async (req, res) => {
  try {
    const { nom, prenom, email, password, telephone, adresse, role, niveauEnseigne } = req.body;

    // Validate required fields
    if (!nom || !prenom || !email || !password || !role) {
      return res.status(400).json({ error: "Champs obligatoires manquants" });
    }

    // Validate email format
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: "Format d'email invalide" });
    }

    // Validate password strength
    if (password.length < 6) {
      return res.status(400).json({ error: "Le mot de passe doit contenir au moins 6 caractères" });
    }

    // Validate role
    if (!["teacher", "student"].includes(role)) {
      return res.status(400).json({ error: "Rôle invalide" });
    }

    const emailLower = email.toLowerCase().trim();

    // Check duplicate in registrations (pending)
    const existingReg = await prisma.registration.findFirst({
      where: { email: emailLower, status: "pending" },
    });
    if (existingReg) {
      return res.status(409).json({ error: "Une demande avec cet email est déjà en attente" });
    }

    // Check duplicate in users
    const existingUser = await prisma.user.findUnique({ where: { email: emailLower } });
    if (existingUser) {
      return res.status(409).json({ error: "Un compte avec cet email existe déjà" });
    }

    const hashed = await bcrypt.hash(password, 12);
    const cvFileName = req.file ? req.file.filename : null;
    const reg = await prisma.registration.create({
      data: {
        nom: nom.trim(),
        prenom: prenom.trim(),
        email: emailLower,
        password: hashed,
        telephone: (telephone ?? "").trim(),
        adresse: (adresse ?? "").trim(),
        role,
        niveauEnseigne: niveauEnseigne ?? null,
        cvFileName,
      },
    });

    // Create notification for admin (server-side, no auth needed)
    await prisma.notification.create({
      data: {
        title: "Nouvelle demande d'inscription",
        message: `${prenom.trim()} ${nom.trim()} (${role === "teacher" ? "Enseignant" : "Élève"}) demande à rejoindre la plateforme.`,
        type: "warning",
        targetRoles: ["admin"],
      },
    });

    res.status(201).json(reg);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// PATCH /api/registrations/:id/accept — creates a User + sends acceptance email
router.patch("/:id/accept", auth, async (req, res) => {
  try {
    const reg = await prisma.registration.findUnique({ where: { id: req.params.id } });
    if (!reg) return res.status(404).json({ error: "Inscription non trouvée" });
    if (reg.status !== "pending") return res.status(400).json({ error: "Cette inscription a déjà été traitée" });

    // Check email not taken (edge case: another admin accepted between page load and click)
    const existingUser = await prisma.user.findUnique({ where: { email: reg.email } });
    if (existingUser) {
      return res.status(409).json({ error: "Un utilisateur avec cet email existe déjà" });
    }

    // Create the user
    await prisma.user.create({
      data: {
        name: `${reg.prenom} ${reg.nom}`,
        email: reg.email,
        password: reg.password, // already hashed
        role: reg.role,
        phone: reg.telephone,
        status: "active",
      },
    });

    // Mark registration as accepted
    await prisma.registration.update({
      where: { id: req.params.id },
      data: { status: "accepted" },
    });

    // Send acceptance email (async, don't block response)
    sendAcceptanceEmail(reg.email, `${reg.prenom} ${reg.nom}`);

    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// PATCH /api/registrations/:id/reject — sends rejection email
router.patch("/:id/reject", auth, async (req, res) => {
  try {
    const reg = await prisma.registration.findUnique({ where: { id: req.params.id } });
    if (!reg) return res.status(404).json({ error: "Inscription non trouvée" });
    if (reg.status !== "pending") return res.status(400).json({ error: "Cette inscription a déjà été traitée" });

    await prisma.registration.update({
      where: { id: req.params.id },
      data: { status: "rejected" },
    });

    // Send rejection email (async, don't block response)
    sendRejectionEmail(reg.email, `${reg.prenom} ${reg.nom}`);

    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

module.exports = router;
