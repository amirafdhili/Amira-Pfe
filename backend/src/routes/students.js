const router = require("express").Router();
const prisma = require("../lib/prisma");
const auth = require("../middleware/auth");

// GET /api/students
router.get("/", auth, async (req, res) => {
  try {
    const students = await prisma.user.findMany({
      where: { role: "student" },
      select: {
        id: true, name: true, email: true, niveau: true,
        matieres: true, status: true, avatar: true,
      },
      orderBy: { createdAt: "desc" },
    });

    // Calculate average grade per student
    const result = await Promise.all(
      students.map(async (s) => {
        const grades = await prisma.grade.findMany({ where: { studentId: s.id } });
        const moyenne = grades.length > 0
          ? grades.reduce((sum, g) => sum + (g.note / g.sur) * 20, 0) / grades.length
          : 0;
        return {
          id: s.id,
          name: s.name,
          email: s.email,
          niveau: s.niveau ?? "",
          matieres: s.matieres,
          moyenne: Math.round(moyenne * 10) / 10,
          status: s.status === "active" ? "actif" : "archive",
          avatar: s.avatar,
        };
      })
    );
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// PATCH /api/students/:id/archive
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
