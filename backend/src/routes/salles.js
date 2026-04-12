const router = require("express").Router();
const prisma = require("../lib/prisma");
const auth = require("../middleware/auth");

// GET /api/salles — list all rooms
router.get("/", auth, async (_req, res) => {
  try {
    const salles = await prisma.salle.findMany({ orderBy: { nom: "asc" } });
    res.json(salles);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

module.exports = router;
