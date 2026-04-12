import { useEffect, useState } from "react";
import { Users, Calendar, ClipboardList, AlertTriangle } from "lucide-react";
import { StatCard } from "@/components/shared/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/hooks/useAuth";
import { useGroups } from "@/hooks/useGroups";
import { alertsService, type AlertRecord } from "@/services/alerts.service";
import { reservationsService } from "@/services/reservations.service";
import { evaluationsService } from "@/services/evaluations.service";

// ─── Component ────────────────────────────────────────────────────────────────

export default function TeacherDashboard() {
  const { user } = useAuth();
  const { groups } = useGroups();
  const firstName = user?.name?.split(" ")[0] ?? "";

  const [alertStudents, setAlertStudents] = useState<AlertRecord[]>([]);
  const [seanceCount, setSeanceCount] = useState(0);
  const [evalCount, setEvalCount] = useState(0);

  useEffect(() => {
    if (!user?.id) return;
    alertsService.getForTeacher(user.id).then(setAlertStudents).catch(console.error);
    reservationsService.getAll().then((res) => {
      setSeanceCount(res.filter((r: { teacherId: string }) => r.teacherId === user.id).length);
    }).catch(console.error);
    evaluationsService.getAll().then((res) => {
      setEvalCount(res.filter((e: { teacherId?: string }) => e.teacherId === user.id).length);
    }).catch(console.error);
  }, [user?.id]);

  const validatedGroups = groups.filter(
    (g) => g.teacherId === user?.id && g.status === "confirme"
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Bienvenue, {firstName}</h1>
        <p className="text-muted-foreground text-sm">Votre espace enseignant</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Mes groupes"          value={validatedGroups.length}  icon={Users}         />
        <StatCard title="Séances"              value={seanceCount}              icon={Calendar}      />
        <StatCard title="Évaluations"          value={evalCount}                icon={ClipboardList} />
        <StatCard title="Élèves en difficulté" value={alertStudents.length}     icon={AlertTriangle} trend="Attention requise" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Mes groupes validés</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {validatedGroups.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                Aucun groupe validé pour le moment
              </p>
            ) : (
              validatedGroups.map((g) => (
                <div key={g.id} className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
                  <div>
                    <p className="font-medium text-sm">{g.name}</p>
                    <p className="text-xs text-muted-foreground">{g.matiere} — {g.niveau}</p>
                  </div>
                  <Badge variant="secondary">
                    {g.students.length} élève{g.students.length !== 1 ? "s" : ""}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-warning" />
              Élèves en difficulté
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {alertStudents.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                Aucun élève en difficulté détecté
              </p>
            ) : (
              alertStudents.map((s) => (
              <div key={s.name} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.niveau} • Lacune : {s.lacunes?.join(", ") ?? "—"}</p>
                  </div>
                  <span className="text-sm font-bold text-destructive">{s.moyenne}/20</span>
                </div>
                <Progress value={(s.moyenne / 20) * 100} className="h-1.5" />
              </div>
            ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

