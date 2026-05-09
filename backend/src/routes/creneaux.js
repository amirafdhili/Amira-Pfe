const router = require("express").Router();
const prisma = require("../lib/prisma");
const auth = require("../middleware/auth");
const { sendSessionReservedEmail } = require("../lib/email");

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Return Monday of the week containing `date` */
function getMonday(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
}

/** Generate 7 week-day strings starting from monday */
function weekDays(monday) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    return d.toISOString().slice(0, 10);
  });
}

function isPastSlot(date, heureDebut) {
  const now = new Date();
  const slot = new Date(`${date}T${heureDebut}:00`);
  return slot < now;
}

async function ensureDefaultSalles() {
  const existing = await prisma.salle.findMany({ orderBy: { nom: "asc" } });
  if (existing.length > 0) return existing;

  const defaults = Array.from({ length: 12 }, (_, i) => ({
    nom: String(i + 1),
    capacite: 30,
    type: "standard",
  }));

  await prisma.salle.createMany({ data: defaults });
  return prisma.salle.findMany({ orderBy: { nom: "asc" } });
}

const HOURS = [
  { start: "08:00", end: "09:00" },
  { start: "09:00", end: "10:00" },
  { start: "10:00", end: "11:00" },
  { start: "11:00", end: "12:00" },
  { start: "13:00", end: "14:00" },
  { start: "14:00", end: "15:00" },
  { start: "15:00", end: "16:00" },
  { start: "16:00", end: "17:00" },
  { start: "17:00", end: "18:00" },
];

// ─── GET /api/creneaux?week=2026-04-14 ──────────────────────────────────────
// Returns all creneaux for the given week (Mon-Fri) for all salles.
// If no creneaux exist yet, returns default "disponible" placeholders.

router.get("/", auth, async (req, res) => {
  try {
    const weekParam = req.query.week; // e.g. "2026-04-14"
    const monday = weekParam ? getMonday(weekParam) : getMonday(new Date());
    const days = weekDays(monday);

    const salles = await ensureDefaultSalles();

    // Get existing creneaux for this week
    const existing = await prisma.creneau.findMany({
      where: { date: { in: days } },
      orderBy: [{ date: "asc" }, { heureDebut: "asc" }],
    });

    // Build a lookup map: salleId-date-heureDebut → creneau
    const map = new Map();
    for (const c of existing) {
      map.set(`${c.salleId}-${c.date}-${c.heureDebut}`, c);
    }

    // Build full grid: for each salle × day × hour, return existing or default
    const creneaux = [];
    for (const salle of salles) {
      for (const day of days) {
        for (const h of HOURS) {
          const key = `${salle.id}-${day}-${h.start}`;
          const ex = map.get(key);
          if (ex) {
            creneaux.push({ ...ex, salleNom: salle.nom });
          } else {
            creneaux.push({
              id: null,
              salleId: salle.id,
              salleNom: salle.nom,
              date: day,
              heureDebut: h.start,
              heureFin: h.end,
              status: "disponible",
              groupId: null,
              teacherId: null,
              teacherName: null,
              groupName: null,
              subject: null,
            });
          }
        }
      }
    }

    res.json({ monday: days[0], days, salles, creneaux });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── PATCH /api/creneaux/toggle — Admin toggles disponible/bloque ──────────
// Body: { salleId, date, heureDebut, heureFin, status }

router.patch("/toggle", auth, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ error: "Réservé aux administrateurs" });
    }

    const { salleId, date, heureDebut, heureFin, status } = req.body;
    if (isPastSlot(date, heureDebut)) {
      return res.status(400).json({ error: "Impossible de modifier un créneau passé" });
    }
    if (!["disponible", "bloque"].includes(status)) {
      return res.status(400).json({ error: "Statut invalide" });
    }

    // Upsert: create or update
    const existing = await prisma.creneau.findUnique({
      where: { salleId_date_heureDebut: { salleId, date, heureDebut } },
    });

    if (existing) {
      // Don't allow changing a reserved slot
      if (existing.status === "reserve") {
        return res.status(409).json({ error: "Ce créneau est déjà réservé" });
      }
      const updated = await prisma.creneau.update({
        where: { id: existing.id },
        data: { status },
      });
      return res.json(updated);
    }

    const created = await prisma.creneau.create({
      data: { salleId, date, heureDebut, heureFin, status },
    });
    res.status(201).json(created);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── POST /api/creneaux/bulk — Admin bulk set week ─────────────────────────
// Body: { salleIds[], dates[], status }

router.post("/bulk", auth, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ error: "Réservé aux administrateurs" });
    }

    const { salleIds, dates, status } = req.body;
    if (!["disponible", "bloque"].includes(status)) {
      return res.status(400).json({ error: "Statut invalide" });
    }

    let count = 0;
    for (const salleId of salleIds) {
      for (const date of dates) {
        for (const h of HOURS) {
          if (isPastSlot(date, h.start)) {
            continue;
          }
          const existing = await prisma.creneau.findUnique({
            where: { salleId_date_heureDebut: { salleId, date, heureDebut: h.start } },
          });
          if (existing) {
            if (existing.status !== "reserve") {
              await prisma.creneau.update({ where: { id: existing.id }, data: { status } });
              count++;
            }
          } else {
            await prisma.creneau.create({
              data: { salleId, date, heureDebut: h.start, heureFin: h.end, status },
            });
            count++;
          }
        }
      }
    }

    res.json({ ok: true, updated: count });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── POST /api/creneaux/reserve — Teacher reserves a slot ──────────────────
// Body: { salleId, date, heureDebut, heureFin, groupId }

router.post("/reserve", auth, async (req, res) => {
  try {
    if (req.user.role !== "teacher") {
      return res.status(403).json({ error: "Réservé aux enseignants" });
    }

    const { salleId, date, heureDebut, heureFin, groupId } = req.body;
    if (isPastSlot(date, heureDebut)) {
      return res.status(400).json({ error: "Impossible de réserver un créneau passé" });
    }

    // Get teacher info
    const teacher = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!teacher) return res.status(404).json({ error: "Enseignant introuvable" });

    // Get group info — must be confirmed
    const group = await prisma.group.findUnique({
      where: { id: groupId },
      include: { students: true },
    });
    if (!group) return res.status(404).json({ error: "Groupe introuvable" });
    if (group.status !== "confirme") {
      return res.status(400).json({ error: "Le groupe doit être confirmé pour réserver" });
    }

    // Check slot status
    const existing = await prisma.creneau.findUnique({
      where: { salleId_date_heureDebut: { salleId, date, heureDebut } },
    });

    if (existing && existing.status === "bloque") {
      return res.status(409).json({ error: "Ce créneau est bloqué" });
    }
    if (existing && existing.status === "reserve") {
      return res.status(409).json({ error: "Ce créneau est déjà réservé" });
    }

    // Upsert to reserved
    let creneau;
    if (existing) {
      creneau = await prisma.creneau.update({
        where: { id: existing.id },
        data: {
          status: "reserve",
          groupId, groupName: group.name,
          teacherId: req.user.id, teacherName: teacher.name,
          subject: group.matiere,
        },
      });
    } else {
      creneau = await prisma.creneau.create({
        data: {
          salleId, date, heureDebut, heureFin,
          status: "reserve",
          groupId, groupName: group.name,
          teacherId: req.user.id, teacherName: teacher.name,
          subject: group.matiere,
        },
      });
    }

    // Also create a Reservation record for backward compatibility
    const salle = await prisma.salle.findUnique({ where: { id: salleId } });
    await prisma.reservation.create({
      data: {
        teacherId: req.user.id,
        teacherName: teacher.name,
        groupId, groupName: group.name,
        subject: group.matiere,
        room: salle?.nom ?? "",
        date, startTime: heureDebut, endTime: heureFin,
      },
    });

    // Send notification to all students in the group
    for (const student of group.students) {
      await prisma.notification.create({
        data: {
          title: `Séance ${date} · ${heureDebut}-${heureFin} · Salle ${salle?.nom ?? "?"}`,
          message: `Groupe: ${group.name} | Matière: ${group.matiere} | Enseignant: ${teacher.name}`,
          type: "info",
          targetRoles: ["student"],
          targetUserId: student.studentId,
        },
      });

      // Email each student as well
      sendSessionReservedEmail(student.email, student.name, {
        teacherName: teacher.name,
        groupName: group.name,
        matiere: group.matiere,
        date,
        heureDebut,
        heureFin,
        salleNom: salle?.nom ?? "",
      });
    }

    res.status(201).json(creneau);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── DELETE /api/creneaux/:id — Cancel a reservation ────────────────────────

router.delete("/:id", auth, async (req, res) => {
  try {
    const creneau = await prisma.creneau.findUnique({ where: { id: req.params.id } });
    if (!creneau) return res.status(404).json({ error: "Créneau introuvable" });

    // Only admin or the teacher who reserved can cancel
    if (req.user.role !== "admin" && creneau.teacherId !== req.user.id) {
      return res.status(403).json({ error: "Non autorisé" });
    }

    // Get salle name for notification
    const salle = await prisma.salle.findUnique({ where: { id: creneau.salleId } });
    const salleNom = salle?.nom ?? "";
    const teacherName = creneau.teacherName ?? "Un enseignant";
    const groupName = creneau.groupName ?? "";

    const updated = await prisma.creneau.update({
      where: { id: req.params.id },
      data: {
        status: "disponible",
        groupId: null, groupName: null,
        teacherId: null, teacherName: null,
        subject: null,
      },
    });

    // Delete matching reservation
    if (creneau.groupId) {
      await prisma.reservation.deleteMany({
        where: { groupId: creneau.groupId, date: creneau.date, startTime: creneau.heureDebut, room: salleNom },
      });
    }

    // Notify admin
    await prisma.notification.create({
      data: {
        title: "Réservation annulée",
        message: `La séance du ${creneau.date} à ${creneau.heureDebut} en salle ${salleNom} a été annulée par ${teacherName}.`,
        type: "warning",
        targetRoles: ["admin"],
      },
    });

    // Notify students of the group
    if (creneau.groupId) {
      const groupStudents = await prisma.groupStudent.findMany({ where: { groupId: creneau.groupId } });
      for (const s of groupStudents) {
        await prisma.notification.create({
          data: {
            title: "Séance annulée",
            message: `La séance du ${creneau.date} à ${creneau.heureDebut} en salle ${salleNom} (${groupName}) a été annulée par ${teacherName}.`,
            type: "warning",
            targetRoles: ["student"],
            targetUserId: s.studentId,
          },
        });
      }
    }

    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

module.exports = router;
