const router = require("express").Router();
const prisma = require("../lib/prisma");
const auth = require("../middleware/auth");

// GET /api/session-requests
router.get("/", auth, async (req, res) => {
  try {
    const requests = await prisma.sessionRequest.findMany({ orderBy: { createdAt: "desc" } });
    res.json(requests);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// POST /api/session-requests
router.post("/", auth, async (req, res) => {
  try {
    const { teacherId, teacherName, groupe, date, heure, salle } = req.body;
    const request = await prisma.sessionRequest.create({
      data: { teacherId, teacherName, groupe, date, heure, salle },
    });
    res.status(201).json(request);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// PATCH /api/session-requests/:id/status
router.patch("/:id/status", auth, async (req, res) => {
  try {
    const { status } = req.body;
    const statusMap = {
      "en_attente": "en_attente",
      "acceptée": "acceptee",
      "refusée": "refusee",
    };
    await prisma.sessionRequest.update({
      where: { id: req.params.id },
      data: { status: statusMap[status] || status },
    });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

module.exports = router;
