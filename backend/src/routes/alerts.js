const router = require("express").Router();
const prisma = require("../lib/prisma");
const auth = require("../middleware/auth");

// GET /api/alerts?teacherId=
router.get("/", auth, async (req, res) => {
  try {
    const { teacherId } = req.query;

    // Find students in teacher's validated groups
    let studentIds = [];
    if (teacherId) {
      const groups = await prisma.group.findMany({
        where: { teacherId, status: "validated" },
        include: { students: { select: { studentId: true } } },
      });
      studentIds = [...new Set(groups.flatMap((g) => g.students.map((s) => s.studentId)))];
    } else {
      // Admin: all students
      const students = await prisma.user.findMany({
        where: { role: "student", status: "active" },
        select: { id: true },
      });
      studentIds = students.map((s) => s.id);
    }

    // Calculate averages and find students below threshold (10/20)
    const alerts = [];
    for (const sid of studentIds) {
      const student = await prisma.user.findUnique({
        where: { id: sid },
        select: { id: true, name: true, niveau: true },
      });
      if (!student) continue;

      const grades = await prisma.grade.findMany({ where: { studentId: sid } });
      if (grades.length === 0) continue;

      const moyenne = grades.reduce((s, g) => s + (g.note / g.sur) * 20, 0) / grades.length;
      if (moyenne < 10) {
        // Find weak subjects
        const lacunes = [];
        const byType = {};
        for (const g of grades) {
          if (!byType[g.type]) byType[g.type] = [];
          byType[g.type].push(g.note / g.sur);
        }
        for (const [type, scores] of Object.entries(byType)) {
          const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
          if (avg < 0.5) lacunes.push(type);
        }

        alerts.push({
          id: student.id,
          name: student.name,
          niveau: student.niveau || "Non défini",
          moyenne: Math.round(moyenne * 10) / 10,
          lacunes: lacunes.length > 0 ? lacunes : ["Niveau général faible"],
          suggestion: lacunes.length > 0
            ? `Séance de rattrapage recommandée en ${lacunes.join(", ")}`
            : "Accompagnement personnalisé recommandé",
        });
      }
    }

    res.json(alerts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

module.exports = router;
