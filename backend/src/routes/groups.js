const router = require("express").Router();
const prisma = require("../lib/prisma");
const auth = require("../middleware/auth");
const { sendGroupJoinEmail, sendGroupCancelEmail } = require("../lib/email");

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

// ─── Helper: generate a unique group join code ───────────────────────────────

async function generateGroupCode(matiere) {
  const prefix = (matiere ?? "GRUP")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z]/g, "")
    .toUpperCase()
    .slice(0, 4)
    .padEnd(4, "X");

  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  for (let attempt = 0; attempt < 10; attempt++) {
    const suffix = Array.from({ length: 4 }, () =>
      chars[Math.floor(Math.random() * chars.length)]
    ).join("");
    const candidate = `${prefix}-${suffix}`;
    const existing = await prisma.group.findUnique({ where: { code: candidate } });
    if (!existing) return candidate;
  }
  throw new Error("Failed to generate unique group code");
}

// ─── GET /api/groups/my — Student's own groups ───────────────────────────────

router.get("/my", auth, async (req, res) => {
  try {
    if (req.user.role !== "student") return res.status(403).json({ error: "Réservé aux élèves" });

    const groups = await prisma.group.findMany({
      where: { students: { some: { studentId: req.user.id } } },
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

// ─── GET /api/groups/:id — Get a single group by id ─────────────────────────

router.get("/:id", auth, async (req, res) => {
  try {
    const group = await prisma.group.findUnique({
      where: { id: req.params.id },
      include: {
        students: { select: { id: true, studentId: true, name: true, email: true, niveau: true } },
      },
    });
    if (!group) return res.status(404).json({ error: "Groupe introuvable" });
    res.json(mapGroup(group));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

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

// ─── POST /api/groups/admin — Admin creates a confirmed group with a code ────

router.post("/admin", auth, async (req, res) => {
  try {
    if (req.user.role !== "admin") return res.status(403).json({ error: "Non autorisé" });

    const { name, matiere, teacherId, niveau } = req.body;
    if (!name || !matiere || !teacherId) {
      return res.status(400).json({ error: "name, matiere et teacherId sont requis" });
    }

    const teacher = await prisma.user.findUnique({ where: { id: teacherId } });
    if (!teacher) return res.status(404).json({ error: "Enseignant introuvable" });

    const code = await generateGroupCode(matiere);

    const group = await prisma.group.create({
      data: {
        name,
        matiere,
        niveau: niveau ?? "",
        teacherId,
        teacherName: teacher.name,
        status: "confirme",
        code,
      },
      include: {
        students: { select: { id: true, studentId: true, name: true, email: true, niveau: true } },
      },
    });

    // Notify the teacher
    prisma.notification.create({
      data: {
        title: "Nouveau groupe assigné",
        message: `L'admin vous a assigné le groupe "${name}" (${matiere}). Code d'accès : ${code}`,
        type: "info",
        targetRoles: ["teacher"],
        targetUserId: teacherId,
      },
    }).catch(() => {});

    res.status(201).json(mapGroup(group));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── POST /api/groups/join — Student joins a group by code ──────────────────

router.post("/join", auth, async (req, res) => {
  try {
    if (req.user.role !== "student") return res.status(403).json({ error: "Seuls les élèves peuvent rejoindre un groupe" });

    const { code } = req.body;
    if (!code) return res.status(400).json({ error: "Code requis" });

    const group = await prisma.group.findUnique({
      where: { code: code.trim().toUpperCase() },
      include: {
        students: { select: { id: true, studentId: true, name: true, email: true, niveau: true } },
      },
    });
    if (!group) return res.status(404).json({ error: "Code invalide — aucun groupe trouvé" });
    if (group.status !== "confirme") return res.status(400).json({ error: "Ce groupe n'est pas encore actif" });

    // Check already enrolled
    const already = group.students.some((s) => s.studentId === req.user.id);
    if (already) return res.status(409).json({ error: "Vous êtes déjà dans ce groupe" });

    // Fetch student data
    const student = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!student) return res.status(404).json({ error: "Élève introuvable" });

    const existingStudents = group.students;

    await prisma.groupStudent.create({
      data: {
        groupId: group.id,
        studentId: student.id,
        name: student.name,
        email: student.email,
        niveau: student.niveau ?? null,
      },
    });

    // Fetch updated group
    const updated = await prisma.group.findUnique({
      where: { id: group.id },
      include: {
        students: { select: { id: true, studentId: true, name: true, email: true, niveau: true } },
      },
    });

    res.json(mapGroup(updated));

    // Notify the joining student in-app
    prisma.notification.create({
      data: {
        title: "Vous avez rejoint un groupe",
        message: `Vous avez rejoint le groupe "${group.name}" (${group.matiere}).`,
        type: "success",
        targetRoles: ["student"],
        targetUserId: student.id,
      },
    }).catch(() => {});

    // Notify teacher (fire-and-forget)
    prisma.notification.create({
      data: {
        title: "Nouvel élève dans votre groupe",
        message: `${student.name} a rejoint le groupe "${group.name}".`,
        type: "info",
        targetRoles: ["teacher"],
        targetUserId: group.teacherId,
      },
    }).catch(() => {});

    // Notify current students of the group that a new student has joined
    for (const s of existingStudents) {
      prisma.notification.create({
        data: {
          title: "Nouveau camarade dans le groupe",
          message: `${student.name} a rejoint le groupe "${group.name}".`,
          type: "info",
          targetRoles: ["student"],
          targetUserId: s.studentId,
        },
      }).catch(() => {});
    }

    // Email student
    sendGroupJoinEmail(student.email, student.name, group.name, group.teacherName, group.matiere);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── POST /api/groups — Create a new group (brouillon) ──────────────────────

router.post("/", auth, async (req, res) => {
  try {
    const { name, niveau, matiere, teacherId, teacherName, students } = req.body;
    const code = await generateGroupCode(matiere);
    const group = await prisma.group.create({
      data: {
        name, niveau, matiere, teacherId, teacherName,
        status: "brouillon",
        code,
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
    const group = await prisma.group.findUnique({
      where: { id: req.params.id },
      include: { students: { select: { studentId: true, email: true, name: true } } },
    });
    if (!group) return res.status(404).json({ error: "Groupe introuvable" });
    if (group.teacherId !== req.user.id && req.user.role !== "admin") {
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

    // Notify admin about cancellation (fire-and-forget)
    prisma.notification.create({
      data: {
        title: "Groupe annulé",
        message: `Le groupe "${group.name}" (${group.matiere}) a été annulé par ${group.teacherName}.`,
        type: "warning",
        targetRoles: ["admin"],
      },
    }).catch(() => {});

    // Notify each student in the group (fire-and-forget)
    for (const s of group.students) {
      prisma.notification.create({
        data: {
          title: "Groupe annulé",
          message: `Votre groupe "${group.name}" (${group.matiere}) a été annulé.`,
          type: "warning",
          targetRoles: ["student"],
          targetUserId: s.studentId,
        },
      }).catch(() => {});

      // Send cancellation email (fire-and-forget)
      sendGroupCancelEmail(s.email, s.name, group.name, group.teacherName, group.matiere);
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── DELETE /api/groups/:id/students/:studentId — Remove a student ───────────

router.delete("/:id/students/:studentId", auth, async (req, res) => {
  try {
    const group = await prisma.group.findUnique({ where: { id: req.params.id } });
    if (!group) return res.status(404).json({ error: "Groupe introuvable" });
    if (group.teacherId !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ error: "Non autorisé" });
    }

    await prisma.groupStudent.deleteMany({
      where: { groupId: req.params.id, studentId: req.params.studentId },
    });

    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

module.exports = router;
