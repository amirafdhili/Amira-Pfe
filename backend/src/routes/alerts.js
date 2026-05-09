const router = require("express").Router();
const prisma = require("../lib/prisma");
const auth = require("../middleware/auth");

// GET /api/alerts?teacherId=
router.get("/", auth, async (req, res) => {
  try {
    const { teacherId } = req.query;

    // Get teacher's confirmed groups (or all if admin)
    let groupIds = [];
    if (teacherId) {
      const groups = await prisma.group.findMany({
        where: { teacherId, status: "confirme" },
        select: { id: true, name: true, matiere: true },
      });
      groupIds = groups.map((g) => g.id);
    }

    // Fetch all evaluation submissions with score < 11 for those groups
    const whereEval = teacherId ? { groupeId: { in: groupIds } } : {};
    const evaluations = await prisma.evaluation.findMany({
      where: whereEval,
      select: { id: true, titre: true, groupeId: true, groupe: true },
    });

    const evalIds = evaluations.map((e) => e.id);
    const evalMap = Object.fromEntries(evaluations.map((e) => [e.id, e]));

    const submissions = await prisma.evaluationSubmission.findMany({
      where: {
        evaluationId: { in: evalIds },
        score:        { not: null, lt: 11 },
      },
      include: {
        student: { select: { id: true, name: true, email: true, niveau: true } },
      },
      orderBy: { submittedAt: "desc" },
    });

    const alerts = submissions.map((s) => ({
      id:            s.id,
      studentId:     s.studentId,
      studentName:   s.student.name,
      studentEmail:  s.student.email,
      niveau:        s.student.niveau || "—",
      score:         s.score,
      evaluationId:  s.evaluationId,
      evaluationTitle: evalMap[s.evaluationId]?.titre ?? "—",
      groupe:        evalMap[s.evaluationId]?.groupe ?? "—",
      tabSwitches:   s.tabSwitchCount,
      submittedAt:   s.submittedAt,
    }));

    res.json(alerts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

module.exports = router;
