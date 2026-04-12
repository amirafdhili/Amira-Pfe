import { useEffect, useState } from "react";
import { Lightbulb, BookOpen, Target, ArrowRight, Search, Sparkles } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { recommendationsService } from "@/services/recommendations.service";

interface Recommendation {
  id: string;
  matiere: string;
  type: string;
  titre: string;
  description: string;
  priority: string;
  chapitres: string[];
  done: boolean;
}

const priorityBadge: Record<string, "destructive" | "secondary" | "outline"> = {
  haute: "destructive",
  moyenne: "secondary",
  basse: "outline",
};

export default function StudentRecommendations() {
  const { user } = useAuth();
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [search, setSearch] = useState("");
  const [matiereFilter, setMatiereFilter] = useState("Toutes");
  const [priorityFilter, setPriorityFilter] = useState("Toutes");
  const [generating, setGenerating] = useState(false);

  const fetchRecs = () => {
    if (!user?.id) return;
    recommendationsService.getForStudent(user.id)
      .then((data) => setRecommendations(data.map((r) => ({ ...r, description: r.description ?? "", done: false }))))
      .catch(console.error);
  };

  useEffect(() => { fetchRecs(); }, [user]);

  const handleGenerateAI = async () => {
    if (!user?.id) return;
    setGenerating(true);
    try {
      await recommendationsService.generateForStudent(user.id);
      fetchRecs();
    } catch (e) { console.error(e); }
    setGenerating(false);
  };

  const markDone = (id: string) =>
    setRecommendations((prev) => prev.map((r) => r.id === id ? { ...r, done: true } : r));

  const matieres = ["Toutes", ...new Set(recommendations.map(r => r.matiere))];
  const priorities = ["Toutes", "haute", "moyenne", "basse"];

  const filtered = recommendations.filter((r) => {
    const matchSearch =
      r.titre.toLowerCase().includes(search.toLowerCase()) ||
      r.description.toLowerCase().includes(search.toLowerCase());
    const matchMatiere = matiereFilter === "Toutes" || r.matiere === matiereFilter;
    const matchPriority = priorityFilter === "Toutes" || r.priority === priorityFilter;
    return matchSearch && matchMatiere && matchPriority;
  });

  const pending = recommendations.filter((r) => !r.done).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Recommandations personnalisées</h1>
        <p className="text-muted-foreground text-sm">
          {pending} recommandation{pending !== 1 ? "s" : ""} en attente — basées sur vos résultats
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={matiereFilter} onValueChange={setMatiereFilter}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Matière" />
          </SelectTrigger>
          <SelectContent>
            {matieres.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Priorité" />
          </SelectTrigger>
          <SelectContent>
            {priorities.map((p) => <SelectItem key={p} value={p}>{p === "Toutes" ? "Toutes" : `Priorité ${p}`}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button onClick={handleGenerateAI} disabled={generating} variant="outline" className="gap-2">
          <Sparkles className="h-4 w-4" />
          {generating ? "Génération IA..." : "Générer avec l'IA"}
        </Button>
      </div>

      {filtered.length === 0 ? (
        <p className="text-center py-10 text-muted-foreground">Aucune recommandation trouvée</p>
      ) : (
        <div className="space-y-4">
          {filtered.map((r) => (
            <Card
              key={r.id}
              className={`border-0 shadow-sm hover:shadow-md transition-shadow ${r.done ? "opacity-50" : ""}`}
            >
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-xl bg-accent/10 flex items-center justify-center">
                      <Lightbulb className="w-5 h-5 text-accent" />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground text-sm">{r.titre}</p>
                      <div className="flex gap-2 mt-0.5">
                        <Badge variant="secondary" className="text-xs">{r.matiere}</Badge>
                        <Badge variant="outline" className="text-xs">{r.type}</Badge>
                      </div>
                    </div>
                  </div>
                  <Badge variant={priorityBadge[r.priority]} className="text-xs">
                    Priorité {r.priority}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-3">{r.description}</p>
                <div className="flex flex-wrap gap-1 mb-3">
                  {r.chapitres.map((c) => (
                    <span key={c} className="text-xs px-2 py-1 rounded-md bg-muted text-muted-foreground">
                      <BookOpen className="inline w-3 h-3 mr-1" />{c}
                    </span>
                  ))}
                </div>
                {r.done ? (
                  <Badge variant="default" className="text-xs">Terminé</Badge>
                ) : (
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="text-xs">
                      Commencer <ArrowRight className="w-3 h-3 ml-1" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs text-muted-foreground"
                      onClick={() => markDone(r.id)}
                    >
                      <Target className="w-3 h-3 mr-1" /> Marquer comme fait
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

