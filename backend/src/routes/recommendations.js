const router = require("express").Router();
const prisma = require("../lib/prisma");
const auth   = require("../middleware/auth");

// ─── Groq helper ──────────────────────────────────────────────────────────────

async function callGroq(prompt) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY non configuré");
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model:       "llama-3.3-70b-versatile",
      max_tokens:  512,
      temperature: 0.6,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!response.ok) throw new Error("Erreur Groq");
  const data = await response.json();
  return data.choices?.[0]?.message?.content ?? "";
}

// ─── GET /api/recommendations?studentId= ─────────────────────────────────────

router.get("/", auth, async (req, res) => {
  try {
    const where = {};
    if (req.query.studentId) where.studentId = req.query.studentId;
    const recs = await prisma.recommendation.findMany({ where, orderBy: { createdAt: "desc" } });
    res.json(recs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── POST /api/ai/recommendations/:studentId ─────────────────────────────────
// Generate Groq-based recommendations from weak evaluation results

router.post("/:studentId", auth, async (req, res) => {
  try {
    const { studentId } = req.params;

    // Get evaluation submissions where score < 11
    const weakSubmissions = await prisma.evaluationSubmission.findMany({
      where: {
        studentId,
        score: { not: null, lt: 11 },
      },
      include: {
        evaluation: {
          select: {
            titre: true,
            matiere: true,
            type: true,
            groupeId: true,
          },
        },
      },
      orderBy: { submittedAt: "desc" },
    });

    // Also check old Grade records for backwards compatibility
    const weakGrades = await prisma.grade.findMany({
      where: { studentId, note: { lt: 11 } },
    });

    if (weakSubmissions.length === 0 && weakGrades.length === 0) {
      // No weak results — create an encouragement recommendation
      const rec = await prisma.recommendation.create({
        data: {
          studentId,
          matiere: "Général",
          type:    "Approfondissement",
          titre:   "Continuez sur cette lancée !",
          description: "Vos résultats sont bons. Essayez des exercices plus avancés pour aller encore plus loin.",
          priority:    "basse",
          chapitres:   [],
        },
      });
      return res.json({ ok: true, created: 1 });
    }

    const created = [];

    for (const sub of weakSubmissions) {
      const eval_ = sub.evaluation;
      const score = sub.score;

      // Get cours from the same group for context
      const cours = await prisma.cours.findMany({
        where:  { groupeId: eval_.groupeId },
        select: { titre: true, chapitre: true, description: true },
        take:   5,
      });

      const coursContext = cours.length > 0
        ? cours.map((c) => `- ${c.titre}${c.chapitre ? ` (${c.chapitre})` : ""}`).join("\n")
        : "Aucun cours disponible.";

      const prompt = `Tu es un conseiller pédagogique bienveillant. Un élève a obtenu ${score}/20 à l'évaluation "${eval_.titre}" en ${eval_.matiere || "cette matière"}.

Cours disponibles dans ce module :
${coursContext}

Génère une recommandation personnalisée courte (2-3 phrases) en français, à la deuxième personne (tu/vous), pour aider cet élève à progresser. Cite les points à revoir en te basant sur les cours disponibles.
Réponds UNIQUEMENT avec la recommandation, sans titre ni formatage.`;

      const description = await callGroq(prompt).catch(() =>
        `Tu as eu des difficultés sur "${eval_.titre}". Nous te recommandons de revoir les cours associés et de refaire des exercices pratiques.`
      );

      const priority = score < 7 ? "haute" : score < 9 ? "moyenne" : "basse";

      const rec = await prisma.recommendation.create({
        data: {
          studentId,
          matiere:     eval_.matiere || "Général",
          type:        "Révision",
          titre:       `Revoir : ${eval_.titre}`,
          description: description.trim(),
          priority,
          chapitres:   cours.map((c) => c.titre),
        },
      });
      created.push(rec);
    }

    // Fill from old Grade records if nothing from submissions
    for (const g of weakGrades.slice(0, 3)) {
      const priority = g.note < 7 ? "haute" : g.note < 9 ? "moyenne" : "basse";
      const rec = await prisma.recommendation.create({
        data: {
          studentId,
          matiere:     g.type || "Général",
          type:        "Révision",
          titre:       `Revoir : ${g.titre}`,
          description: `Tu as obtenu ${g.note}/${g.sur} pour "${g.titre}". Revois ce chapitre et fais des exercices pratiques.`,
          priority,
          chapitres:   [g.titre],
        },
      });
      created.push(rec);
    }

    res.json({ ok: true, created: created.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── PATCH /api/recommendations/:id/done ─────────────────────────────────────

router.patch("/:id/done", auth, async (req, res) => {
  try {
    await prisma.recommendation.update({
      where: { id: req.params.id },
      data:  { done: req.body.done ?? true },
    });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

module.exports = router;

// GET /api/recommendations?studentId=
router.get("/", auth, async (req, res) => {
  try {
    const where = {};
    if (req.query.studentId) where.studentId = req.query.studentId;

    const recs = await prisma.recommendation.findMany({ where, orderBy: { createdAt: "desc" } });
    res.json(recs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// POST /api/ai/recommendations/:studentId — generate recommendations
router.post("/:studentId", auth, async (req, res) => {
  try {
    const { studentId } = req.params;

    // Get student grades to identify weak areas
    const grades = await prisma.grade.findMany({ where: { studentId } });

    // Group by matière extracted from titre
    const weakAreas = {};
    for (const g of grades) {
      const ratio = g.note / g.sur;
      if (ratio < 0.5) {
        const matiere = g.type || "Général";
        if (!weakAreas[matiere]) weakAreas[matiere] = [];
        weakAreas[matiere].push(g.titre);
      }
    }

    // Create recommendations for weak areas
    const created = [];
    for (const [matiere, titres] of Object.entries(weakAreas)) {
      const rec = await prisma.recommendation.create({
        data: {
          studentId,
          matiere,
          type: "Révision",
          titre: `Renforcement en ${matiere}`,
          description: `Réviser les chapitres liés à : ${titres.join(", ")}`,
          priority: "high",
          chapitres: titres,
        },
      });
      created.push(rec);
    }

    // If no weak areas, add a general recommendation
    if (created.length === 0) {
      const rec = await prisma.recommendation.create({
        data: {
          studentId,
          matiere: "Général",
          type: "Approfondissement",
          titre: "Continuez sur cette lancée !",
          description: "Vos résultats sont bons. Essayez des exercices plus avancés.",
          priority: "low",
          chapitres: [],
        },
      });
      created.push(rec);
    }

    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// PATCH /api/recommendations/:id/done
router.patch("/:id/done", auth, async (req, res) => {
  try {
    await prisma.recommendation.update({
      where: { id: req.params.id },
      data: { done: req.body.done ?? true },
    });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

module.exports = router;
