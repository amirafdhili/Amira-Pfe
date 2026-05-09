const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const prisma = require("../lib/prisma");
const { sendPasswordResetEmail, sendArchivedLoginAttemptEmail } = require("../lib/email");

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email et mot de passe requis" });
    }

    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user) {
      return res.status(401).json({ error: "invalid_credentials" });
    }

    if (user.status === "pending") {
      return res.status(403).json({ error: "account_pending" });
    }
    if (user.status === "archived") {
      // Fire-and-forget: notify admin via DB notification + email
      (async () => {
        try {
          const admin = await prisma.user.findFirst({ where: { role: "admin" } });
          const attemptTime = new Date().toLocaleString("fr-FR");
          await prisma.notification.create({
            data: {
              title: "Tentative de connexion — compte archivé",
              message: `${user.name} (${user.email}) a tenté de se connecter le ${attemptTime}. Son compte est archivé.`,
              type: "warning",
              targetRoles: ["admin"],
              targetUserId: user.id,
            },
          });
          if (admin) {
            const frontendUrl = process.env.FRONTEND_URL || "http://localhost:8081";
            const restoreLink = `${frontendUrl}/admin/teachers?restore=${user.id}`;
            sendArchivedLoginAttemptEmail(admin.email, admin.name, user.name, user.email, attemptTime, restoreLink);
          }
        } catch (notifyErr) {
          console.error("Failed to notify admin of archived login attempt:", notifyErr);
        }
      })();
      return res.status(403).json({ error: "account_archived" });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(401).json({ error: "invalid_credentials" });
    }

    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    const { password: _, resetToken: _rt, resetTokenExpiry: _rte, ...safeUser } = user;
    res.json({ user: safeUser, token });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// POST /api/auth/forgot-password
router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: "Email requis" });
    }

    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });

    // Always return success to prevent email enumeration
    if (!user) {
      return res.json({ ok: true });
    }

    // Generate a secure random token
    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await prisma.user.update({
      where: { id: user.id },
      data: { resetToken, resetTokenExpiry },
    });

    // Build reset link (frontend URL)
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:8083";
    const resetLink = `${frontendUrl}/reset-password?token=${resetToken}`;

    await sendPasswordResetEmail(user.email, user.name, resetLink);

    res.json({ ok: true });
  } catch (err) {
    console.error("Forgot password error:", err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// POST /api/auth/reset-password
router.post("/reset-password", async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) {
      return res.status(400).json({ error: "Token et nouveau mot de passe requis" });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: "Le mot de passe doit contenir au moins 6 caractères" });
    }

    const user = await prisma.user.findUnique({ where: { resetToken: token } });
    if (!user || !user.resetTokenExpiry || user.resetTokenExpiry < new Date()) {
      return res.status(400).json({ error: "Lien invalide ou expiré. Veuillez refaire une demande." });
    }

    const hashed = await bcrypt.hash(password, 12);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashed,
        resetToken: null,
        resetTokenExpiry: null,
      },
    });

    res.json({ ok: true });
  } catch (err) {
    console.error("Reset password error:", err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

module.exports = router;
