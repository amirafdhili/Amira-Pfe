const router   = require("express").Router();
const multer   = require("multer");
const path     = require("path");
const fsSync   = require("fs");
const fs       = require("fs/promises");
const { PDFParse } = require("pdf-parse");
const prisma   = require("../lib/prisma");
const auth     = require("../middleware/auth");

// ─── Multer – evaluation PDFs ─────────────────────────────────────────────────

const evalStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const dir = path.join(__dirname, "../../uploads/evaluations");
    fsSync.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname).toLowerCase());
  },
});

const upload = multer({
  storage: evalStorage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (path.extname(file.originalname).toLowerCase() === ".pdf") cb(null, true);
    else cb(new Error("Seuls les fichiers PDF sont acceptés"));
  },
});

// ─── Groq helper ──────────────────────────────────────────────────────────────

async function callGroq(prompt, systemMessage = null) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY non configuré");
  const messages = systemMessage
    ? [{ role: "system", content: systemMessage }, { role: "user", content: prompt }]
    : [{ role: "user", content: prompt }];
  console.log(`[eval/Groq] prompt=${prompt.length} chars, key prefix=${apiKey.substring(0, 8)}...`);
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      max_tokens: 3000,
      temperature: 0.3,
      messages,
    }),
  });
  if (!response.ok) {
    const errBody = await response.text();
    console.error(`[eval/Groq] HTTP ${response.status}:`, errBody);
    throw new Error(`Erreur IA (status ${response.status}) : ${errBody.substring(0, 200)}`);
  }
  const data = await response.json();
  return data.choices?.[0]?.message?.content ?? "";
}

async function extractPdfText(filePath) {
  try {
    const buffer = await fs.readFile(filePath);
    const parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    return (result.text || "").substring(0, 15000);
  } catch {
    return "";
  }
}

async function extractQuestionsFromPdf(pdfText, titre) {
  const hasPdfContent = pdfText && pdfText.trim().length > 50;
  console.log(`[PDF Extract] hasPdfContent=${hasPdfContent}, chars=${pdfText ? pdfText.trim().length : 0}, titre="${titre}"`);
  if (hasPdfContent) console.log(`[PDF Extract] First 200 chars: ${pdfText.trim().substring(0, 200)}`);

  const systemMessage = `Tu es un générateur de questions de contrôle strict. Tu dois OBLIGATOIREMENT :
1. Te baser UNIQUEMENT sur le contenu académique/technique fourni par l'utilisateur.
2. Générer des questions sur les CONCEPTS, DÉFINITIONS et EXERCICES du document fourni.
3. NE JAMAIS générer de questions sur "l'évaluation", "la pédagogie", "les méthodes d'enseignement" ou tout sujet meta.
4. Répondre UNIQUEMENT avec un tableau JSON valide, zéro texte avant ou après.`;

  let userPrompt;
  if (hasPdfContent) {
    userPrompt = `Voici le contenu exact d'un document académique :
---
${pdfText.trim().substring(0, 12000)}
---

Génère entre 6 et 10 questions de contrôle sur ce document. Les questions doivent porter STRICTEMENT sur le contenu ci-dessus (concepts, syntaxe, exemples, définitions, exercices).
Mélange QCM (type "mcq") et questions ouvertes (type "open").

Format JSON UNIQUEMENT :
[
  {
    "id": "q1",
    "question": "Question sur le contenu",
    "type": "mcq",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": "Option A"
  },
  {
    "id": "q2",
    "question": "Question ouverte sur le contenu",
    "type": "open",
    "options": [],
    "correctAnswer": "Éléments de réponse attendus"
  }
]`;
  } else {
    userPrompt = `Crée un test sur la matière suivante : "${titre}".
Génère entre 6 et 10 questions de contrôle cohérentes avec ce titre. Mélange QCM et questions ouvertes.

Format JSON UNIQUEMENT :
[
  {
    "id": "q1",
    "question": "Question sur la matière",
    "type": "mcq",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": "Option A"
  }
]`;
  }

  const text = await callGroq(userPrompt, systemMessage);
  const jsonMatch = text.match(/\[[\s\S]*\]/);
  if (!jsonMatch) throw new Error("L'IA n'a pas pu générer des questions valides");
  return JSON.parse(jsonMatch[0]);
}

// ─── GET /api/evaluations ─────────────────────────────────────────────────────

router.get("/", auth, async (req, res) => {
  try {
    const where = {};
    if (req.query.teacherId) where.teacherId = req.query.teacherId;
    if (req.query.groupeId)  where.groupeId  = req.query.groupeId;
    // Students only see confirmed evaluations
    if (req.user.role === "student") where.confirmed = true;

    const evals = await prisma.evaluation.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { submissions: { select: { score: true } } },
    });

    const result = evals.map((e) => {
      const subs   = e.submissions || [];
      const scored = subs.filter((s) => s.score != null);
      return {
        id:               e.id,
        titre:            e.titre,
        matiere:          e.matiere,
        type:             e.type,
        date:             e.date,
        groupeId:         e.groupeId,
        groupe:           e.groupe,
        teacherId:        e.teacherId,
        createdAt:        e.createdAt,
        fichierUrl:       e.fichierUrl,
        timeLimitMinutes: e.timeLimitMinutes,
        confirmed:        e.confirmed,
        hasQuestions:     Array.isArray(e.questions) && e.questions.length > 0,
        participants:     subs.length,
        moyenneClasse:    scored.length > 0
          ? Math.round((scored.reduce((s, x) => s + x.score, 0) / scored.length) * 10) / 10
          : null,
      };
    });

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── GET /api/evaluations/:id ─────────────────────────────────────────────────

router.get("/:id", auth, async (req, res) => {
  try {
    const evaluation = await prisma.evaluation.findUnique({
      where: { id: req.params.id },
      include: {
        submissions: {
          where: req.user.role === "student" ? { studentId: req.user.id } : undefined,
          select: { id: true, score: true, submittedAt: true },
        },
      },
    });
    if (!evaluation) return res.status(404).json({ error: "Évaluation introuvable" });

    const mySubmission = req.user.role === "student"
      ? (evaluation.submissions[0] || null)
      : null;

    const questions = (evaluation.questions || []).map((q) => {
      if (req.user.role === "student") {
        // eslint-disable-next-line no-unused-vars
        const { correctAnswer, ...rest } = q;
        return rest;
      }
      return q;
    });

    res.json({
      id:               evaluation.id,
      titre:            evaluation.titre,
      matiere:          evaluation.matiere,
      type:             evaluation.type,
      date:             evaluation.date,
      groupeId:         evaluation.groupeId,
      groupe:           evaluation.groupe,
      fichierUrl:       evaluation.fichierUrl,
      timeLimitMinutes: evaluation.timeLimitMinutes,
      questions,
      mySubmission,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── POST /api/evaluations ────────────────────────────────────────────────────

router.post("/", auth, upload.single("fichier"), async (req, res) => {
  try {
    if (req.user.role !== "teacher") {
      return res.status(403).json({ error: "Réservé aux enseignants" });
    }

    const { titre, matiere, type, date, groupeId, groupe, timeLimitMinutes, importAsIs } = req.body;
    if (!titre) return res.status(400).json({ error: "Le titre est requis" });

    let fichierUrl = null;
    let questions  = [];

    if (req.file) {
      fichierUrl = `/uploads/evaluations/${req.file.filename}`;
      if (importAsIs !== "true") {
        // AI extraction only when teacher did NOT choose "import as-is"
        try {
          const pdfText = await extractPdfText(req.file.path);
          questions = await extractQuestionsFromPdf(pdfText, titre);
        } catch (aiErr) {
          console.error("AI question extraction failed:", aiErr);
          questions = [];
        }
      }
    }

    // Import-as-is → confirm directly; AI questions → teacher reviews first
    const needsConfirmation = questions.length > 0 && importAsIs !== "true";

    const evaluation = await prisma.evaluation.create({
      data: {
        titre,
        matiere:          matiere || "",
        type:             type    || "Évaluation",
        date:             date    || new Date().toISOString().split("T")[0],
        participants:     0,
        moyenneClasse:    null,
        teacherId:        req.user.id,
        groupe:           groupe   || null,
        groupeId:         groupeId || null,
        fichierUrl,
        timeLimitMinutes: timeLimitMinutes ? parseInt(timeLimitMinutes) : 60,
        questions,
        confirmed:        !needsConfirmation,
      },
    });

    res.status(201).json({
      ...evaluation,
      hasQuestions: questions.length > 0,
      participants: 0,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── PATCH /api/evaluations/:id/questions ────────────────────────────────────
// Teacher edits questions before confirming

router.patch("/:id/questions", auth, async (req, res) => {
  try {
    if (req.user.role !== "teacher") return res.status(403).json({ error: "Accès refusé" });
    const evaluation = await prisma.evaluation.findUnique({ where: { id: req.params.id } });
    if (!evaluation) return res.status(404).json({ error: "Évaluation introuvable" });
    if (evaluation.teacherId !== req.user.id) return res.status(403).json({ error: "Accès refusé" });

    const { questions } = req.body;
    if (!Array.isArray(questions)) return res.status(400).json({ error: "questions doit être un tableau" });

    const updated = await prisma.evaluation.update({
      where: { id: req.params.id },
      data:  { questions },
    });
    res.json({ ok: true, questions: updated.questions });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── POST /api/evaluations/:id/confirm ───────────────────────────────────────
// Teacher confirms evaluation → becomes visible to students

router.post("/:id/confirm", auth, async (req, res) => {
  try {
    if (req.user.role !== "teacher") return res.status(403).json({ error: "Accès refusé" });
    const evaluation = await prisma.evaluation.findUnique({ where: { id: req.params.id } });
    if (!evaluation) return res.status(404).json({ error: "Évaluation introuvable" });
    if (evaluation.teacherId !== req.user.id) return res.status(403).json({ error: "Accès refusé" });

    await prisma.evaluation.update({
      where: { id: req.params.id },
      data:  { confirmed: true },
    });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── POST /api/evaluations/:id/submit ────────────────────────────────────────

router.post("/:id/submit", auth, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({ error: "Réservé aux étudiants" });
    }

    const evaluation = await prisma.evaluation.findUnique({ where: { id: req.params.id } });
    if (!evaluation) return res.status(404).json({ error: "Évaluation introuvable" });

    const existing = await prisma.evaluationSubmission.findUnique({
      where: {
        evaluationId_studentId: {
          evaluationId: req.params.id,
          studentId:    req.user.id,
        },
      },
    });
    if (existing) return res.status(409).json({ error: "Vous avez déjà soumis cette évaluation" });

    const { answers = {}, tabSwitchCount = 0 } = req.body;
    const questions = Array.isArray(evaluation.questions) ? evaluation.questions : [];

    let mcqCorrect = 0;
    let mcqTotal   = 0;
    for (const q of questions) {
      if (q.type === "mcq") {
        mcqTotal++;
        if (answers[q.id] === q.correctAnswer) mcqCorrect++;
      }
    }

    let score = null;
    if (questions.length > 0) {
      const openCount = questions.filter((q) => q.type === "open").length;
      if (mcqTotal > 0 && openCount === 0) {
        score = Math.round((mcqCorrect / mcqTotal) * 20 * 10) / 10;
      } else if (mcqTotal > 0) {
        const mcqShare = mcqTotal / questions.length;
        score = Math.round((mcqCorrect / mcqTotal) * mcqShare * 20 * 10) / 10;
      }
    }

    const submission = await prisma.evaluationSubmission.create({
      data: {
        evaluationId:  req.params.id,
        studentId:     req.user.id,
        answers,
        score,
        tabSwitchCount,
      },
    });

    if (score !== null) {
      await prisma.grade.create({
        data: {
          studentId: req.user.id,
          titre:     evaluation.titre,
          type:      evaluation.type,
          date:      evaluation.date,
          note:      score,
          sur:       20,
        },
      }).catch(console.error);
    }

    res.json({ score, mcqCorrect, mcqTotal, submissionId: submission.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── GET /api/evaluations/:id/submissions ────────────────────────────────────

router.get("/:id/submissions", auth, async (req, res) => {
  try {
    if (req.user.role !== "teacher") return res.status(403).json({ error: "Accès refusé" });

    const submissions = await prisma.evaluationSubmission.findMany({
      where:   { evaluationId: req.params.id },
      include: { student: { select: { id: true, name: true, email: true } } },
      orderBy: { submittedAt: "desc" },
    });

    // Expose teacherComment from answers JSON
    const mapped = submissions.map((s) => ({
      ...s,
      teacherComment: s.answers?._teacherComment ?? null,
    }));

    res.json(mapped);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── GET /api/evaluations/:id/my-review ──────────────────────────────────────
// Student reviews their own submitted answers + correct answers (after submission)

router.get("/:id/my-review", auth, async (req, res) => {
  try {
    if (req.user.role !== "student") return res.status(403).json({ error: "Accès refusé" });

    const evaluation = await prisma.evaluation.findUnique({ where: { id: req.params.id } });
    if (!evaluation) return res.status(404).json({ error: "Évaluation introuvable" });

    const submission = await prisma.evaluationSubmission.findUnique({
      where: {
        evaluationId_studentId: {
          evaluationId: req.params.id,
          studentId:    req.user.id,
        },
      },
    });
    if (!submission) return res.status(404).json({ error: "Vous n'avez pas encore soumis cette évaluation" });

    res.json({
      evaluation: {
        id:         evaluation.id,
        titre:      evaluation.titre,
        type:       evaluation.type,
        fichierUrl: evaluation.fichierUrl ?? null,
        questions:  evaluation.questions || [],
      },
      submission: {
        answers:        submission.answers,
        score:          submission.score,
        teacherComment: submission.answers?._teacherComment ?? null,
        submittedAt:    submission.submittedAt,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── DELETE /api/evaluations/:id ─────────────────────────────────────────────

router.delete("/:id", auth, async (req, res) => {
  try {
    const eval_ = await prisma.evaluation.findUnique({ where: { id: req.params.id } });
    if (!eval_) return res.status(404).json({ error: "Évaluation introuvable" });

    if (req.user.role !== "teacher" || eval_.teacherId !== req.user.id) {
      return res.status(403).json({ error: "Accès refusé" });
    }

    if (eval_.fichierUrl) {
      const filePath = path.join(__dirname, "../../", eval_.fichierUrl.replace(/^\//, ""));
      fs.unlink(filePath).catch(() => {});
    }

    await prisma.evaluation.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── POST /api/evaluations/:subId/ai-grade-suggestion ────────────────────────
// Teacher requests an AI grading suggestion for a file-based submission.

router.post("/:subId/ai-grade-suggestion", auth, async (req, res) => {
  try {
    if (req.user.role !== "teacher") return res.status(403).json({ error: "Accès refusé" });

    const submission = await prisma.evaluationSubmission.findUnique({
      where:   { id: req.params.subId },
      include: { evaluation: { select: { titre: true, type: true, teacherId: true } } },
    });
    if (!submission) return res.status(404).json({ error: "Soumission introuvable" });
    if (submission.evaluation.teacherId !== req.user.id)
      return res.status(403).json({ error: "Accès refusé" });

    const studentAnswer = submission.answers?.open_answer ?? "";
    const evalTitle     = submission.evaluation.titre ?? "Évaluation";

    const systemPrompt = "You are helping a professor grade a student answer. Be fair, constructive, and respond in French.";
    const userPrompt   =
      `Évaluation : ${evalTitle}\n` +
      `Réponse de l'étudiant : ${studentAnswer || "(aucune réponse)"}\n\n` +
      `En vous basant sur une note sur 20 :\n` +
      `1. Proposez une note (exemple : 14/20)\n` +
      `2. Donnez une courte justification (2-3 phrases)\n` +
      `3. Dites ce qui était bien et ce qui manquait`;

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) return res.status(500).json({ error: "GROQ_API_KEY non configuré" });

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method:  "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model:       "llama-3.3-70b-versatile",
        max_tokens:  800,
        temperature: 0.3,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user",   content: userPrompt   },
        ],
      }),
    });
    if (!response.ok) {
      const errBody = await response.text();
      console.error("[Groq grade-suggestion]", response.status, errBody);
      return res.status(502).json({ error: `Erreur IA (${response.status})` });
    }
    const data       = await response.json();
    const suggestion = data.choices?.[0]?.message?.content ?? "";

    // Try to extract the numeric score from the first line mentioning "X/20"
    const scoreMatch = suggestion.match(/\b(\d{1,2}(?:[.,]\d)?)\s*\/\s*20\b/);
    const suggestedScore = scoreMatch ? parseFloat(scoreMatch[1].replace(",", ".")) : null;

    res.json({ suggestion, suggestedScore });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── PATCH /api/evaluations/:subId/grade ─────────────────────────────────────
// Teacher validates a score (and optional comment) for a submission.

router.patch("/:subId/grade", auth, async (req, res) => {
  try {
    if (req.user.role !== "teacher") return res.status(403).json({ error: "Accès refusé" });

    const { score, teacherComment } = req.body;
    if (score == null || isNaN(Number(score)) || Number(score) < 0 || Number(score) > 20)
      return res.status(400).json({ error: "Note invalide (valeur entre 0 et 20)" });

    const submission = await prisma.evaluationSubmission.findUnique({
      where:   { id: req.params.subId },
      include: { evaluation: { select: { teacherId: true, titre: true, type: true, date: true } } },
    });
    if (!submission) return res.status(404).json({ error: "Soumission introuvable" });
    if (submission.evaluation.teacherId !== req.user.id)
      return res.status(403).json({ error: "Accès refusé" });

    const numScore = Math.round(Number(score) * 10) / 10;

    // Merge teacherComment into answers JSON (avoids schema column dependency)
    const currentAnswers = submission.answers ?? {};
    const updatedAnswers = teacherComment
      ? { ...currentAnswers, _teacherComment: teacherComment.trim() }
      : { ...currentAnswers, _teacherComment: null };

    await prisma.evaluationSubmission.update({
      where: { id: req.params.subId },
      data:  { score: numScore, answers: updatedAnswers },
    });

    // Update the grade record so the student sees the note in their grade book
    const existingGrade = await prisma.grade.findFirst({
      where: { studentId: submission.studentId, titre: submission.evaluation.titre },
    });
    if (existingGrade) {
      await prisma.grade.update({
        where: { id: existingGrade.id },
        data:  { note: numScore },
      });
    } else {
      await prisma.grade.create({
        data: {
          studentId: submission.studentId,
          titre:     submission.evaluation.titre,
          type:      submission.evaluation.type,
          date:      submission.evaluation.date,
          note:      numScore,
          sur:       20,
        },
      });
    }

    res.json({ ok: true, score: numScore });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

module.exports = router;
