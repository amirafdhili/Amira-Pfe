const router = require("express").Router();
const prisma = require("../lib/prisma");
const auth = require("../middleware/auth");

// GET /api/quizzes/student/:studentId
router.get("/student/:studentId", auth, async (req, res) => {
  try {
    const attempts = await prisma.quizAttempt.findMany({
      where: { studentId: req.params.studentId },
      include: { quiz: { select: { id: true, title: true, subjectId: true } } },
      orderBy: { createdAt: "desc" },
    });
    const result = attempts.map((a) => ({
      id: a.quiz.id,
      title: a.quiz.title,
      subjectId: a.quiz.subjectId,
      score: a.score,
      timeTaken: a.timeTaken,
      completedAt: a.createdAt,
    }));
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// POST /api/quizzes/generate
router.post("/generate", auth, async (req, res) => {
  try {
    const { student_id, subject_id, num_questions } = req.body;
    // Generate simple quiz (in production, this would call AI)
    const questions = Array.from({ length: num_questions || 5 }, (_, i) => ({
      id: `q${i + 1}`,
      question: `Question ${i + 1} en ${subject_id}`,
      options: ["Option A", "Option B", "Option C", "Option D"],
      correctAnswer: "Option A",
    }));

    const quiz = await prisma.quiz.create({
      data: {
        subjectId: subject_id,
        title: `Quiz - ${subject_id}`,
        questions,
      },
    });
    res.status(201).json({
      id: quiz.id, title: quiz.title,
      subjectId: quiz.subjectId,
      questions: questions.map((q) => ({
        id: q.id, question: q.question, options: q.options,
        // Don't send correctAnswer to client
      })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// GET /api/quizzes/:quizId
router.get("/:quizId", auth, async (req, res) => {
  try {
    const quiz = await prisma.quiz.findUnique({ where: { id: req.params.quizId } });
    if (!quiz) return res.status(404).json({ error: "Quiz non trouvé" });

    const questions = (quiz.questions || []).map((q) => ({
      id: q.id, question: q.question, options: q.options,
    }));
    res.json({ id: quiz.id, title: quiz.title, subjectId: quiz.subjectId, questions });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// POST /api/quizzes/:quizId/submit
router.post("/:quizId/submit", auth, async (req, res) => {
  try {
    const { student_id, answers, time_taken } = req.body;
    const quiz = await prisma.quiz.findUnique({ where: { id: req.params.quizId } });
    if (!quiz) return res.status(404).json({ error: "Quiz non trouvé" });

    // Calculate score
    const questions = quiz.questions || [];
    let correct = 0;
    for (const q of questions) {
      if (answers[q.id] === q.correctAnswer) correct++;
    }
    const score = questions.length > 0 ? Math.round((correct / questions.length) * 100) : 0;

    const attempt = await prisma.quizAttempt.create({
      data: {
        quizId: quiz.id,
        studentId: student_id || req.user.id,
        answers,
        score,
        timeTaken: time_taken || 0,
      },
    });

    res.json({
      attemptId: attempt.id,
      score,
      correct,
      total: questions.length,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// GET /api/quizzes/student/:studentId/progress
router.get("/student/:studentId/progress", auth, async (req, res) => {
  try {
    const attempts = await prisma.quizAttempt.findMany({
      where: { studentId: req.params.studentId },
      include: { quiz: { select: { subjectId: true } } },
      orderBy: { createdAt: "asc" },
    });

    const bySubject = {};
    for (const a of attempts) {
      const subj = a.quiz.subjectId;
      if (!bySubject[subj]) bySubject[subj] = [];
      bySubject[subj].push({ score: a.score, date: a.createdAt });
    }

    res.json({
      totalAttempts: attempts.length,
      averageScore: attempts.length > 0
        ? Math.round(attempts.reduce((s, a) => s + (a.score || 0), 0) / attempts.length)
        : 0,
      bySubject,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

module.exports = router;
