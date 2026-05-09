const nodemailer = require("nodemailer");

// Create reusable transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

/**
 * Send acceptance email to the user
 */
async function sendAcceptanceEmail(toEmail, userName) {
  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f8f9fa; border-radius: 12px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #7c3aed, #6d28d9); padding: 30px; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 24px;">🎓 EduCentre</h1>
        <p style="color: #e0d4ff; margin: 8px 0 0;">Centre de soutien scolaire</p>
      </div>
      <div style="padding: 30px;">
        <h2 style="color: #1e293b; margin-top: 0;">Félicitations, ${userName} !</h2>
        <p style="color: #475569; line-height: 1.6;">
          Votre demande d'inscription a été <strong style="color: #16a34a;">acceptée</strong> par l'administration d'EduCentre.
        </p>
        <p style="color: #475569; line-height: 1.6;">
          Vous pouvez désormais vous connecter à la plateforme avec votre email et mot de passe.
        </p>
        <div style="text-align: center; margin: 24px 0;">
          <a href="http://localhost:8083" style="display: inline-block; background: #7c3aed; color: white; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-weight: 600;">
            Se connecter
          </a>
        </div>
        <p style="color: #94a3b8; font-size: 13px;">
          Si vous avez des questions, n'hésitez pas à nous contacter en présentiel au centre.
        </p>
      </div>
      <div style="background: #f1f5f9; padding: 16px; text-align: center;">
        <p style="color: #94a3b8; font-size: 12px; margin: 0;">© 2026 EduCentre — Projet PFE</p>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: toEmail,
      subject: "✅ Votre inscription a été acceptée — EduCentre",
      html,
    });
    console.log(`📧 Acceptance email sent to ${toEmail}`);
  } catch (err) {
    console.error(`❌ Failed to send acceptance email to ${toEmail}:`, err.message);
  }
}

/**
 * Send rejection email to the user
 */
async function sendRejectionEmail(toEmail, userName) {
  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f8f9fa; border-radius: 12px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #7c3aed, #6d28d9); padding: 30px; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 24px;">🎓 EduCentre</h1>
        <p style="color: #e0d4ff; margin: 8px 0 0;">Centre de soutien scolaire</p>
      </div>
      <div style="padding: 30px;">
        <h2 style="color: #1e293b; margin-top: 0;">Bonjour, ${userName}</h2>
        <p style="color: #475569; line-height: 1.6;">
          Nous sommes désolés de vous informer que votre demande d'inscription a été <strong style="color: #dc2626;">refusée</strong>.
        </p>
        <p style="color: #475569; line-height: 1.6;">
          Pour plus d'informations, veuillez contacter l'administration d'EduCentre <strong>en présentiel</strong> au centre.
        </p>
        <div style="background: #fef2f2; border-left: 4px solid #dc2626; padding: 12px 16px; border-radius: 0 8px 8px 0; margin: 16px 0;">
          <p style="color: #991b1b; margin: 0; font-size: 14px;">
            📍 Contactez-nous en présentiel au centre EduCentre pour toute réclamation.
          </p>
        </div>
      </div>
      <div style="background: #f1f5f9; padding: 16px; text-align: center;">
        <p style="color: #94a3b8; font-size: 12px; margin: 0;">© 2026 EduCentre — Projet PFE</p>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: toEmail,
      subject: "❌ Votre inscription a été refusée — EduCentre",
      html,
    });
    console.log(`📧 Rejection email sent to ${toEmail}`);
  } catch (err) {
    console.error(`❌ Failed to send rejection email to ${toEmail}:`, err.message);
  }
}

/**
 * Send password reset email
 */
async function sendPasswordResetEmail(toEmail, userName, resetLink) {
  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f8f9fa; border-radius: 12px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #7c3aed, #6d28d9); padding: 30px; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 24px;">🎓 EduCentre</h1>
        <p style="color: #e0d4ff; margin: 8px 0 0;">Centre de soutien scolaire</p>
      </div>
      <div style="padding: 30px;">
        <h2 style="color: #1e293b; margin-top: 0;">Réinitialisation du mot de passe</h2>
        <p style="color: #475569; line-height: 1.6;">
          Bonjour <strong>${userName}</strong>,
        </p>
        <p style="color: #475569; line-height: 1.6;">
          Vous avez demandé la réinitialisation de votre mot de passe. Cliquez sur le bouton ci-dessous pour choisir un nouveau mot de passe :
        </p>
        <div style="text-align: center; margin: 24px 0;">
          <a href="${resetLink}" style="display: inline-block; background: #7c3aed; color: white; padding: 14px 36px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">
            Réinitialiser mon mot de passe
          </a>
        </div>
        <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 12px 16px; border-radius: 0 8px 8px 0; margin: 16px 0;">
          <p style="color: #92400e; margin: 0; font-size: 14px;">
            ⚠️ Ce lien expire dans <strong>1 heure</strong>. Si vous n'avez pas fait cette demande, ignorez cet email.
          </p>
        </div>
      </div>
      <div style="background: #f1f5f9; padding: 16px; text-align: center;">
        <p style="color: #94a3b8; font-size: 12px; margin: 0;">© 2026 EduCentre — Projet PFE</p>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: toEmail,
      subject: "🔑 Réinitialisation de votre mot de passe — EduCentre",
      html,
    });
    console.log(`📧 Password reset email sent to ${toEmail}`);
  } catch (err) {
    console.error(`❌ Failed to send reset email to ${toEmail}:`, err.message);
  }
}

/**
 * Send email to a student when they are added to a group
 */
async function sendGroupJoinEmail(toEmail, studentName, groupName, teacherName, matiere) {
  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f8f9fa; border-radius: 12px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #7c3aed, #6d28d9); padding: 30px; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 24px;">EduCentre</h1>
        <p style="color: #e0d4ff; margin: 8px 0 0;">Centre de soutien scolaire</p>
      </div>
      <div style="padding: 30px;">
        <h2 style="color: #1e293b; margin-top: 0;">Bonjour ${studentName} !</h2>
        <p style="color: #475569; line-height: 1.6;">
          Vous avez rejoint le groupe <strong style="color: #7c3aed;">${groupName}</strong>.
        </p>
        <div style="background: #f0fdf4; border-left: 4px solid #16a34a; padding: 12px 16px; border-radius: 0 8px 8px 0; margin: 16px 0;">
          <p style="color: #166534; margin: 0; font-size: 14px;">
            <strong>Enseignant :</strong> ${teacherName}<br/>
            <strong>Matiere :</strong> ${matiere}
          </p>
        </div>
        <p style="color: #475569; line-height: 1.6;">
          Connectez-vous a la plateforme pour consulter votre emploi du temps et les seances a venir.
        </p>
        <div style="text-align: center; margin: 24px 0;">
          <a href="${process.env.FRONTEND_URL || 'http://localhost:8081'}" style="display: inline-block; background: #7c3aed; color: white; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-weight: 600;">
            Acceder a EduCentre
          </a>
        </div>
      </div>
      <div style="background: #f1f5f9; padding: 16px; text-align: center;">
        <p style="color: #94a3b8; font-size: 12px; margin: 0;">2026 EduCentre - Projet PFE</p>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: toEmail,
      subject: `Vous avez rejoint le groupe "${groupName}" - EduCentre`,
      html,
    });
    console.log(`Email groupe-join envoye a ${toEmail}`);
  } catch (err) {
    console.error(`Echec envoi email groupe-join a ${toEmail}:`, err.message);
  }
}

/**
 * Send email to a student when their group is cancelled
 */
async function sendGroupCancelEmail(toEmail, studentName, groupName, teacherName, matiere) {
  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f8f9fa; border-radius: 12px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #dc2626, #b91c1c); padding: 30px; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 24px;">EduCentre</h1>
        <p style="color: #fecaca; margin: 8px 0 0;">Centre de soutien scolaire</p>
      </div>
      <div style="padding: 30px;">
        <h2 style="color: #1e293b; margin-top: 0;">Bonjour ${studentName},</h2>
        <p style="color: #475569; line-height: 1.6;">
          Nous vous informons que le groupe <strong style="color: #dc2626;">${groupName}</strong> a été annulé par l'enseignant.
        </p>
        <div style="background: #fef2f2; border-left: 4px solid #dc2626; padding: 12px 16px; border-radius: 0 8px 8px 0; margin: 16px 0;">
          <p style="color: #991b1b; margin: 0; font-size: 14px;">
            <strong>Groupe :</strong> ${groupName}<br/>
            <strong>Enseignant :</strong> ${teacherName}<br/>
            <strong>Matiere :</strong> ${matiere}
          </p>
        </div>
        <p style="color: #475569; line-height: 1.6;">
          Vous avez été retiré(e) de ce groupe. Pour plus d'informations ou pour consulter d'autres groupes disponibles, veuillez vous connecter a la plateforme.
        </p>
        <div style="text-align: center; margin: 24px 0;">
          <a href="${process.env.FRONTEND_URL || 'http://localhost:8081'}" style="display: inline-block; background: #7c3aed; color: white; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-weight: 600;">
            Acceder a EduCentre
          </a>
        </div>
      </div>
      <div style="background: #f1f5f9; padding: 16px; text-align: center;">
        <p style="color: #94a3b8; font-size: 12px; margin: 0;">2026 EduCentre - Projet PFE</p>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: toEmail,
      subject: `Groupe annulé : "${groupName}" - EduCentre`,
      html,
    });
    console.log(`📧 Group cancellation email sent to ${toEmail}`);
  } catch (err) {
    console.error(`❌ Failed to send group cancellation email to ${toEmail}:`, err.message);
  }
}

/**
 * Send welcome email to a teacher added by admin, including temporary password
 */
async function sendWelcomeTeacherEmail(toEmail, userName, tempPassword) {
  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f8f9fa; border-radius: 12px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #7c3aed, #6d28d9); padding: 30px; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 24px;">🎓 EduCentre</h1>
        <p style="color: #e0d4ff; margin: 8px 0 0;">Centre de soutien scolaire</p>
      </div>
      <div style="padding: 30px;">
        <h2 style="color: #1e293b; margin-top: 0;">Bienvenue, ${userName} !</h2>
        <p style="color: #475569; line-height: 1.6;">
          Votre compte <strong>enseignant</strong> a été créé par l'administration d'<strong>EduCentre</strong>.
        </p>
        <p style="color: #475569; line-height: 1.6;">Voici vos identifiants de connexion :</p>
        <div style="background: #f0f4ff; border: 1px solid #c7d2fe; border-radius: 8px; padding: 16px; margin: 16px 0;">
          <p style="margin: 0 0 8px; color: #3730a3;"><strong>Email :</strong> ${toEmail}</p>
          <p style="margin: 0; color: #3730a3;"><strong>Mot de passe temporaire :</strong>
            <code style="background: #e0e7ff; padding: 2px 8px; border-radius: 4px; font-size: 15px; letter-spacing: 1px;">${tempPassword}</code>
          </p>
        </div>
        <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 12px 16px; border-radius: 0 8px 8px 0; margin: 16px 0;">
          <p style="color: #92400e; margin: 0; font-size: 14px;">
            ⚠️ Ce mot de passe est <strong>temporaire et non sécurisé</strong>. Veuillez le modifier dès votre première connexion
            depuis la page <em>Paramètres du profil</em>.
          </p>
        </div>
        <div style="text-align: center; margin: 24px 0;">
          <a href="${process.env.FRONTEND_URL || 'http://localhost:8081'}/login"
            style="display: inline-block; background: #7c3aed; color: white; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-weight: 600;">
            Se connecter
          </a>
        </div>
      </div>
      <div style="background: #f1f5f9; padding: 16px; text-align: center;">
        <p style="color: #94a3b8; font-size: 12px; margin: 0;">© 2026 EduCentre — Projet PFE</p>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: toEmail,
      subject: "🎓 Bienvenue sur EduCentre — Vos identifiants de connexion",
      html,
    });
    console.log(`📧 Welcome-teacher email sent to ${toEmail}`);
  } catch (err) {
    console.error(`❌ Failed to send welcome-teacher email to ${toEmail}:`, err.message);
  }
}

/**
 * Send email to admin when an archived teacher tries to login
 */
async function sendArchivedLoginAttemptEmail(adminEmail, adminName, teacherName, teacherEmail, attemptTime, restoreLink) {
  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f8f9fa; border-radius: 12px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #d97706, #b45309); padding: 30px; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 24px;">🎓 EduCentre</h1>
        <p style="color: #fef3c7; margin: 8px 0 0;">Alerte — Tentative de connexion</p>
      </div>
      <div style="padding: 30px;">
        <h2 style="color: #1e293b; margin-top: 0;">Bonjour ${adminName},</h2>
        <p style="color: #475569; line-height: 1.6;">
          Un enseignant dont le compte est <strong style="color: #d97706;">archivé</strong> a tenté de se connecter à la plateforme EduCentre.
        </p>
        <div style="background: #fffbeb; border-left: 4px solid #f59e0b; padding: 14px 18px; border-radius: 0 8px 8px 0; margin: 20px 0;">
          <p style="color: #78350f; margin: 0 0 6px; font-size: 14px;"><strong>Enseignant :</strong> ${teacherName}</p>
          <p style="color: #78350f; margin: 0 0 6px; font-size: 14px;"><strong>Email :</strong> ${teacherEmail}</p>
          <p style="color: #78350f; margin: 0; font-size: 14px;"><strong>Date et heure :</strong> ${attemptTime}</p>
        </div>
        <p style="color: #475569; line-height: 1.6;">
          Si vous souhaitez réactiver ce compte, cliquez sur le bouton ci-dessous :
        </p>
        <div style="text-align: center; margin: 24px 0; display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
          <a href="${restoreLink}" style="display: inline-block; background: #16a34a; color: white; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 15px;">
            ✅ Restaurer maintenant
          </a>
        </div>
        <p style="color: #94a3b8; font-size: 13px; text-align: center;">
          Vous pouvez aussi gérer les comptes depuis la page <strong>Enseignants</strong> dans le tableau de bord administrateur.
        </p>
      </div>
      <div style="background: #f1f5f9; padding: 16px; text-align: center;">
        <p style="color: #94a3b8; font-size: 12px; margin: 0;">© 2026 EduCentre — Projet PFE</p>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: adminEmail,
      subject: `⚠️ Tentative de connexion — compte archivé : ${teacherName}`,
      html,
    });
    console.log(`📧 Archived login alert sent to admin (${adminEmail})`);
  } catch (err) {
    console.error(`❌ Failed to send archived login alert:`, err.message);
  }
}

/**
 * Send email to teacher when their account is restored by admin
 */
async function sendTeacherRestoredEmail(toEmail, teacherName) {
  const loginLink = `${process.env.FRONTEND_URL || "http://localhost:8081"}/login`;
  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f8f9fa; border-radius: 12px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #16a34a, #15803d); padding: 30px; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 24px;">🎓 EduCentre</h1>
        <p style="color: #dcfce7; margin: 8px 0 0;">Compte restauré</p>
      </div>
      <div style="padding: 30px;">
        <h2 style="color: #1e293b; margin-top: 0;">Bonjour ${teacherName},</h2>
        <p style="color: #475569; line-height: 1.6;">
          Votre compte enseignant a été <strong style="color: #16a34a;">restauré</strong> par l'administration.
        </p>
        <p style="color: #475569; line-height: 1.6;">
          Vous pouvez maintenant vous reconnecter à la plateforme EduCentre.
        </p>
        <div style="text-align: center; margin: 24px 0;">
          <a href="${loginLink}" style="display: inline-block; background: #16a34a; color: white; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 15px;">
            Se connecter
          </a>
        </div>
      </div>
      <div style="background: #f1f5f9; padding: 16px; text-align: center;">
        <p style="color: #94a3b8; font-size: 12px; margin: 0;">© 2026 EduCentre — Projet PFE</p>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: toEmail,
      subject: "✅ Votre compte enseignant a été restauré — EduCentre",
      html,
    });
    console.log(`📧 Teacher-restored email sent to ${toEmail}`);
  } catch (err) {
    console.error("❌ Failed to send teacher-restored email:", err.message);
  }
}

/**
 * Send email to student when a new session is reserved for their group
 */
async function sendSessionReservedEmail(toEmail, studentName, payload) {
  const { teacherName, groupName, matiere, date, heureDebut, heureFin, salleNom } = payload;
  const appLink = `${process.env.FRONTEND_URL || "http://localhost:8081"}`;
  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f8f9fa; border-radius: 12px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #2563eb, #1d4ed8); padding: 30px; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 24px;">🎓 EduCentre</h1>
        <p style="color: #dbeafe; margin: 8px 0 0;">Nouvelle séance planifiée</p>
      </div>
      <div style="padding: 30px;">
        <h2 style="color: #1e293b; margin-top: 0;">Bonjour ${studentName},</h2>
        <p style="color: #475569; line-height: 1.6;">
          Une nouvelle séance a été ajoutée pour votre groupe <strong>${groupName}</strong>.
        </p>
        <div style="background: #eff6ff; border-left: 4px solid #3b82f6; padding: 12px 16px; border-radius: 0 8px 8px 0; margin: 16px 0;">
          <p style="color: #1e3a8a; margin: 0; font-size: 14px;">
            <strong>Enseignant :</strong> ${teacherName}<br/>
            <strong>Matière :</strong> ${matiere}<br/>
            <strong>Date :</strong> ${date}<br/>
            <strong>Horaire :</strong> ${heureDebut} - ${heureFin}<br/>
            <strong>Salle :</strong> ${salleNom}
          </p>
        </div>
        <div style="text-align: center; margin: 24px 0;">
          <a href="${appLink}" style="display: inline-block; background: #2563eb; color: white; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-weight: 600;">
            Voir mon planning
          </a>
        </div>
      </div>
      <div style="background: #f1f5f9; padding: 16px; text-align: center;">
        <p style="color: #94a3b8; font-size: 12px; margin: 0;">© 2026 EduCentre — Projet PFE</p>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: toEmail,
      subject: `📅 Nouvelle séance - ${groupName} (${date} ${heureDebut})`,
      html,
    });
    console.log(`📧 Session reservation email sent to ${toEmail}`);
  } catch (err) {
    console.error(`❌ Failed to send session reservation email to ${toEmail}:`, err.message);
  }
}

module.exports = { sendAcceptanceEmail, sendRejectionEmail, sendPasswordResetEmail, sendGroupJoinEmail, sendGroupCancelEmail, sendWelcomeTeacherEmail, sendArchivedLoginAttemptEmail, sendTeacherRestoredEmail, sendSessionReservedEmail };
