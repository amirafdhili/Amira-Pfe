import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { groupsService } from "@/services/groups.service";
import { useToast } from "@/hooks/useToast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { AlertCircle, CheckCircle2, ArrowRight, LogIn, LayoutDashboard, Plus } from "lucide-react";
import { motion } from "framer-motion";
import type { Group } from "@/types";

// ─── Join course modal ────────────────────────────────────────────────────────
function JoinCourseModal({
  open,
  onOpenChange,
  onJoined,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onJoined: (g: Group) => void;
}) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleJoin = async () => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) { setError("Veuillez entrer un code"); return; }
    setLoading(true);
    setError("");
    try {
      const group = await groupsService.joinByCode(trimmed);
      onJoined(group);
      setCode("");
      onOpenChange(false);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Code invalide ou groupe introuvable");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Rejoindre un cours</DialogTitle>
          <DialogDescription>
            Entrez le code fourni par votre enseignant ou l'administration.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 mt-2">
          <Input
            placeholder="ex : MATH-4X9K"
            value={code}
            onChange={(e) => { setCode(e.target.value.toUpperCase()); setError(""); }}
            onKeyDown={(e) => e.key === "Enter" && handleJoin()}
            className="font-mono tracking-widest uppercase text-center text-lg"
            maxLength={9}
            autoFocus
          />
          {error && (
            <div className="flex gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              {error}
            </div>
          )}
          <div className="flex gap-2 pt-1">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading} className="flex-1">
              Annuler
            </Button>
            <Button onClick={handleJoin} disabled={loading} className="flex-1 bg-violet-600 hover:bg-violet-700">
              {loading ? "Connexion…" : "Rejoindre"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function StudentWelcome() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [joinOpen, setJoinOpen] = useState(false);

  const firstName = user?.name?.split(" ")[0] ?? "Élève";

  const handleJoined = (group: Group) => {
    toast({
      title: "Cours rejoint ! 🎉",
      description: `Vous avez rejoint "${group.name}" avec succès.`,
    });
    navigate("/student", { replace: true });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-indigo-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex flex-col items-center justify-center p-6">

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-10"
      >
        <p className="text-xs font-semibold tracking-widest text-violet-500 uppercase mb-2">
          Parcours élève
        </p>
        <h1
          className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white"
          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
        >
          Rejoindre un cours
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-2 text-sm">
          Entrez le code fourni par votre enseignant pour accéder au tableau de bord
        </p>
      </motion.div>

      {/* Step cards */}
      <div className="flex flex-col md:flex-row items-center gap-4 md:gap-6 w-full max-w-3xl">

        {/* Step 1 — Connexion (done) */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="flex-1 w-full"
        >
          <div className="rounded-2xl border border-green-200 bg-white/80 dark:bg-slate-800/80 shadow-md p-6 relative">
            {/* Step badge */}
            <div className="flex items-center gap-2 mb-4">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-green-500 text-white text-xs font-bold">
                ✓
              </span>
              <span className="text-sm font-semibold text-green-600 dark:text-green-400">
                Connexion
              </span>
            </div>

            {/* Fake login card preview */}
            <div className="space-y-3 opacity-60 pointer-events-none select-none">
              <div>
                <p className="text-xs text-slate-500 mb-1">Email</p>
                <div className="h-9 bg-slate-100 dark:bg-slate-700 rounded-lg px-3 flex items-center text-sm text-slate-400 font-mono truncate">
                  {user?.email ?? "eleve@email.com"}
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">Mot de passe</p>
                <div className="h-9 bg-slate-100 dark:bg-slate-700 rounded-lg px-3 flex items-center text-sm text-slate-400">
                  ••••••••
                </div>
              </div>
              <div className="h-9 bg-violet-400 rounded-lg flex items-center justify-center text-white text-sm font-medium gap-2">
                <LogIn className="w-4 h-4" /> Se connecter
              </div>
            </div>

            {/* Completed overlay badge */}
            <div className="absolute top-4 right-4">
              <CheckCircle2 className="w-5 h-5 text-green-500" />
            </div>
          </div>
        </motion.div>

        {/* Arrow */}
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="text-violet-400 rotate-90 md:rotate-0"
        >
          <ArrowRight className="w-8 h-8" />
        </motion.div>

        {/* Step 2 — Tableau de bord (active) */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="flex-1 w-full"
        >
          <div className="rounded-2xl border-2 border-violet-400 bg-white/90 dark:bg-slate-800/90 shadow-xl p-6 ring-2 ring-violet-200 dark:ring-violet-800">
            {/* Step badge */}
            <div className="flex items-center gap-2 mb-4">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-violet-600 text-white text-xs font-bold">
                2
              </span>
              <span className="text-sm font-semibold text-violet-600 dark:text-violet-400 flex items-center gap-1">
                <LayoutDashboard className="w-3.5 h-3.5" />
                Tableau de bord
              </span>
            </div>

            {/* Dashboard preview */}
            <div className="space-y-3">
              <p className="font-semibold text-slate-800 dark:text-white">
                Bonjour, {firstName} 👋
              </p>
              <p className="text-sm text-slate-500">Mes cours</p>

              {/* Empty course slot */}
              <div className="border-2 border-dashed border-slate-200 dark:border-slate-600 rounded-xl p-4 text-center space-y-3">
                <p className="text-sm text-slate-400 dark:text-slate-500">
                  Aucun cours pour l'instant
                </p>
                <Button
                  onClick={() => setJoinOpen(true)}
                  className="bg-violet-600 hover:bg-violet-700 text-white rounded-full px-5 gap-2 text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Rejoindre un cours
                </Button>
              </div>

              <p className="text-xs text-slate-400 text-center">
                Clique sur le bouton pour entrer un code
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Profile link */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="mt-8 text-sm text-slate-400"
      >
        Vous pouvez aussi{" "}
        <button
          onClick={() => navigate("/student/profile")}
          className="text-violet-600 hover:text-violet-700 font-medium underline underline-offset-2"
        >
          modifier votre profil
        </button>{" "}
        en attendant.
      </motion.p>

      {/* Join modal */}
      <JoinCourseModal
        open={joinOpen}
        onOpenChange={setJoinOpen}
        onJoined={handleJoined}
      />
    </div>
  );
}
