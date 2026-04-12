const prisma = require("./src/lib/prisma");

async function seed() {
  const rooms = [];
  for (let i = 1; i <= 12; i++) {
    const nom = `A${String(i).padStart(2, "0")}`;
    rooms.push({ nom, capacite: 30, type: "standard" });
  }

  for (const room of rooms) {
    await prisma.salle.upsert({
      where: { nom: room.nom },
      update: {},
      create: room,
    });
  }

  console.log("✅ 12 salles créées : A01 → A12");
  process.exit(0);
}

seed().catch((e) => { console.error(e); process.exit(1); });
