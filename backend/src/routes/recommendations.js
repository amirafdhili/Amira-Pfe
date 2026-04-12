const router = require("express").Router();
const prisma = require("../lib/prisma");
const auth = require("../middleware/auth");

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
