const router = require("express").Router();
const prisma = require("../lib/prisma");
const auth = require("../middleware/auth");

// GET /api/users — list all teachers + students
router.get("/", auth, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      where: { role: { in: ["teacher", "student"] } },
      select: {
        id: true, name: true, email: true, role: true,
        niveau: true, matieres: true, status: true, createdAt: true, avatar: true,
      },
      orderBy: { createdAt: "desc" },
    });
    const mapped = users.map((u) => ({
      ...u,
      status: u.status === "active" ? "actif" : "archive",
    }));
    res.json(mapped);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// PATCH /api/users/:id/archive
router.patch("/:id/archive", auth, async (req, res) => {
  try {
    await prisma.user.update({ where: { id: req.params.id }, data: { status: "archived" } });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// PATCH /api/users/:id/restore
router.patch("/:id/restore", auth, async (req, res) => {
  try {
    await prisma.user.update({ where: { id: req.params.id }, data: { status: "active" } });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

module.exports = router;
