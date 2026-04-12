const router = require("express").Router();
const prisma = require("../lib/prisma");
const auth = require("../middleware/auth");
const { sendGroupJoinEmail } = require("../lib/email");

// ─── Helper: map group students to frontend shape ────────────────────────────

function mapGroup(g) {
  return {
    ...g,
    students: (g.students ?? []).map((s) => ({
      id: s.studentId,
      name: s.name,
      email: s.email,
      niveau: s.niveau,
    })),
  };
}

// ─── GET /api/groups  (optional ?teacherId=) ─────────────────────────────────

router.get("/", auth, async (req, res) => {
  try {
    const where = {};
    if (req.query.teacherId) where.teacherId = req.query.teacherId;

    const groups = await prisma.group.findMany({
      where,
      include: {
        students: { select: { id: true, studentId: true, name: true, email: true, niveau: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(groups.map(mapGroup));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── POST /api/groups — Create a new group (brouillon) ──────────────────────

router.post("/", auth, async (req, res) => {
  try {
    const { name, niveau, matiere, teacherId, teacherName, students } = req.body;
    const group = await prisma.group.create({
      data: {
        name, niveau, matiere, teacherId, teacherName,
        status: "brouillon",
        students: {
          create: (students ?? []).map((s) => ({
            studentId: s.id,
            name: s.name,
            email: s.email,
            niveau: s.niveau ?? null,
          })),
        },
      },
      include: { students: true },
    });

    res.status(201).json(mapGroup(group));

    // Notify + email each student (fire-and-forget)
    for (const s of students ?? []) {
      prisma.notification.create({
        data: {
          title: "Vous avez rejoint un groupe",
          message: `${teacherName} vous a ajoute au groupe "${name}" (${matiere}).`,
          type: "info",
          targetRoles: ["student"],
          targetUserId: s.id,
        },
      }).catch(() => {});
      sendGroupJoinEmail(s.email, s.name, name, teacherName, matiere);
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── PUT /api/groups/:id — Update a group (name, niveau, matiere, students) ─

router.put("/:id", auth, async (req, res) => {
  try {
    const { name, niveau, matiere, students } = req.body;
    const group = await prisma.group.findUnique({
      where: { id: req.params.id },
      include: { students: { select: { studentId: true } } },
    });
    if (!group) return res.status(404).json({ error: "Groupe introuvable" });
    if (group.teacherId !== req.user.id) {
      return res.status(403).json({ error: "Non autorise" });
    }

    const oldStudentIds = new Set(group.students.map((s) => s.studentId));

    // Delete old students, re-create
    await prisma.groupStudent.deleteMany({ where: { groupId: group.id } });

    const updated = await prisma.group.update({
      where: { id: group.id },
      data: {
        name, niveau, matiere,
        students: {
          create: (students ?? []).map((s) => ({
            studentId: s.id,
            name: s.name,
            email: s.email,
            niveau: s.niveau ?? null,
          })),
        },
      },
      include: { students: true },
    });

    res.json(mapGroup(updated));

    // Notify + email only newly added students (fire-and-forget)
    for (const s of students ?? []) {
      if (!oldStudentIds.has(s.id)) {
        prisma.notification.create({
          data: {
            title: "Vous avez rejoint un groupe",
            message: `${group.teacherName} vous a ajoute au groupe "${name}" (${matiere}).`,
            type: "info",
            targetRoles: ["student"],
            targetUserId: s.id,
          },
        }).catch(() => {});
        sendGroupJoinEmail(s.email, s.name, name, group.teacherName, matiere);
      }
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── PATCH /api/groups/:id/submit — Send to admin (auto-confirm) ────────────

router.patch("/:id/submit", auth, async (req, res) => {
  try {
    const group = await prisma.group.findUnique({ where: { id: req.params.id } });
    if (!group) return res.status(404).json({ error: "Groupe introuvable" });

    const updated = await prisma.group.update({
      where: { id: req.params.id },
      data: { status: "confirme" },
    });

    // Notify admin
    await prisma.notification.create({
      data: {
        title: "Nouveau groupe confirmé",
        message: `${group.teacherName} a créé et confirmé le groupe "${group.name}" (${group.matiere}).`,
        type: "info",
        targetRoles: ["admin"],
      },
    });

    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── DELETE /api/groups/:id — Delete a group ────────────────────────────────

router.delete("/:id", auth, async (req, res) => {
  try {
    const group = await prisma.group.findUnique({ where: { id: req.params.id } });
    if (!group) return res.status(404).json({ error: "Groupe introuvable" });
    if (group.teacherId !== req.user.id) {
      return res.status(403).json({ error: "Non autorisé" });
    }

    // Cancel all active reservations in creneaux
    const creneaux = await prisma.creneau.findMany({
      where: { groupId: group.id, status: "reserve" },
    });
    for (const c of creneaux) {
      await prisma.creneau.update({
        where: { id: c.id },
        data: {
          status: "disponible",
          groupId: null, groupName: null,
          teacherId: null, teacherName: null,
          subject: null,
        },
      });
    }

    // Delete reservations
    await prisma.reservation.deleteMany({ where: { groupId: group.id } });

    // Delete the group (cascades to GroupStudent)
    await prisma.group.delete({ where: { id: group.id } });

    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

module.exports = router;
