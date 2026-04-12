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
import { evaluationsService, type EvaluationRecord } from "@/services/evaluations.service";

interface Evaluation {
  id: string;
  titre: string;
  matiere: string;
  type: string;
  date: string;
  participants: number;
  moyenneClasse: number;
}

const TYPES    = ["Test de niveau", "Quiz", "Devoir", "Examen", "TP"];
const MATIERES = ["Maths", "Physique", "SVT", "Français", "Anglais", "Informatique"];

export default function EvaluationsPage() {
  const [evals, setEvals]             = useState<Evaluation[]>([]);
  const [loading, setLoading]         = useState(true);
  const [search, setSearch]           = useState("");
  const [filterMatiere, setFilterMatiere] = useState("all");
  const [dialogOpen, setDialogOpen]   = useState(false);
  const [form, setForm] = useState({ titre: "", matiere: "", type: "", date: "", participants: "", moyenneClasse: "" });
  const { toast } = useToast();

  useEffect(() => {
    evaluationsService
      .getAll()
      .then((rows) =>
        setEvals(
          rows.map((r) => ({
            id: r.id,
            titre: r.titre,
            matiere: r.matiere,
            type: r.type,
            date: r.date,
            participants: r.participants,
            moyenneClasse: r.moyenneClasse ?? 0,
          }))
        )
      )
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = evals.filter((e) => {
    const matchSearch  = e.titre.toLowerCase().includes(search.toLowerCase());
    const matchMatiere = filterMatiere === "all" || e.matiere === filterMatiere;
    return matchSearch && matchMatiere;
  });

  const handleAdd = () => {
    if (!form.titre || !form.matiere || !form.type || !form.date) {
      toast({ title: "Champs requis", description: "Remplissez tous les champs obligatoires.", variant: "destructive" });
      return;
    }
    const payload = {
      titre: form.titre,
      matiere: form.matiere,
      type: form.type,
      date: form.date,
      participants: Number(form.participants) || 0,
      moyenneClasse: Number(form.moyenneClasse) || 0,
    };
    const optimistic: Evaluation = { id: `tmp-${Date.now()}`, ...payload };
    setEvals((prev) => [optimistic, ...prev]);
    setForm({ titre: "", matiere: "", type: "", date: "", participants: "", moyenneClasse: "" });
    setDialogOpen(false);
    toast({ title: "Évaluation créée", description: `"${payload.titre}" a été ajoutée.` });

    evaluationsService.create(payload).then((created) => {
      setEvals((prev) =>
        prev.map((e) =>
          e.id === optimistic.id
            ? { ...e, id: created.id }
            : e
        )
      );
    }).catch(console.error);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Évaluations</h1>
          <p className="text-muted-foreground text-sm">{evals.length} évaluation{evals.length !== 1 ? "s" : ""}</p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Nouvelle évaluation
        </Button>
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Rechercher..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Select value={filterMatiere} onValueChange={setFilterMatiere}>
              <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes matières</SelectItem>
                {MATIERES.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Titre</TableHead>
                <TableHead>Matière</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Participants</TableHead>
                <TableHead>Moy. classe</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 6 }).map((_, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">Aucune évaluation trouvée</TableCell>
                </TableRow>
              ) : (
                filtered.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="font-medium">{e.titre}</TableCell>
                    <TableCell><Badge variant="secondary">{e.matiere}</Badge></TableCell>
                    <TableCell><Badge variant="outline">{e.type}</Badge></TableCell>
                    <TableCell className="text-muted-foreground">{e.date}</TableCell>
                    <TableCell>{e.participants}</TableCell>
                    <TableCell>
                      <span className={`font-semibold ${e.moyenneClasse >= 14 ? "text-success" : e.moyenneClasse >= 10 ? "text-warning" : "text-destructive"}`}>
                        {e.moyenneClasse.toFixed(1)}/20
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
            <DialogTitle>Nouvelle évaluation</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label>Titre</Label>
              <Input placeholder="Titre de l'évaluation" value={form.titre} onChange={(e) => setForm((p) => ({ ...p, titre: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Matière</Label>
                <Select value={form.matiere} onValueChange={(v) => setForm((p) => ({ ...p, matiere: v }))}>
                  <SelectTrigger><SelectValue placeholder="Choisir" /></SelectTrigger>
                  <SelectContent>{MATIERES.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select value={form.type} onValueChange={(v) => setForm((p) => ({ ...p, type: v }))}>
                  <SelectTrigger><SelectValue placeholder="Choisir" /></SelectTrigger>
                  <SelectContent>{TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Date</Label>
                <Input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Participants</Label>
                <Input type="number" placeholder="0" value={form.participants} onChange={(e) => setForm((p) => ({ ...p, participants: e.target.value }))} />
              </div>
            </div>
            <Button onClick={handleAdd} className="w-full">Ajouter</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

