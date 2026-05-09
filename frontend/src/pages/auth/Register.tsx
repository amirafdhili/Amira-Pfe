import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { GraduationCap, CheckCircle, Eye, EyeOff } from "lucide-react";
import { useToast } from "@/hooks/useToast";
import { motion } from "framer-motion";
import { registrationsService } from "@/services/registrations.service";
import FloatingElements from "@/components/shared/FloatingElements";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

interface FormData {
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  adresse: string;
  password: string;
  confirmPassword: string;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

export default function Signup() {
  const [submitted, setSubmitted]           = useState(false);
  const [showPassword, setShowPassword]     = useState(false);
  const [showConfirm, setShowConfirm]       = useState(false);
  const [form, setForm] = useState<FormData>({
    nom: "", prenom: "", email: "", telephone: "", adresse: "",
    password: "", confirmPassword: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const navigate = useNavigate();
  const { toast } = useToast();

  const update = (field: keyof FormData, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validate = (): boolean => {
    const errs: FormErrors = {};
    if (!form.nom.trim())    errs.nom    = "Obligatoire";
    if (!form.prenom.trim()) errs.prenom = "Obligatoire";
    if (!form.email.trim())  errs.email  = "Obligatoire";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = "Email invalide";
    if (!form.telephone.trim()) errs.telephone = "Obligatoire";
    else if (!/^\d{8}$/.test(form.telephone.replace(/\s/g, ""))) errs.telephone = "8 chiffres requis";
    if (!form.adresse.trim()) errs.adresse = "Obligatoire";
    if (!form.password)       errs.password = "Obligatoire";
    else if (form.password.length < 8) errs.password = "8 caractères minimum";
    if (!form.confirmPassword) errs.confirmPassword = "Obligatoire";
    else if (form.password !== form.confirmPassword) errs.confirmPassword = "Les mots de passe ne correspondent pas";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      nom: form.nom,
      prenom: form.prenom,
      email: form.email,
      password: form.password,
      telephone: form.telephone,
      adresse: form.adresse,
      role: "student",
    };

    try {
      await registrationsService.create(payload);
      setSubmitted(true);
      toast({
        title: "Compte créé avec succès ! 🎉",
        description: "Vous pouvez maintenant vous connecter.",
      });
    } catch {
      toast({ title: "Erreur", description: "Une erreur est survenue.", variant: "destructive" });
    }
  };

  /* ── Success screen ───────────────────────────────────── */
  if (submitted) {
    return (
      <div className="relative min-h-screen flex items-center justify-center bg-gradient-to-br from-violet-50 via-white to-pink-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 p-4 overflow-hidden">
        <FloatingElements />
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="relative z-10 w-full max-w-md text-center space-y-6"
        >
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Compte créé ! 🎉</h2>
          <p className="text-slate-500 dark:text-slate-400">
            Bienvenue ! Votre compte a été créé avec succès. Vous pouvez maintenant vous connecter à la plateforme.
          </p>
          <Button onClick={() => navigate("/login")} variant="outline" className="rounded-xl">
            Retour à la connexion
          </Button>
        </motion.div>
      </div>
    );
  }

  /* ── Form ─────────────────────────────────────────────── */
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
        className="relative z-10 w-full max-w-lg space-y-6"
      >
        {/* Logo */}
        <div className="text-center space-y-2">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.2 }}
            className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-violet-600 text-white shadow-lg shadow-violet-300/40"
          >
            <GraduationCap className="w-7 h-7" />
          </motion.div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Inscription</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Créez votre demande d'inscription</p>
        </div>

        <Card className="border-0 shadow-2xl shadow-violet-200/30 dark:shadow-black/20 backdrop-blur-sm bg-white/90 dark:bg-slate-800/90 rounded-3xl">
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Nom & Prénom */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="nom">Nom</Label>
                  <Input id="nom" placeholder="Ben Ali" value={form.nom}
                    onChange={(e) => update("nom", e.target.value)}
                    className={errors.nom ? "border-destructive" : ""} />
                  {errors.nom && <p className="text-xs text-destructive">{errors.nom}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prenom">Prénom</Label>
                  <Input id="prenom" placeholder="Sana" value={form.prenom}
                    onChange={(e) => update("prenom", e.target.value)}
                    className={errors.prenom ? "border-destructive" : ""} />
                  {errors.prenom && <p className="text-xs text-destructive">{errors.prenom}</p>}
                </div>
              </div>

              {/* Email */}
              <div className="space-y-1.5">
                <Label htmlFor="signup-email">Email</Label>
                <Input id="signup-email" type="email" placeholder="votre@email.com" value={form.email}
                  onChange={(e) => update("email", e.target.value)}
                  className={errors.email ? "border-destructive" : ""} />
                {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
              </div>

              {/* Téléphone */}
              <div className="space-y-1.5">
                <Label htmlFor="telephone">Téléphone</Label>
                <Input id="telephone" placeholder="12 345 678" value={form.telephone}
                  onChange={(e) => update("telephone", e.target.value)}
                  className={errors.telephone ? "border-destructive" : ""} />
                {errors.telephone && <p className="text-xs text-destructive">{errors.telephone}</p>}
              </div>

              {/* Adresse */}
              <div className="space-y-1.5">
                <Label htmlFor="adresse">Adresse</Label>
                <Input id="adresse" placeholder="Rue, Ville" value={form.adresse}
                  onChange={(e) => update("adresse", e.target.value)}
                  className={errors.adresse ? "border-destructive" : ""} />
                {errors.adresse && <p className="text-xs text-destructive">{errors.adresse}</p>}
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <Label htmlFor="password">Mot de passe</Label>
                <div className="relative">
                  <Input id="password" type={showPassword ? "text" : "password"} placeholder="••••••••"
                    value={form.password} onChange={(e) => update("password", e.target.value)}
                    className={errors.password ? "border-destructive pr-10" : "pr-10"} />
                  <button type="button" onClick={() => setShowPassword(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && <p className="text-xs text-destructive">{errors.password}</p>}
              </div>

              {/* Confirm Password */}
              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
                <div className="relative">
                  <Input id="confirmPassword" type={showConfirm ? "text" : "password"} placeholder="••••••••"
                    value={form.confirmPassword} onChange={(e) => update("confirmPassword", e.target.value)}
                    className={errors.confirmPassword ? "border-destructive pr-10" : "pr-10"} />
                  <button type="button" onClick={() => setShowConfirm(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.confirmPassword && <p className="text-xs text-destructive">{errors.confirmPassword}</p>}
              </div>

              <Button type="submit" className="w-full font-semibold rounded-xl bg-violet-600 hover:bg-violet-700 shadow-md shadow-violet-300/30">Envoyer la demande</Button>
            </form>

            <div className="mt-4 text-center">
              <button type="button" onClick={() => navigate("/login")}
                className="text-sm text-violet-600 hover:underline font-medium">
                Déjà un compte ? Se connecter
              </button>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-slate-400 dark:text-slate-500">© 2026 EduCentre — Projet PFE</p>
      </motion.div>
    </div>
  );
}

