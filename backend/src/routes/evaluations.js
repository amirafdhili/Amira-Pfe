const router = require("express").Router();
const prisma = require("../lib/prisma");
const auth = require("../middleware/auth");

// GET /api/evaluations  (optional ?teacherId=)
router.get("/", auth, async (req, res) => {
  try {
    const where = {};
    if (req.query.teacherId) where.teacherId = req.query.teacherId;

    const evals = await prisma.evaluation.findMany({ where, orderBy: { createdAt: "desc" } });
    res.json(evals);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// POST /api/evaluations
router.post("/", auth, async (req, res) => {
  try {
    const { titre, matiere, type, date, participants, moyenneClasse, teacherId, groupe } = req.body;
    const evaluation = await prisma.evaluation.create({
      data: {
        titre, matiere, type, date,
        participants: participants ?? 0,
        moyenneClasse: moyenneClasse ?? null,
        teacherId: teacherId ?? null,
        groupe: groupe ?? null,
      },
    });
    res.status(201).json(evaluation);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// DELETE /api/evaluations/:id
router.delete("/:id", auth, async (req, res) => {
  try {
    await prisma.evaluation.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

module.exports = router;
