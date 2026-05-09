import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Users, Copy, Check, GraduationCap, LogIn, AlertCircle, BookOpen, Plus, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { groupsService } from "@/services/groups.service";
import type { Group } from "@/types";

// ─── Copy-code chip ──────────────────────────────────────────────────────────

function CopyCodeChip({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() =>
        navigator.clipboard.writeText(code).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        })
      }
      className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 hover:bg-primary/20 transition-colors text-primary font-mono text-xs font-semibold"
    >
      {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
      {code}
    </button>
  );
}

// ─── Join course modal ────────────────────────────────────────────────────────

interface JoinCourseModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onJoined: (group: Group) => void;
}

function JoinCourseModal({ open, onOpenChange, onJoined }: JoinCourseModalProps) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleJoin = async () => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
      setError("Veuillez entrer un code");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const group = await groupsService.joinByCode(trimmed);
      onJoined(group);
      setCode("");
      onOpenChange(false);
    } catch (e: any) {
      setError(e?.message ?? "Code invalide ou groupe introuvable");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Rejoindre un cours</DialogTitle>
          <DialogDescription>
            Entrez le code de cours fourni par votre enseignant
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 mt-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Code du cours</label>
            <Input
              placeholder="ex : MATH-4X9K"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                setError("");
              }}
              onKeyDown={(e) => e.key === "Enter" && handleJoin()}
              className="font-mono tracking-widest uppercase text-center"
              maxLength={9}
              autoFocus
            />
          </div>
          {error && (
            <div className="flex gap-2 p-3 rounded-lg bg-destructive/10 text-destructive">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="text-sm">{error}</p>
            </div>
          )}
          <div className="flex gap-2 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Annuler
            </Button>
            <Button onClick={handleJoin} disabled={loading} className="flex-1">
              {loading ? "Connexion…" : "Rejoindre"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Group card ──────────────────────────────────────────────────────────────

function GroupCard({ group }: { group: Group }) {
  const navigate = useNavigate();
  return (
    <Card
      className="border-0 shadow-sm hover:shadow-md transition-shadow cursor-pointer group"
      onClick={() => navigate(`/student/cours/${group.id}`)}
    >
      <CardContent className="p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-foreground text-sm md:text-base truncate">{group.name}</p>
            <p className="text-xs text-muted-foreground mt-1 truncate">{group.teacherName}</p>
          </div>
          <div className="flex items-center gap-1.5">
            <Badge variant="secondary" className="shrink-0 text-xs">{group.matiere}</Badge>
            <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        </div>
        
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          {group.niveau && <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-muted"><GraduationCap className="w-3 h-3" />{group.niveau}</span>}
          <span className="flex items-center gap-1">
            <Users className="w-3 h-3" />
            {group.students.length} élève{group.students.length !== 1 ? "s" : ""}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Empty state ─────────────────────────────────────────────────────────────

interface EmptyStateProps {
  onJoinClick: () => void;
  loading?: boolean;
}

function EmptyState({ onJoinClick, loading }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-4">
      <div className="text-center space-y-6 max-w-md">
        <div className="flex justify-center">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
            <BookOpen className="w-8 h-8 text-primary" />
          </div>
        </div>
        <div className="space-y-2">
          <h3 className="text-xl font-semibold text-foreground">Aucun cours pour l'instant</h3>
          <p className="text-sm text-muted-foreground">
            Rejoignez des cours en utilisant le code fourni par votre enseignant.
          </p>
        </div>
        <Button size="lg" onClick={onJoinClick} disabled={loading} className="gap-2">
          <Plus className="w-4 h-4" />
          {loading ? "Chargement…" : "Rejoindre un cours"}
        </Button>
      </div>
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function StudentGroups() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [joinDialogOpen, setJoinDialogOpen] = useState(false);

  const refresh = useCallback(() => {
    setLoading(true);
    groupsService.getMyGroups()
      .then((rows) =>
        setGroups(
          rows
            .map((g) => ({ ...g, createdAt: new Date(g.createdAt) }))
            .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0))
        )
      )
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleJoined = (group: Group) => {
    setGroups((prev) => {
      if (prev.some((g) => g.id === group.id)) return prev;
      return [{ ...group, createdAt: new Date(group.createdAt) }, ...prev];
    });
  };

  if (groups.length === 0 && loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <GraduationCap className="w-6 h-6" />
            Mes cours
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Chargement de vos cours…
          </p>
        </div>
        <div className="flex justify-center py-12">
          <div className="text-muted-foreground">Chargement…</div>
        </div>
      </div>
    );
  }

  if (groups.length === 0) {
    return (
      <div className="space-y-6">
        {/* Onboarding Banner */}
        <div className="bg-gradient-to-r from-primary/10 to-primary/5 border border-primary/20 rounded-lg p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
          <div>
            <h2 className="font-semibold text-foreground text-sm">Prochaine étape requise</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Vous devez rejoindre au moins un cours pour accéder au tableau de bord complet. Demandez le code du cours à votre enseignant.
            </p>
          </div>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <GraduationCap className="w-6 h-6" />
            Mes cours
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Retrouvez tous vos cours en un seul endroit
          </p>
        </div>
        <EmptyState 
          onJoinClick={() => setJoinDialogOpen(true)} 
          loading={loading}
        />
        <JoinCourseModal
          open={joinDialogOpen}
          onOpenChange={setJoinDialogOpen}
          onJoined={handleJoined}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <GraduationCap className="w-6 h-6" />
            Mes cours
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {groups.length} cours{groups.length !== 1 ? "s" : ""} — Sélectionnez un cours pour commencer
          </p>
        </div>
        <Button 
          onClick={() => setJoinDialogOpen(true)}
          variant="outline"
          className="gap-2"
        >
          <Plus className="w-4 h-4" />
          Ajouter un cours
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {groups.map((g) => (
          <GroupCard key={g.id} group={g} />
        ))}
      </div>

      <JoinCourseModal
        open={joinDialogOpen}
        onOpenChange={setJoinDialogOpen}
        onJoined={handleJoined}
      />
    </div>
  );
}
