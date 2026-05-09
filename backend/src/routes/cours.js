const router = require("express").Router();
const prisma = require("../lib/prisma");
const auth   = require("../middleware/auth");
const multer = require("multer");
const path   = require("path");
const fs     = require("fs");

// ─── Multer setup ────────────────────────────────────────────────────────────

const ALLOWED_EXT = [".pdf", ".mp4", ".jpg", ".jpeg", ".png", ".docx", ".pptx"];

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    // req.params is already resolved by Express routing
    const groupeId = req.params.groupeId;
    const dir = path.join(__dirname, "../../uploads/groupe_" + groupeId);
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname).toLowerCase());
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED_EXT.includes(ext)) cb(null, true);
    else cb(new Error("Type de fichier non autorisé. Acceptés : pdf, mp4, jpg, png, docx, pptx"));
  },
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

function detectTypeFichier(filename) {
  const ext = path.extname(filename).toLowerCase();
  const map = {
    ".pdf":  "pdf",
    ".mp4":  "video",
    ".jpg":  "image", ".jpeg": "image", ".png": "image",
    ".docx": "word",
    ".pptx": "pptx",
  };
  return map[ext] ?? "other";
}

// ─── GET /api/cours/groupe/:groupeId ─────────────────────────────────────────

router.get("/groupe/:groupeId", auth, async (req, res) => {
  try {
    const cours = await prisma.cours.findMany({
      where:   { groupeId: req.params.groupeId },
      orderBy: { creeLe: "desc" },
    });
    res.json(cours);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── POST /api/cours/groupe/:groupeId/upload ──────────────────────────────────

router.post(
  "/groupe/:groupeId/upload",
  auth,
  upload.single("fichier"),
  async (req, res) => {
    try {
      if (req.user.role !== "teacher")
        return res.status(403).json({ error: "Réservé aux enseignants" });

      const { groupeId } = req.params;
      const { titre, description, chapitre } = req.body;

      if (!titre) return res.status(400).json({ error: "Le titre est requis" });

      let fichierUrl  = null;
      let typeFichier = null;

      if (req.file) {
        fichierUrl  = "/uploads/groupe_" + groupeId + "/" + req.file.filename;
        typeFichier = detectTypeFichier(req.file.originalname);
      }

      const cours = await prisma.cours.create({
        data: {
          titre,
          description: description ?? null,
          chapitre:    chapitre    ?? null,
          groupeId,
          creePar:    req.user.id,
          fichierUrl,
          typeFichier,
        },
      });

      // Notify all students in the group (fire-and-forget)
      const group = await prisma.group.findUnique({
        where:   { id: groupeId },
        include: { students: { select: { studentId: true } } },
      });

      if (group) {
        const notifData = group.students.map((s) =>
          prisma.notification.create({
            data: {
              title:        `📚 Nouveau cours : ${titre}`,
              message:      `${chapitre ? chapitre + " — " : ""}dans le groupe ${group.name}`,
              type:         "info",
              targetRoles:  [],
              targetUserId: s.studentId,
            },
          })
        );
        Promise.all(notifData).catch(console.error);
      }

      res.status(201).json(cours);
    } catch (err) {
      console.error(err);
      res.status(err.status ?? 500).json({ error: err.message ?? "Erreur serveur" });
    }
  }
);

// ─── PATCH /api/cours/:id ─────────────────────────────────────────────────────

router.patch("/:id", auth, async (req, res) => {
  try {
    if (req.user.role !== "teacher")
      return res.status(403).json({ error: "Réservé aux enseignants" });

    const { titre, description, chapitre } = req.body;

    const cours = await prisma.cours.update({
      where: { id: req.params.id },
      data:  { titre, description, chapitre },
    });
    res.json(cours);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── DELETE /api/cours/:id ────────────────────────────────────────────────────

router.delete("/:id", auth, async (req, res) => {
  try {
    if (req.user.role !== "teacher")
      return res.status(403).json({ error: "Réservé aux enseignants" });

    const cours = await prisma.cours.findUnique({ where: { id: req.params.id } });
    if (!cours) return res.status(404).json({ error: "Cours introuvable" });

    // Delete physical file (fire-and-forget)
    if (cours.fichierUrl) {
      const filePath = path.join(__dirname, "../../", cours.fichierUrl);
      fs.unlink(filePath, () => {});
    }

    await prisma.cours.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─── POST /api/cours/:id/explain ─────────────────────────────────────────────
// AI tutor: student or teacher chats about a cours

const { PDFParse: PDFParseForExplain } = require("pdf-parse");
const mammoth  = require("mammoth");

router.post("/:id/explain", auth, async (req, res) => {
  try {
    const { message, history = [] } = req.body;
    if (!message) return res.status(400).json({ error: "Message requis" });

    const cours = await prisma.cours.findUnique({ where: { id: req.params.id } });
    if (!cours) return res.status(404).json({ error: "Cours introuvable" });

    // Access check
    if (req.user.role === "student") {
      const membership = await prisma.groupStudent.findFirst({
        where: { groupId: cours.groupeId, studentId: req.user.id },
      });
      if (!membership) return res.status(403).json({ error: "Accès refusé" });
    } else if (req.user.role === "teacher") {
      const group = await prisma.group.findFirst({
        where: { id: cours.groupeId, teacherId: req.user.id },
      });
      if (!group) return res.status(403).json({ error: "Accès refusé" });
    }

    // Extract course text
    let courseText = "";
    if (cours.fichierUrl) {
      const filePath = path.join(__dirname, "../../", cours.fichierUrl.replace(/^\//, ""));
      try {
        if (cours.typeFichier === "pdf") {
          const { PDFParse } = require("pdf-parse");
          const buffer = await fs.promises.readFile(filePath);
          const parser = new PDFParse({ data: buffer });
          const result = await parser.getText();
          courseText = (result.text || "").substring(0, 12000);
        } else if (cours.typeFichier === "word") {
          const data = await mammoth.extractRawText({ path: filePath });
          courseText = (data.value || "").substring(0, 12000);
        }
      } catch (extractErr) {
        console.error("[explain] Text extraction failed, continuing with metadata:", extractErr.message);
      }
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) return res.status(500).json({ error: "GROQ_API_KEY non configuré" });

    const systemContent = courseText
      ? `Tu es un tuteur strict UNIQUEMENT pour ce cours : "${cours.titre}".

Le contenu complet du cours est :
---
${courseText}
---

RÈGLES ABSOLUES — ne les enfreins jamais :
1. Si la question de l'élève porte sur quelque chose qui existe dans le contenu du cours ci-dessus → réponds en te basant UNIQUEMENT sur ce contenu.
2. Si la question porte sur QUELQUE CHOSE qui n'est PAS dans le contenu du cours → réponds exactement ainsi :
   "❌ Cette notion n'existe pas dans le cours '${cours.titre}'. Je ne peux répondre qu'aux questions liées à ce cours."
   Puis ARRÊTE-TOI. N'explique pas le sujet. N'ajoute rien d'autre.
3. N'utilise JAMAIS tes connaissances générales. Ne réponds JAMAIS à des questions hors-sujet même si tu connais la réponse.
4. Réponds TOUJOURS en français.
5. Pour les réponses valides : utilise du Markdown structuré (##, listes, **gras**) avec des émojis pédagogiques (📌 💡 ✅ ⚠️).`
      : `Tu es un tuteur strict UNIQUEMENT pour ce cours : "${cours.titre}"${cours.chapitre ? ` — ${cours.chapitre}` : ""}.${cours.description ? `\nDescription du cours : ${cours.description}` : ""}

RÈGLES ABSOLUES — ne les enfreins jamais :
1. Réponds UNIQUEMENT aux questions liées au sujet de ce cours.
2. Si la question n'est clairement pas liée à ce cours → réponds exactement :
   "❌ Cette notion n'existe pas dans le cours '${cours.titre}'. Je ne peux répondre qu'aux questions liées à ce cours."
   Puis ARRÊTE-TOI. N'ajoute rien.
3. N'utilise JAMAIS tes connaissances générales pour des sujets hors-cours.
4. Réponds TOUJOURS en français.
5. Pour les réponses valides : Markdown structuré avec émojis pédagogiques.`;

    const messages = [
      { role: "system",    content: systemContent },
      ...history.slice(-10).map((h) => ({ role: h.role, content: h.content })),
      { role: "user",      content: message },
    ];

    console.log(`[explain] cours="${cours.titre}" courseText=${courseText?.length ?? 0} chars, history=${history.length} msgs`);

    const groqBody = { model: "llama-3.3-70b-versatile", max_tokens: 1800, temperature: 0.4, messages };
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(groqBody),
    });
    if (!response.ok) {
      const errBody = await response.text();
      console.error(`[Groq/explain] HTTP ${response.status}:`, errBody);
      return res.status(500).json({ error: `Erreur IA (status ${response.status}) : ${errBody.substring(0, 200)}` });
    }

    const data  = await response.json();
    const reply = data.choices?.[0]?.message?.content ?? "";
    res.json({ reply });
  } catch (err) {
    console.error("[explain]", err);
    res.status(500).json({ error: err.message ?? "Erreur lors de la réponse IA" });
  }
});

// ─── POST /api/cours/:id/explain-auto ────────────────────────────────────────
// Auto-generates a structured pedagogical explanation for a single course.
// Called without a user message — the AI proactively explains the course.

router.post("/:id/explain-auto", auth, async (req, res) => {
  try {
    const cours = await prisma.cours.findUnique({ where: { id: req.params.id } });
    if (!cours) return res.status(404).json({ error: "Cours introuvable" });

    // Access check: student must belong to the group
    if (req.user.role === "student") {
      const membership = await prisma.groupStudent.findFirst({
        where: { groupId: cours.groupeId, studentId: req.user.id },
      });
      if (!membership) return res.status(403).json({ error: "Accès refusé" });
    }

    // Extract course file text (PDF or Word)
    let courseText = "";
    if (cours.fichierUrl) {
      const filePath = path.join(__dirname, "../../", cours.fichierUrl.replace(/^\//, ""));
      try {
        const ext = require("path").extname(cours.fichierUrl).toLowerCase();
        if (ext === ".pdf") {
          const { PDFParse } = require("pdf-parse");
          const buffer = await require("fs/promises").readFile(filePath);
          const parser = new PDFParse({ data: buffer });
          const result = await parser.getText();
          courseText   = (result.text || "").substring(0, 12000);
        } else if (ext === ".docx") {
          const mammoth = require("mammoth");
          const data    = await mammoth.extractRawText({ path: filePath });
          courseText    = (data.value || "").substring(0, 12000);
        }
      } catch (err) {
        console.error("[explain-auto] extraction:", err.message);
      }
    }

    // If no text could be extracted, return a friendly message without calling Groq
    if (!courseText.trim()) {
      return res.json({
        explanation: `## ⚠️ Contenu non disponible\n\nCe cours **"${cours.titre}"** ne contient pas encore de contenu textuel lisible.\n\n**Causes possibles :**\n- Le fichier PDF est une image scannée (pas de texte sélectionnable)\n- Le fichier n'a pas encore été uploadé\n- Le format du fichier n'est pas supporté\n\n**Conseil :** Demandez à votre professeur de vérifier que le fichier PDF contient du texte sélectionnable, ou posez-moi directement une question sur la matière !`,
      });
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) return res.status(500).json({ error: "GROQ_API_KEY non configuré" });

    const contentSection = `Voici le contenu complet du cours :\n\n${courseText.trim()}`;

    const prompt = `Tu es un professeur expert et pédagogue. Explique le cours "${cours.titre}"${cours.chapitre ? ` (${cours.chapitre})` : ""} de façon simple, claire et accessible pour un élève.

${contentSection}

RÈGLES DE RÉPONSE ABSOLUES :
1. Utilise du **Markdown** structuré : titres (##, ###), listes à puces, **gras**, *italique*.
2. Structure en sections claires : 🎯 Objectif → 📌 Concepts clés (numérotés) → 💡 Exemples concrets → ⚠️ Points importants → 📝 Résumé.
3. Pour chaque concept : explication simple + exemple du quotidien ou analogie.
4. Termine par "✅ L'essentiel à retenir" avec 3 à 5 bullet points.
5. Langue : FRANÇAIS uniquement.
6. Ton : bienveillant, motivant, jamais condescendant.`;

    console.log(`[explain-auto] cours="${cours.titre}" courseText=${courseText.trim().length} chars`);

    const groqBody = {
        model:       "llama-3.3-70b-versatile",
        max_tokens:  2500,
        temperature: 0.35,
        messages:    [{ role: "user", content: prompt }],
      };
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(groqBody),
    });

    if (!response.ok) {
      const errBody = await response.text();
      console.error(`[explain-auto] Groq HTTP ${response.status}:`, errBody);
      return res.status(500).json({ error: `Erreur IA (status ${response.status}) : ${errBody.substring(0, 200)}` });
    }

    const data        = await response.json();
    const explanation = data.choices?.[0]?.message?.content ?? "";
    res.json({ explanation });
  } catch (err) {
    console.error("[explain-auto]", err);
    res.status(500).json({ error: err.message ?? "Erreur lors de la génération de l'explication IA" });
  }
});

module.exports = router;
