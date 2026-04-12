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

module.exports = { sendAcceptanceEmail, sendRejectionEmail, sendPasswordResetEmail, sendGroupJoinEmail };
