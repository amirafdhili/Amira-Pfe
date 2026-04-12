import { useEffect, useState } from "react";
import { Plus, Search } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/useToast";
import { useGroups } from "@/hooks/useGroups";
import { useAuth } from "@/hooks/useAuth";
import { evaluationsService, type EvaluationRecord } from "@/services/evaluations.service";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Evaluation {
  id: string;
  titre: string;
  type: string;
  groupe: string;
  date: string;
  moyenneClasse: number;
}

const TYPES = ["Test", "Quiz", "Devoir", "Examen", "TP"];

// ─── Component ────────────────────────────────────────────────────────────────

export default function TeacherEvaluations() {
  const [evals, setEvals]           = useState<Evaluation[]>([]);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    titre: "", type: "", groupe: "", date: "", moyenneClasse: "",
  });

  const { toast } = useToast();
  const { groups } = useGroups();
  const { user } = useAuth();

  const myValidatedGroups = groups.filter(
    (g) => g.teacherId === user?.id && g.status === "confirme"
  );

  useEffect(() => {
    if (!user?.id) return;
    evaluationsService
      .getAll(user.id)
      .then((rows) =>
        setEvals(
          rows.map((r) => ({
            id: r.id,
            titre: r.titre,
            type: r.type,
            groupe: r.groupe ?? "",
            date: r.date,
            moyenneClasse: r.moyenneClasse ?? 0,
          }))
        )
      )
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user?.id]);

  const filtered = evals.filter((e) =>
    e.titre.toLowerCase().includes(search.toLowerCase()) ||
    e.groupe.toLowerCase().includes(search.toLowerCase())
  );

  const handleAdd = () => {
    if (!form.titre || !form.type || !form.groupe || !form.date) {
      toast({ title: "Champs requis", description: "Remplissez tous les champs.", variant: "destructive" });
      return;
    }
    const payload = {
      titre: form.titre,
      type: form.type,
      groupe: form.groupe,
      matiere: form.groupe.split(" - ")[0] || "",
      date: form.date,
      participants: 0,
      moyenneClasse: Number(form.moyenneClasse) || 0,
      teacherId: user?.id ?? "",
    };
    const optimistic: Evaluation = {
      id: `tmp-${Date.now()}`,
      titre: payload.titre,
      type: payload.type,
      groupe: payload.groupe,
      date: payload.date,
      moyenneClasse: payload.moyenneClasse,
    };
    setEvals((prev) => [optimistic, ...prev]);
    setForm({ titre: "", type: "", groupe: "", date: "", moyenneClasse: "" });
    setDialogOpen(false);
    toast({ title: "Évaluation créée", description: `"${payload.titre}" a été ajoutée.` });

    evaluationsService.create(payload).then((created) => {
      setEvals((prev) => prev.map((e) => (e.id === optimistic.id ? { ...e, id: created.id } : e)));
    }).catch(console.error);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Mes évaluations</h1>
          <p className="text-muted-foreground text-sm">
            {evals.length} évaluation{evals.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Créer une évaluation
        </Button>
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Rechercher..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Titre</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Groupe</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Moy. classe</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                    Aucune évaluation trouvée
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="font-medium">{e.titre}</TableCell>
                    <TableCell><Badge variant="outline">{e.type}</Badge></TableCell>
                    <TableCell>{e.groupe}</TableCell>
                    <TableCell className="text-muted-foreground">{e.date}</TableCell>
                    <TableCell>
                      <span className={`font-semibold ${e.moyenneClasse >= 14 ? "text-success" : "text-warning"}`}>
                        {e.moyenneClasse}/20
                      </span>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Créer une évaluation</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label>Titre</Label>
              <Input
                placeholder="Titre de l'évaluation"
                value={form.titre}
                onChange={(e) => setForm((p) => ({ ...p, titre: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select value={form.type} onValueChange={(v) => setForm((p) => ({ ...p, type: v }))}>
                  <SelectTrigger><SelectValue placeholder="Choisir" /></SelectTrigger>
                  <SelectContent>
                    {TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Groupe</Label>
                <Select value={form.groupe} onValueChange={(v) => setForm((p) => ({ ...p, groupe: v }))}>
                  <SelectTrigger><SelectValue placeholder="Choisir" /></SelectTrigger>
                  <SelectContent>
                    {myValidatedGroups.length === 0 ? (
                      <SelectItem value="__none__" disabled>
                        Aucun groupe validé
                      </SelectItem>
                    ) : (
                      myValidatedGroups.map((g) => (
                        <SelectItem key={g.id} value={g.name}>{g.name}</SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input
                type="date"
                value={form.date}
                onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
              />
            </div>
            <Button onClick={handleAdd} className="w-full">Créer</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

