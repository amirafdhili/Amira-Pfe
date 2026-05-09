const router = require("express").Router();
const fs = require("fs/promises");
const path = require("path");
const mammoth = require("mammoth");
const { PDFParse } = require("pdf-parse");
const JSZip = require("jszip");
const prisma = require("../lib/prisma");
const auth = require("../middleware/auth");

function getGroqApiKey() {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || apiKey === "your-groq-api-key-here") {
    throw new Error("Clé API Groq non configurée. Ajoutez GROQ_API_KEY dans le fichier .env du backend.");
  }
  return apiKey;
}

async function generateQuizText(prompt) {
  const apiKey = getGroqApiKey();
  console.log(`[quiz/Groq] prompt length=${prompt.length} chars, key prefix=${apiKey.substring(0, 8)}...`);
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      max_tokens: 3000,
      temperature: 0.2,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error(`[quiz/Groq] HTTP ${response.status}:`, errText);
    throw new Error(`Erreur IA (status ${response.status}) : ${errText.substring(0, 200)}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content ?? "";
}

function decodeXmlEntities(text) {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function resolveCourseFilePath(fichierUrl) {
  if (!fichierUrl) return null;
  return path.join(__dirname, "../../", fichierUrl.replace(/^\//, ""));
}

async function extractPptxText(filePath) {
  const buffer = await fs.readFile(filePath);
  const zip = await JSZip.loadAsync(buffer);
  const slideNames = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  const slides = await Promise.all(
    slideNames.map(async (name) => {
      const xml = await zip.files[name].async("string");
      const matches = [...xml.matchAll(/<a:t[^>]*>(.*?)<\/a:t>/g)].map((match) => decodeXmlEntities(match[1]));
      return matches.join(" ");
    })
  );

  return slides.join("\n");
}

async function extractCourseText(cours) {
  const filePath = resolveCourseFilePath(cours.fichierUrl);
  if (!filePath) return "";

  try {
    switch (cours.typeFichier) {
      case "pdf": {
        const buffer = await fs.readFile(filePath);
        const parser = new PDFParse({ data: buffer });
        const result = await parser.getText();
        return result.text ?? "";
      }
      case "word": {
        const data = await mammoth.extractRawText({ path: filePath });
        return data.value ?? "";
      }
      case "pptx":
        return extractPptxText(filePath);
      default:
        return "";
    }
  } catch (err) {
    console.error("Course text extraction error:", err);
    return "";
  }
}

function stripQuestionsForClient(questions) {
  return (questions || []).map((question) => ({
    id: question.id,
    question: question.question,
    options: question.options,
  }));
}

function computeQuizScore(quiz, answers) {
  const questions = quiz.questions || [];
  let correct = 0;

  for (const question of questions) {
    if (answers[question.id] === question.correctAnswer) {
      correct += 1;
    }
  }

  return {
    score: questions.length > 0 ? Math.round((correct / questions.length) * 100) : 0,
    correct,
    total: questions.length,
  };
}

// POST /api/quizzes/group/:groupeId/generate-from-cours
router.post("/group/:groupeId/generate-from-cours", auth, async (req, res) => {
  try {
    if (req.user.role !== "teacher" && req.user.role !== "student") {
      return res.status(403).json({ error: "Accès refusé" });
    }

    const { groupeId } = req.params;
    const { coursId } = req.body;
    if (!coursId) return res.status(400).json({ error: "coursId requis" });

    const cours = await prisma.cours.findUnique({
      where: { id: coursId },
      include: {
        groupe: {
          select: {
            id: true,
            name: true,
            matiere: true,
            niveau: true,
            teacherId: true,
            students: { select: { studentId: true } },
          },
        },
      },
    });
    if (!cours) return res.status(404).json({ error: "Cours introuvable" });
    if (cours.groupeId !== groupeId) return res.status(400).json({ error: "Le cours ne correspond pas à ce groupe" });

    const canAccess = req.user.role === "teacher"
      ? cours.groupe.teacherId === req.user.id
      : cours.groupe.students.some((student) => student.studentId === req.user.id);
    if (!canAccess) return res.status(403).json({ error: "Accès refusé pour ce groupe" });

    const [courseText] = await Promise.all([
      extractCourseText(cours),
    ]);

    const group = cours.groupe;

    const extractedCourseContent = courseText.trim()
      ? courseText.trim().slice(0, 8000)
      : "";

    console.log(`[quiz/generate] cours="${cours.titre}" content=${extractedCourseContent.length} chars`);

    // Require actual content — do not generate quiz from empty course
    if (!extractedCourseContent) {
      return res.status(400).json({
        error: "Impossible de générer un quiz : le contenu de ce cours est vide. Vérifiez que le fichier PDF contient du texte sélectionnable.",
      });
    }

    // If no file content, build a subject description from metadata
    const subjectDescription = [
      cours.chapitre && `Chapitre : ${cours.chapitre}`,
      cours.description && `Description : ${cours.description}`,
    ].filter(Boolean).join("\n");

    const contentSection = extractedCourseContent
      ? `Voici le contenu complet du cours :\n\n${extractedCourseContent}`
      : `Le cours ne contient pas de fichier texte. Génère des questions sur le sujet "${cours.titre}" en ${group?.matiere ?? "cette matière"} au niveau ${group?.niveau ?? "scolaire"}${subjectDescription ? `.\n${subjectDescription}` : "."}`;

    const prompt = `Tu es un professeur expert qui crée un quiz pédagogique pour ses élèves.

${contentSection}

RÈGLES ABSOLUES — RESPECTE-LES STRICTEMENT :
1. Génère exactement 7 questions QCM basées UNIQUEMENT sur le contenu du cours ci-dessus.
2. Chaque question doit tester la compréhension d'un concept ou d'un fait du cours.
3. NE GÉNÈRE JAMAIS de questions sur : les noms de groupes, les noms d'enseignants, les dates d'évaluations, l'organisation administrative, ou toute information externe au cours.
4. Chaque question a exactement 4 options (préfixées "A. ", "B. ", "C. ", "D. ").
5. Une seule bonne réponse par question.
6. Toutes les questions et réponses doivent être en français.
7. Réponds UNIQUEMENT avec un objet JSON valide, sans texte avant ou après.

Format JSON attendu :
{
  "questions": [
    {
      "id": "q1",
      "question": "Question sur le contenu du cours ?",
      "options": ["A. ...", "B. ...", "C. ...", "D. ..."],
      "correctAnswer": "A. ..."
    }
  ]
}`;

    const rawText = await generateQuizText(prompt);

    // Extract JSON (model may wrap in markdown code blocks)
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error("No JSON in AI response:", rawText);
      return res.status(502).json({ error: "Format de réponse invalide depuis l'IA" });
    }

    const parsed = JSON.parse(jsonMatch[0]);
    const rawQuestions = parsed.questions || [];

    if (rawQuestions.length === 0) {
      return res.status(502).json({ error: "Aucune question générée par l'IA" });
    }

    const quiz = await prisma.quiz.create({
      data: {
        subjectId: `group:${groupeId}:cours:${coursId}`,
        title: `Quiz IA — ${group.name}`,
        questions: rawQuestions,
      },
    });

    res.json({
      quizId: quiz.id,
      titre: quiz.title,
      sourceCoursId: coursId,
      questions: stripQuestionsForClient(rawQuestions),
    });
  } catch (err) {
    console.error("AI quiz generation error:", err);
    const message = err instanceof Error ? err.message : "Erreur serveur lors de la génération du quiz";
    res.status(message.includes("clé IA configurée") ? 503 : 500).json({ error: message });
  }
});

// ─── POST /api/quizzes/group/:groupeId/generate-from-all-courses ──────────────
// Generates a quiz combining questions from ALL courses in the group, shuffled.

router.post("/group/:groupeId/generate-from-all-courses", auth, async (req, res) => {
  try {
    const { groupeId } = req.params;

    const group = await prisma.group.findUnique({
      where:   { id: groupeId },
      include: { students: { select: { studentId: true } } },
    });
    if (!group) return res.status(404).json({ error: "Groupe introuvable" });

    if (req.user.role === "student") {
      const isMember = group.students.some((s) => s.studentId === req.user.id);
      if (!isMember) return res.status(403).json({ error: "Accès refusé" });
    } else if (req.user.role === "teacher" && group.teacherId !== req.user.id) {
      return res.status(403).json({ error: "Accès refusé" });
    }

    const allCours = await prisma.cours.findMany({
      where:   { groupeId },
      orderBy: { creeLe: "asc" },
    });

    if (allCours.length === 0) {
      return res.status(400).json({ error: "Aucun cours disponible dans ce groupe" });
    }

    const coursTexts = await Promise.all(allCours.map((c) => extractCourseText(c)));

    const courseSections = allCours.map((c, i) => {
      const text = (coursTexts[i] || "").trim().slice(0, 4000);
      const meta = [
        `Titre : ${c.titre}`,
        c.chapitre    ? `Chapitre : ${c.chapitre}` : null,
        c.description ? `Description : ${c.description}` : null,
      ].filter(Boolean).join("\n");
      return `--- Cours ${i + 1} : ${c.titre} ---\n${meta}${text ? `\n\nContenu :\n${text}` : ""}`;
    }).join("\n\n");

    const questionsPerCours = Math.min(3, Math.max(1, Math.floor(12 / allCours.length)));
    const totalTarget       = Math.min(15, allCours.length * questionsPerCours);

    const prompt = `Tu es un professeur expert. Génère un quiz de ${totalTarget} questions QCM en français couvrant TOUS les cours suivants.

${courseSections}

RÈGLES ABSOLUES :
1. Répartis les questions équitablement (environ ${questionsPerCours} questions par cours).
2. Teste uniquement la compréhension des concepts, JAMAIS les noms de groupes, de professeurs, ou les informations administratives.
3. Exactement 4 options par question (sans préfixe A/B/C/D).
4. Une seule bonne réponse par question.
5. Toutes les questions et réponses en FRANÇAIS.
6. Réponds UNIQUEMENT avec un objet JSON valide, aucun texte avant ou après.

Format JSON attendu :
{
  "questions": [
    {
      "id": "q1",
      "question": "Question sur le contenu du cours ?",
      "options": ["Option 1", "Option 2", "Option 3", "Option 4"],
      "correctAnswer": "Option 1"
    }
  ]
}`;

    const rawText = await generateQuizText(prompt);

    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error("[generate-all] No JSON:", rawText.slice(0, 300));
      return res.status(502).json({ error: "Format de réponse invalide depuis l'IA" });
    }

    const parsed       = JSON.parse(jsonMatch[0]);
    const rawQuestions = parsed.questions || [];

    if (rawQuestions.length === 0) {
      return res.status(502).json({ error: "Aucune question générée par l'IA" });
    }

    // Fisher-Yates shuffle
    for (let i = rawQuestions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rawQuestions[i], rawQuestions[j]] = [rawQuestions[j], rawQuestions[i]];
    }
    rawQuestions.forEach((q, i) => { q.id = `q${i + 1}`; });

    const quiz = await prisma.quiz.create({
      data: {
        subjectId: `group:${groupeId}:all-courses`,
        title:     `Quiz global — ${group.name}`,
        questions: rawQuestions,
      },
    });

    res.json({
      quizId:    quiz.id,
      titre:     quiz.title,
      questions: stripQuestionsForClient(rawQuestions),
    });
  } catch (err) {
    console.error("[generate-all]", err);
    res.status(500).json({ error: "Erreur lors de la génération du quiz global" });
  }
});

// GET /api/quizzes/group/:groupeId/latest
router.get("/group/:groupeId/latest", auth, async (req, res) => {
  try {
    const quiz = await prisma.quiz.findFirst({
      where: { subjectId: { startsWith: `group:${req.params.groupeId}:` } },
      orderBy: { createdAt: "desc" },
    });

    if (!quiz) return res.status(404).json({ error: "Quiz non trouvé" });

    res.json({
      id: quiz.id,
      title: quiz.title,
      subjectId: quiz.subjectId,
      questions: stripQuestionsForClient(quiz.questions),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// POST /api/quizzes/:quizId/evaluate
router.post("/:quizId/evaluate", auth, async (req, res) => {
  try {
    const { answers } = req.body;
    const quiz = await prisma.quiz.findUnique({ where: { id: req.params.quizId } });
    if (!quiz) return res.status(404).json({ error: "Quiz non trouvé" });

    res.json(computeQuizScore(quiz, answers ?? {}));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});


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
