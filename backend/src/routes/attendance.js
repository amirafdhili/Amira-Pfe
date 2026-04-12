const router = require("express").Router();
const prisma = require("../lib/prisma");
const auth = require("../middleware/auth");

// POST /api/attendance
router.post("/", auth, async (req, res) => {
  try {
    const { records } = req.body;
    if (!records || !Array.isArray(records)) {
      return res.status(400).json({ error: "records array requis" });
    }

    await prisma.attendance.createMany({
      data: records.map((r) => ({
        studentId: r.studentId,
        groupId: r.groupId,
        date: r.date,
        present: r.present ?? true,
      })),
    });

    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

module.exports = router;
