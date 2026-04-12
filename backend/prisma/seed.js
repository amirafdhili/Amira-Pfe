const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // ─── Clear existing data ──────────────────────────────────────────────────
  await prisma.quizAttempt.deleteMany();
  await prisma.quiz.deleteMany();
  await prisma.attendance.deleteMany();
  await prisma.recommendation.deleteMany();
  await prisma.grade.deleteMany();
  await prisma.evaluation.deleteMany();
  await prisma.reservation.deleteMany();
  await prisma.sessionRequest.deleteMany();
  await prisma.groupStudent.deleteMany();
  await prisma.group.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.registration.deleteMany();
  await prisma.user.deleteMany();

  // ─── Users ────────────────────────────────────────────────────────────────
  const adminHash = await bcrypt.hash("Admineducentre123", 12);
  const teacherHash = await bcrypt.hash("Teacher@123", 12);
  const studentHash = await bcrypt.hash("Student@123", 12);

  const admin = await prisma.user.create({
    data: {
      name: "Admin EduCentre",
      email: "admineducentre@gmail.com",
      password: adminHash,
      role: "admin",
      status: "active",
    },
  });

  const teacher = await prisma.user.create({
    data: {
      name: "Sana Enseignante",
      email: "enseignant@educentre.tn",
      password: teacherHash,
      role: "teacher",
      status: "active",
      matieres: ["Maths", "Physique"],
      phone: "22 345 678",
    },
  });

  const student1 = await prisma.user.create({
    data: {
      name: "Karim Élève",
      email: "eleve@educentre.tn",
      password: studentHash,
      role: "student",
      status: "active",
      niveau: "9ème",
      matieres: ["Maths", "Physique", "SVT"],
      phone: "55 123 456",
    },
  });

  // Extra students for testing
  const student2 = await prisma.user.create({
    data: {
      name: "Fatma Jemli",
      email: "fatma@educentre.tn",
      password: studentHash,
      role: "student",
      status: "active",
      niveau: "8ème",
      matieres: ["Maths", "Français"],
    },
  });

  const student3 = await prisma.user.create({
    data: {
      name: "Mehdi Chaari",
      email: "mehdi@educentre.tn",
      password: studentHash,
      role: "student",
      status: "active",
      niveau: "7ème",
      matieres: ["Maths", "Anglais"],
    },
  });

  console.log("  ✅ Users created");

  // ─── Group ────────────────────────────────────────────────────────────────
  const group = await prisma.group.create({
    data: {
      name: "Maths - 9ème A",
      niveau: "9ème",
      matiere: "Maths",
      teacherId: teacher.id,
      teacherName: teacher.name,
      status: "validated",
      students: {
        create: [
          { studentId: student1.id, name: student1.name, email: student1.email, niveau: "9ème" },
          { studentId: student2.id, name: student2.name, email: student2.email, niveau: "8ème" },
        ],
      },
    },
  });

  const group2 = await prisma.group.create({
    data: {
      name: "Physique - Bac",
      niveau: "Bac",
      matiere: "Physique",
      teacherId: teacher.id,
      teacherName: teacher.name,
      status: "validated",
      students: {
        create: [
          { studentId: student3.id, name: student3.name, email: student3.email, niveau: "7ème" },
        ],
      },
    },
  });

  console.log("  ✅ Groups created");

  // ─── Reservations ─────────────────────────────────────────────────────────
  await prisma.reservation.createMany({
    data: [
      {
        teacherId: teacher.id, teacherName: teacher.name,
        groupId: group.id, groupName: group.name,
        subject: "Maths", room: "Salle A1",
        date: "2026-04-14", startTime: "08:00", endTime: "09:30",
      },
      {
        teacherId: teacher.id, teacherName: teacher.name,
        groupId: group2.id, groupName: group2.name,
        subject: "Physique", room: "Salle B2",
        date: "2026-04-15", startTime: "10:00", endTime: "11:30",
      },
      {
        teacherId: teacher.id, teacherName: teacher.name,
        groupId: group.id, groupName: group.name,
        subject: "Maths", room: "Salle A1",
        date: "2026-04-16", startTime: "14:00", endTime: "15:30",
      },
    ],
  });

  console.log("  ✅ Reservations created");

  // ─── Evaluations ──────────────────────────────────────────────────────────
  await prisma.evaluation.createMany({
    data: [
      { titre: "Test de niveau - Maths 9ème", matiere: "Maths", type: "Test de niveau", date: "01/03/2026", participants: 12, moyenneClasse: 12.5, teacherId: teacher.id, groupe: group.name },
      { titre: "Quiz Chapitre 3 - Physique", matiere: "Physique", type: "Quiz", date: "05/03/2026", participants: 8, moyenneClasse: 14.0, teacherId: teacher.id, groupe: group2.name },
      { titre: "Devoir - Maths 9ème", matiere: "Maths", type: "Devoir", date: "10/03/2026", participants: 12, moyenneClasse: 11.2, teacherId: teacher.id, groupe: group.name },
      { titre: "Mini-examen - Physique Bac", matiere: "Physique", type: "Examen", date: "15/03/2026", participants: 8, moyenneClasse: 15.8, teacherId: teacher.id, groupe: group2.name },
    ],
  });

  console.log("  ✅ Evaluations created");

  // ─── Grades ───────────────────────────────────────────────────────────────
  await prisma.grade.createMany({
    data: [
      // Student 1 (Karim) - decent grades
      { studentId: student1.id, titre: "Test Maths Ch.1", type: "Maths", date: "01/03/2026", note: 14, sur: 20 },
      { studentId: student1.id, titre: "Quiz Physique",   type: "Physique", date: "05/03/2026", note: 12, sur: 20 },
      { studentId: student1.id, titre: "Devoir Maths",    type: "Maths", date: "10/03/2026", note: 15, sur: 20 },
      // Student 2 (Fatma) - struggling
      { studentId: student2.id, titre: "Test Maths Ch.1", type: "Maths", date: "01/03/2026", note: 8, sur: 20 },
      { studentId: student2.id, titre: "Devoir Français", type: "Français", date: "08/03/2026", note: 9, sur: 20 },
      // Student 3 (Mehdi) - very struggling
      { studentId: student3.id, titre: "Test Maths",      type: "Maths", date: "01/03/2026", note: 6, sur: 20 },
      { studentId: student3.id, titre: "Quiz Anglais",    type: "Anglais", date: "05/03/2026", note: 7, sur: 20 },
      { studentId: student3.id, titre: "Devoir Maths",    type: "Maths", date: "10/03/2026", note: 8, sur: 20 },
    ],
  });

  console.log("  ✅ Grades created");

  // ─── Notifications ────────────────────────────────────────────────────────
  await prisma.notification.createMany({
    data: [
      { title: "Bienvenue sur EduCentre", message: "La plateforme est prête. Bonne gestion !", type: "success", targetRoles: ["admin"] },
      { title: "Nouveau groupe validé", message: `Le groupe "${group.name}" a été validé avec succès.`, type: "info", targetRoles: ["teacher"] },
      { title: "Séance planifiée", message: "Votre séance de Maths du 14/04 est confirmée en Salle A1.", type: "info", targetRoles: ["student"] },
    ],
  });

  console.log("  ✅ Notifications created");

  // ─── Pending registration (for testing admin flow) ────────────────────────
  const regHash = await bcrypt.hash("NewUser@123", 12);
  await prisma.registration.create({
    data: {
      nom: "Ben Ali",
      prenom: "Ahmed",
      email: "ahmed.benali@email.tn",
      password: regHash,
      telephone: "98 765 432",
      adresse: "Tunis, Tunisie",
      role: "student",
      status: "pending",
    },
  });

  // Notification for admin about the pending registration
  await prisma.notification.create({
    data: {
      title: "Nouvelle demande d'inscription",
      message: "Ahmed Ben Ali (Élève) demande à rejoindre la plateforme.",
      type: "warning",
      targetRoles: ["admin"],
    },
  });

  console.log("  ✅ Pending registration created");

  console.log("\n✅ Seed complete!\n");
  console.log("Accounts:");
  console.log("  Admin:   admineducentre@gmail.com  / Admineducentre123");
  console.log("  Teacher: enseignant@educentre.tn   / Teacher@123");
  console.log("  Student: eleve@educentre.tn        / Student@123");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
