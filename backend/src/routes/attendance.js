const router = require("express").Router();
const prisma = require("../lib/prisma");
const auth = require("../middleware/auth");

// ─── GET /api/attendance/teacher/groups ──────────────────────────────────────
// Teacher: get their groups with enrolled students
router.get("/teacher/groups", auth, async (req, res) => {
  try {
    if (req.user.role !== "teacher")
      return res.status(403).json({ error: "Réservé aux enseignants" });

    const groups = await prisma.group.findMany({
      where: { teacherId: req.user.id },
      include: {
        students: { select: { studentId: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    res.json(groups);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── GET /api/attendance/teacher/records?groupId=&date= ──────────────────────
// Teacher: load already-saved attendance for a session (to pre-fill the form)
router.get("/teacher/records", auth, async (req, res) => {
  try {
    if (req.user.role !== "teacher")
      return res.status(403).json({ error: "Réservé aux enseignants" });

    const { groupId, date } = req.query;
    if (!groupId || !date)
      return res.status(400).json({ error: "groupId et date requis" });

    const records = await prisma.attendance.findMany({
      where: { groupId, date },
    });
    res.json(records);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── GET /api/attendance/my ───────────────────────────────────────────────────
// Student: get own attendance records, enriched with group info
router.get("/my", auth, async (req, res) => {
  try {
    if (req.user.role !== "student")
      return res.status(403).json({ error: "Réservé aux élèves" });

    const records = await prisma.attendance.findMany({
      where: { studentId: req.user.id },
      orderBy: { date: "desc" },
    });

    const groupIds = [...new Set(records.map((r) => r.groupId))];
    const groups = await prisma.group.findMany({
      where: { id: { in: groupIds } },
      select: { id: true, name: true, matiere: true, teacherName: true },
    });
    const groupMap = Object.fromEntries(groups.map((g) => [g.id, g]));

    res.json(records.map((r) => ({ ...r, group: groupMap[r.groupId] ?? null })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── GET /api/attendance/stats ────────────────────────────────────────────────
// Admin: per-student attendance stats, optional ?groupId=
router.get("/stats", auth, async (req, res) => {
  try {
    if (req.user.role !== "admin")
      return res.status(403).json({ error: "Réservé aux administrateurs" });

    const { groupId } = req.query;
    const records = await prisma.attendance.findMany({
      where: groupId ? { groupId } : {},
      include: { student: { select: { id: true, name: true, email: true } } },
    });

    const map = {};
    for (const r of records) {
      const id = r.studentId;
      if (!map[id]) {
        map[id] = {
          studentId: id,
          studentName: r.student.name,
          studentEmail: r.student.email,
          total: 0, present: 0, absent: 0, retard: 0,
        };
      }
      map[id].total++;
      const s = r.status || (r.present ? "present" : "absent");
      if (s === "present") map[id].present++;
      else if (s === "absent") map[id].absent++;
      else map[id].retard++;
    }

    const stats = Object.values(map).map((s) => ({
      ...s,
      tauxPresence: s.total > 0 ? Math.round((s.present / s.total) * 100) : 0,
    }));
    res.json(stats);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── GET /api/attendance ──────────────────────────────────────────────────────
// Admin: all records with optional filters ?groupId=&date=&teacherId=
router.get("/", auth, async (req, res) => {
  try {
    if (req.user.role !== "admin")
      return res.status(403).json({ error: "Réservé aux administrateurs" });

    const { groupId, date, teacherId } = req.query;

    const records = await prisma.attendance.findMany({
      where: {
        ...(date ? { date } : {}),
        ...(groupId ? { groupId } : {}),
      },
      include: { student: { select: { id: true, name: true, email: true } } },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    });

    const groupIds = [...new Set(records.map((r) => r.groupId))];
    const groups = await prisma.group.findMany({
      where: {
        id: { in: groupIds },
        ...(teacherId ? { teacherId } : {}),
      },
      select: { id: true, name: true, matiere: true, teacherName: true, teacherId: true },
    });
    const groupMap = Object.fromEntries(groups.map((g) => [g.id, g]));
    const teacherGroupIds = new Set(groups.map((g) => g.id));

    const filtered = teacherId
      ? records.filter((r) => teacherGroupIds.has(r.groupId))
      : records;

    res.json(filtered.map((r) => ({ ...r, group: groupMap[r.groupId] ?? null })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── POST /api/attendance ─────────────────────────────────────────────────────
// Teacher: save attendance for a session (upserts by deleting then re-creating)
router.post("/", auth, async (req, res) => {
  try {
    if (req.user.role !== "teacher")
      return res.status(403).json({ error: "Réservé aux enseignants" });

    const { records } = req.body;
    if (!records || !Array.isArray(records) || records.length === 0)
      return res.status(400).json({ error: "records array requis" });

    const { groupId, date } = records[0];
    if (!groupId || !date)
      return res.status(400).json({ error: "groupId et date requis dans chaque enregistrement" });

    // Delete existing records for this session, then re-create (idempotent save)
    await prisma.attendance.deleteMany({ where: { groupId, date } });
    await prisma.attendance.createMany({
      data: records.map((r) => ({
        studentId: r.studentId,
        groupId:   r.groupId,
        date:      r.date,
        present:   r.status === "present",
        status:    r.status ?? "present",
      })),
    });

    res.json({ ok: true, count: records.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

module.exports = router;

