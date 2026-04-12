const router = require("express").Router();
const prisma = require("../lib/prisma");
const auth = require("../middleware/auth");

// GET /api/reservations
router.get("/", auth, async (req, res) => {
  try {
    const reservations = await prisma.reservation.findMany({ orderBy: { createdAt: "desc" } });
    res.json(reservations);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// POST /api/reservations
router.post("/", auth, async (req, res) => {
  try {
    const { teacherId, teacherName, groupId, groupName, subject, room, date, startTime, endTime } = req.body;

    // Check for conflict (same room, same date, overlapping time)
    const conflict = await prisma.reservation.findFirst({
      where: {
        room,
        date,
        OR: [
          { startTime: { lt: endTime }, endTime: { gt: startTime } },
        ],
      },
    });
    if (conflict) {
      return res.status(409).json({ error: "Cette salle est déjà réservée à ce créneau" });
    }

    const reservation = await prisma.reservation.create({
      data: {
        teacherId, teacherName,
        groupId: groupId ?? null,
        groupName: groupName ?? null,
        subject, room, date, startTime, endTime,
      },
    });
    res.status(201).json(reservation);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// DELETE /api/reservations/:id
router.delete("/:id", auth, async (req, res) => {
  try {
    await prisma.reservation.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

module.exports = router;
