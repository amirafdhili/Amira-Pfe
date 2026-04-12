const router = require("express").Router();
const prisma = require("../lib/prisma");
const auth = require("../middleware/auth");

// GET /api/student-progress?studentId=
router.get("/", auth, async (req, res) => {
  try {
    const { studentId } = req.query;
    if (!studentId) return res.status(400).json({ error: "studentId requis" });

    const [grades, attendances, quizAttempts, recommendations] = await Promise.all([
      prisma.grade.findMany({ where: { studentId }, orderBy: { date: "asc" } }),
      prisma.attendance.findMany({ where: { studentId } }),
      prisma.quizAttempt.findMany({ where: { studentId }, include: { quiz: { select: { subjectId: true } } } }),
      prisma.recommendation.findMany({ where: { studentId } }),
    ]);

    const moyenne = grades.length > 0
      ? Math.round((grades.reduce((s, g) => s + (g.note / g.sur) * 20, 0) / grades.length) * 10) / 10
      : 0;

    const totalPresent = attendances.filter((a) => a.present).length;
    const attendanceRate = attendances.length > 0
      ? Math.round((totalPresent / attendances.length) * 100)
      : 100;

    const quizAvg = quizAttempts.length > 0
      ? Math.round(quizAttempts.reduce((s, a) => s + (a.score || 0), 0) / quizAttempts.length)
      : 0;

    res.json({
      moyenne,
      totalGrades: grades.length,
      attendanceRate,
      totalSessions: attendances.length,
      quizAverage: quizAvg,
      totalQuizzes: quizAttempts.length,
      recommendationsDone: recommendations.filter((r) => r.done).length,
      totalRecommendations: recommendations.length,
      gradeHistory: grades.map((g) => ({
        date: g.date, note: g.note, sur: g.sur, titre: g.titre,
      })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

module.exports = router;
