const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const prisma = new PrismaClient();

async function main() {
  console.log("🗑️  Suppression de toutes les données...");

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

  console.log("✅ Toutes les données supprimées !");

  // Re-create only the admin
  const adminHash = await bcrypt.hash("Admineducentre123", 12);
  await prisma.user.create({
    data: {
      name: "Admin EduCentre",
      email: "admineducentre@gmail.com",
      password: adminHash,
      role: "admin",
      status: "active",
    },
  });

  console.log("✅ Admin recréé : admineducentre@gmail.com / Admineducentre123");
  console.log("\n🧪 Base de données prête pour les tests !");

  await prisma.$disconnect();
  process.exit(0);
}

main();
