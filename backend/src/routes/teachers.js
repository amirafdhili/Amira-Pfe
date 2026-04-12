const router = require("express").Router();
const prisma = require("../lib/prisma");
const auth = require("../middleware/auth");

// GET /api/teachers
router.get("/", auth, async (req, res) => {
  try {
    const teachers = await prisma.user.findMany({
      where: { role: "teacher" },
      select: {
        id: true, name: true, email: true, matieres: true, status: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const result = await Promise.all(
      teachers.map(async (t) => {
        const groupCount = await prisma.group.count({ where: { teacherId: t.id, status: "validated" } });
        const seanceCount = await prisma.reservation.count({ where: { teacherId: t.id } });
        return {
          id: t.id,
          name: t.name,
          email: t.email,
          matieres: t.matieres,
          groupes: groupCount,
          seances: seanceCount,
          status: t.status === "active" ? "actif" : "archive",
        };
      })
    );
    res.json(result);
  } catch (err) {
    console.error(err);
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

module.exports = router;
