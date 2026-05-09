import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import type { UserRole, LoginResult } from "@/hooks/useAuth";
import { authService } from "@/services/auth.service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { GraduationCap, Eye, EyeOff, Clock, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/useToast";
import { motion } from "framer-motion";
import FloatingElements from "@/components/shared/FloatingElements";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export default function Login() {
  const [email, setEmail]             = useState("");
  const [password, setPassword]       = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError]   = useState<string | null>(null);
  const [errors, setErrors]           = useState<{ email?: string; password?: string }>({});
  const [forgotOpen, setForgotOpen]   = useState(false);
  const [resetEmail, setResetEmail]   = useState("");
  const [resetError, setResetError]   = useState("");
  const [resetSent, setResetSent]     = useState(false);
  const [submitting, setSubmitting]   = useState(false);

  const { login } = useAuth();
  const navigate  = useNavigate();
  const { toast } = useToast();

  const validate = () => {
    const errs: { email?: string; password?: string } = {};
    if (!email.trim()) errs.email = "L'email est obligatoire";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      errs.email = "Format d'email invalide";
    if (!password.trim()) errs.password = "Le mot de passe est obligatoire";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (!validate()) return;

    setSubmitting(true);
    const result: LoginResult = await login(email, password);
    setSubmitting(false);

    if (!result.ok) {
      const errCode = (result as { ok: false; error: string }).error;
      if (errCode === "account_pending") {
        setLoginError("Votre compte est en attente de validation par l'administrateur. Vous serez notifié par email.");
      } else if (errCode === "account_archived") {
        setLoginError("Ce compte a été archivé. Veuillez contacter l'administrateur.");
      } else if (errCode === "server_error") {
        setLoginError("Connexion impossible au serveur. Vérifiez que le backend est démarré puis réessayez.");
      } else {
        setLoginError("Email ou mot de passe incorrect.");
      }
      return;
    }

    const routes: Record<UserRole, string> = {
      admin: "/admin", teacher: "/teacher", student: "/student",
    };
    navigate(routes[result.user.role]);
  };

  const handleForgotPassword = async () => {
    if (!resetEmail.trim()) { setResetError("L'email est obligatoire"); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resetEmail)) { setResetError("Format d'email invalide"); return; }
    setResetError("");
    setSubmitting(true);
    try {
      await authService.forgotPassword(resetEmail.trim());
      setResetSent(true);
      toast({ title: "Email envoyé", description: "Si un compte existe avec cet email, un lien de réinitialisation a été envoyé." });
    } catch {
      setResetError("Erreur lors de l'envoi. Réessayez.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-gradient-to-br from-violet-50 via-white to-pink-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 p-4 overflow-hidden">
      <FloatingElements />

      {/* Theme toggle */}
      <div className="fixed top-4 right-4 z-50">
        <ThemeToggle className="rounded-full bg-white/80 dark:bg-slate-800/80 backdrop-blur shadow-sm" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative z-10 w-full max-w-sm space-y-8"
      >
        {/* Logo */}
        <div className="text-center space-y-2">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.2 }}
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-violet-600 text-white mb-2 shadow-lg shadow-violet-300/40"
          >
            <GraduationCap className="w-8 h-8" />
          </motion.div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>EduCentre</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Plateforme de gestion de soutien scolaire</p>
        </div>

        <Card className="border-0 shadow-2xl shadow-violet-200/30 dark:shadow-black/20 backdrop-blur-sm bg-white/90 dark:bg-slate-800/90 rounded-3xl">
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              {loginError && (
                <Alert
                  variant={loginError.includes("attente") ? "default" : "destructive"}
                  className={loginError.includes("attente") ? "border-amber-300 bg-amber-50 text-amber-900" : undefined}
                >
                  {loginError.includes("attente")
                    ? <Clock className="h-4 w-4 text-amber-600" />
                    : <AlertCircle className="h-4 w-4" />}
                  <AlertDescription>{loginError}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" placeholder="votre@email.com" value={email}
                  autoComplete="email"
                  onChange={(e) => { setEmail(e.target.value); setLoginError(null); if (errors.email) setErrors(p => ({ ...p, email: undefined })); }}
                  className={errors.email ? "border-destructive" : ""} />
                {errors.email && <p className="text-xs text-destructive font-medium">{errors.email}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Mot de passe</Label>
                <div className="relative">
                  <Input id="password" type={showPassword ? "text" : "password"} placeholder="••••••••"
                    value={password} autoComplete="current-password"
                    onChange={(e) => { setPassword(e.target.value); setLoginError(null); if (errors.password) setErrors(p => ({ ...p, password: undefined })); }}
                    className={errors.password ? "border-destructive pr-10" : "pr-10"} />
                  <button type="button" onClick={() => setShowPassword(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && <p className="text-xs text-destructive font-medium">{errors.password}</p>}
              </div>

              <div className="flex justify-end">
                <button type="button" onClick={() => { setForgotOpen(true); setResetSent(false); setResetEmail(""); setResetError(""); }}
                  className="text-xs text-primary hover:underline">
                  Mot de passe oublié ?
                </button>
              </div>

              <Button type="submit" className="w-full font-semibold rounded-xl bg-violet-600 hover:bg-violet-700 shadow-md shadow-violet-300/30" disabled={submitting}>
                {submitting ? "Connexion..." : "Se connecter"}
              </Button>
            </form>

            <div className="mt-4 text-center">
              <button type="button" onClick={() => navigate("/signup")} className="text-sm text-violet-600 hover:underline font-medium">
                Pas encore de compte ? S'inscrire
              </button>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-slate-400 dark:text-slate-500">© 2026 EduCentre — Projet PFE</p>
      </motion.div>

      {/* Forgot password dialog */}
      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Réinitialiser le mot de passe</DialogTitle>
            <DialogDescription>Entrez votre adresse email pour recevoir un lien de réinitialisation.</DialogDescription>
          </DialogHeader>
          {resetSent ? (
            <div className="text-center py-4 space-y-2">
              <div className="w-12 h-12 rounded-full bg-primary/10 text-primary mx-auto flex items-center justify-center text-xl">✓</div>
              <p className="text-sm text-foreground font-medium">Email envoyé !</p>
              <p className="text-xs text-muted-foreground">Vérifiez votre boîte à <strong>{resetEmail}</strong></p>
              <Button variant="outline" size="sm" onClick={() => setForgotOpen(false)}>Fermer</Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="reset-email">Email</Label>
                <Input id="reset-email" type="email" placeholder="votre@email.com" value={resetEmail}
                  onChange={(e) => { setResetEmail(e.target.value); setResetError(""); }}
                  className={resetError ? "border-destructive" : ""} />
                {resetError && <p className="text-xs text-destructive font-medium">{resetError}</p>}
              </div>
              <Button onClick={handleForgotPassword} className="w-full">Envoyer le lien</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

