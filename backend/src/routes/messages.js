const express = require("express");
const router  = express.Router();
const prisma  = require("../lib/prisma");
const auth    = require("../middleware/auth");

// GET /api/messages/:groupeId  — last 50 messages for a group
router.get("/:groupeId", auth, async (req, res) => {
  try {
    const { groupeId } = req.params;
    const messages = await prisma.message.findMany({
      where: { groupeId },
      orderBy: { sentAt: "asc" },
      take: 50,
      include: {
        sender: {
          select: { id: true, name: true, role: true, avatar: true },
        },
      },
    });
    res.json(messages);
  } catch (err) {
    console.error("[messages GET]", err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

module.exports = router;
