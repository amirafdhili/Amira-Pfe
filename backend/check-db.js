const { PrismaClient } = require("@prisma/client");
const p = new PrismaClient();

(async () => {
  const users = await p.user.findMany({ select: { name: true, email: true, role: true, status: true } });
  console.log("\n=== UTILISATEURS ===");
  console.table(users);

  const regs = await p.registration.findMany({ select: { prenom: true, nom: true, email: true, role: true, status: true } });
  console.log("=== INSCRIPTIONS ===");
  console.table(regs);

  const groups = await p.group.findMany({ select: { name: true, matiere: true, status: true } });
  console.log("=== GROUPES ===");
  console.table(groups);

  const evals = await p.evaluation.findMany({ select: { title: true, matiere: true, type: true } });
  console.log("=== EVALUATIONS ===");
  console.table(evals);

  const notifs = await p.notification.count();
  const grades = await p.grade.count();
  const reservs = await p.reservation.count();
  console.log(`\nNotifications: ${notifs} | Notes: ${grades} | Réservations: ${reservs}`);

  await p.$disconnect();
  process.exit(0);
})();
