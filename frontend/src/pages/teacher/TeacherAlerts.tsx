import { useEffect, useState } from "react";
import { AlertTriangle, Lightbulb, Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { alertsService, type AlertRecord } from "@/services/alerts.service";

export default function TeacherAlerts() {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState<AlertRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!user?.id) return;
    alertsService
      .getForTeacher(user.id)
      .then(setAlerts)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user?.id]);

  const filtered = alerts.filter((a) =>
    a.studentName.toLowerCase().includes(search.toLowerCase()) ||
    a.niveau.toLowerCase().includes(search.toLowerCase()) ||
    a.evaluationTitle.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-32 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Élèves en difficulté</h1>
          <p className="text-muted-foreground text-sm">
            {alerts.length} élève{alerts.length !== 1 ? "s" : ""} nécessitant une attention particulière
          </p>
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Rechercher un élève..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
      </div>

      {filtered.length === 0 ? (
        <p className="text-center py-10 text-muted-foreground">Aucun élève trouvé</p>
      ) : (
        <div className="space-y-4">
          {filtered.map((a, idx) => (
            <Card key={`${a.studentId}-${a.evaluationTitle}-${idx}`} className="border-0 shadow-sm border-l-4 border-l-warning">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-semibold text-foreground flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-warning" />
                      {a.studentName}
                    </p>
                    <p className="text-xs text-muted-foreground">{a.niveau} · {a.studentEmail}</p>
                  </div>
                  <Badge variant="destructive">En difficulté</Badge>
                </div>
                <Progress value={(a.score / 20) * 100} className="h-2 mb-3" />
                <div className="flex flex-wrap gap-2 mb-2 text-xs text-muted-foreground">
                  <Badge variant="outline">{a.evaluationTitle}</Badge>
                  <span>Score : {a.score}/20</span>
                  {a.groupe && <span>Groupe : {a.groupe}</span>}
                  {a.tabSwitches > 0 && <span className="text-destructive">{a.tabSwitches} changement{a.tabSwitches > 1 ? "s" : ""} d'onglet</span>}
                </div>
                <div className="flex items-start gap-2 p-3 rounded-lg bg-primary/5">
                  <Lightbulb className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-primary">Score inférieur à 11/20 — un suivi personnalisé est recommandé.</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
