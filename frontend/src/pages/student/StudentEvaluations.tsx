import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/hooks/useAuth";
import { statsService } from "@/services/stats.service";

interface Evaluation {
  id: string;
  titre: string;
  type: string;
  date: string;
  note: number;
  sur: number;
}

const TYPES = ["Tous", "Test", "Quiz", "Devoir", "Examen"];

const noteColor = (note: number, sur: number) => {
  const pct = note / sur;
  if (pct >= 0.7) return "text-success";
  if (pct >= 0.5) return "text-warning";
  return "text-destructive";
};

export default function StudentEvaluations() {
  const { user } = useAuth();
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("Tous");

  useEffect(() => {
    if (!user?.id) return;
    statsService.getStudentStats<{ gradeHistory: { titre: string; note: number; sur: number; matiere: string; date: string; type?: string; evaluationId?: string }[] }>(user.id)
      .then(data => {
        setEvaluations(data.gradeHistory.map((g, i) => ({
          id: g.evaluationId ?? String(i),
          titre: g.titre,
          type: g.type ?? "Évaluation",
          date: g.date,
          note: g.note,
          sur: g.sur,
        })));
      })
      .catch(console.error);
  }, [user]);

  const filtered = evaluations.filter((e) => {
    const matchSearch = e.titre.toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter === "Tous" || e.type === typeFilter;
    return matchSearch && matchType;
  });

  const moyenne = evaluations.length
    ? (evaluations.reduce((sum, e) => sum + (e.note / e.sur) * 20, 0) / evaluations.length).toFixed(1)
    : "—";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Mes évaluations</h1>
        <p className="text-muted-foreground text-sm">
          {evaluations.length} évaluation{evaluations.length !== 1 ? "s" : ""} — Moyenne : {moyenne}/20
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher une évaluation..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            {TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Card className="border-0 shadow-sm">
        <CardContent className="pt-6">
          {filtered.length === 0 ? (
            <p className="text-center py-8 text-muted-foreground">Aucune évaluation trouvée</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Titre</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Note</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="font-medium">{e.titre}</TableCell>
                    <TableCell><Badge variant="outline">{e.type}</Badge></TableCell>
                    <TableCell className="text-muted-foreground">{e.date}</TableCell>
                    <TableCell>
                      <span className={`font-bold ${noteColor(e.note, e.sur)}`}>
                        {e.note}/{e.sur}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

