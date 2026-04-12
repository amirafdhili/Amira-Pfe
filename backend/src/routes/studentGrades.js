const router = require("express").Router();
const prisma = require("../lib/prisma");
const auth = require("../middleware/auth");

// GET /api/student-grades?studentId=
router.get("/", auth, async (req, res) => {
  try {
    const where = {};
    if (req.query.studentId) where.studentId = req.query.studentId;

    const grades = await prisma.grade.findMany({
      where,
      orderBy: { date: "desc" },
    });
    res.json(grades);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

module.exports = router;
