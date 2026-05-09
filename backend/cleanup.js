require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('🗑️  Cleaning up database...');
  
  // Delete in correct order due to foreign keys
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
  
  // Delete all users except admin
  const result = await prisma.user.deleteMany({
    where: {
      role: {
        in: ['student', 'teacher']
      }
    }
  });
  
  console.log('✅ Deleted ' + result.count + ' users');
  
  // Show remaining users
  const remaining = await prisma.user.findMany({
    select: { email: true, role: true, name: true }
  });
  
  console.log('\n📧 Remaining users:');
  console.log(JSON.stringify(remaining, null, 2));
  
  await prisma.$disconnect();
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
