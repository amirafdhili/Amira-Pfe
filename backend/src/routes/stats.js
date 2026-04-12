const router = require("express").Router();
const prisma = require("../lib/prisma");
const auth = require("../middleware/auth");

// GET /api/stats/overview — admin dashboard
router.get("/overview", auth, async (req, res) => {
  try {
    const [totalStudents, totalTeachers, totalGroups, totalReservations] = await Promise.all([
      prisma.user.count({ where: { role: "student", status: "active" } }),
      prisma.user.count({ where: { role: "teacher", status: "active" } }),
      prisma.group.count({ where: { status: "validated" } }),
      prisma.reservation.count(),
    ]);

    // Progress per niveau
    const students = await prisma.user.findMany({
      where: { role: "student", status: "active" },
      select: { id: true, niveau: true },
    });
    const niveauxMap = {};
    for (const s of students) {
      const n = s.niveau || "Non défini";
      if (!niveauxMap[n]) niveauxMap[n] = { count: 0, total: 0 };
      niveauxMap[n].count++;
      const grades = await prisma.grade.findMany({ where: { studentId: s.id } });
      if (grades.length) {
        const avg = grades.reduce((sum, g) => sum + (g.note / g.sur) * 20, 0) / grades.length;
        niveauxMap[n].total += avg;
      }
    }

    const progressData = Object.entries(niveauxMap).map(([niveau, data]) => ({
      name: niveau,
      moyenne: data.count > 0 ? Math.round((data.total / data.count) * 10) / 10 : 0,
      effectif: data.count,
    }));

    // Evaluations per matière
    const evals = await prisma.evaluation.findMany({ select: { matiere: true, moyenneClasse: true } });
    const matiereMap = {};
    for (const e of evals) {
      if (!matiereMap[e.matiere]) matiereMap[e.matiere] = { count: 0, total: 0 };
      matiereMap[e.matiere].count++;
      if (e.moyenneClasse != null) matiereMap[e.matiere].total += e.moyenneClasse;
    }
    const matiereData = Object.entries(matiereMap).map(([matiere, data]) => ({
      name: matiere,
      moyenne: data.count > 0 ? Math.round((data.total / data.count) * 10) / 10 : 0,
      evaluations: data.count,
    }));

    res.json({
      totalStudents, totalTeachers, totalGroups, totalReservations,
      progressData, matiereData,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// GET /api/stats/student/:studentId
router.get("/student/:studentId", auth, async (req, res) => {
  try {
    const { studentId } = req.params;
    const grades = await prisma.grade.findMany({
      where: { studentId },
      orderBy: { date: "asc" },
    });
    const groupMemberships = await prisma.groupStudent.findMany({
      where: { studentId },
      include: { group: { select: { name: true, matiere: true } } },
    });
    const recommendations = await prisma.recommendation.findMany({
      where: { studentId },
    });
    const moyenne = grades.length > 0
      ? Math.round((grades.reduce((s, g) => s + (g.note / g.sur) * 20, 0) / grades.length) * 10) / 10
      : 0;

    // Build competences per matière from groups & grades
    const matiereMap = {};
    for (const m of groupMemberships) {
      const mat = m.group.matiere;
      if (!matiereMap[mat]) matiereMap[mat] = { total: 0, count: 0 };
    }
    for (const g of grades) {
      const mat = g.type || "Général";
      if (!matiereMap[mat]) matiereMap[mat] = { total: 0, count: 0 };
      matiereMap[mat].total += (g.note / g.sur) * 100;
      matiereMap[mat].count++;
    }
    const competences = Object.entries(matiereMap).map(([matiere, data]) => ({
      matiere,
      score: data.count > 0 ? Math.round(data.total / data.count) : 0,
    }));

    res.json({
      moyenne,
      totalEvaluations: grades.length,
      gradeHistory: grades.map((g) => ({
        titre: g.titre, note: g.note, sur: g.sur,
        matiere: g.type || "Général",
        date: g.date,
      })),
      competences,
      totalRecommendations: recommendations.length,
      activeRecommendations: recommendations.filter((r) => !r.done).length,
      progression: [],
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// GET /api/stats/teacher/:teacherId
router.get("/teacher/:teacherId", auth, async (req, res) => {
  try {
    const { teacherId } = req.params;
    const [groups, reservations, evals] = await Promise.all([
      prisma.group.count({ where: { teacherId, status: "validated" } }),
      prisma.reservation.count({ where: { teacherId } }),
      prisma.evaluation.count({ where: { teacherId } }),
    ]);

    res.json({
      totalGroups: groups,
      totalSeances: reservations,
      totalEvaluations: evals,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

module.exports = router;
