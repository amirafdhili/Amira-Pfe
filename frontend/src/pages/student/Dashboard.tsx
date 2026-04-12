import { useEffect, useState } from "react";
import { BarChart3, ClipboardList, Lightbulb, Target } from "lucide-react";
import { StatCard } from "@/components/shared/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useAuth } from "@/hooks/useAuth";
import { statsService } from "@/services/stats.service";
import { recommendationsService } from "@/services/recommendations.service";

interface Stats {
  moyenne: number;
  totalEvaluations: number;
  gradeHistory: { titre: string; note: number; sur?: number; matiere: string; date: string }[];
  competences: { matiere: string; score: number }[];
  totalRecommendations: number;
  activeRecommendations: number;
  progression: any[];
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const firstName = user?.name?.split(" ")[0] ?? "Élève";
  const [stats, setStats] = useState<Stats | null>(null);
  const [recommendations, setRecommendations] = useState<{ id: string; titre: string; matiere: string; priority: string; description: string }[]>([]);

  useEffect(() => {
    if (!user?.id) return;
    statsService.getStudentStats<Stats>(user.id).then(setStats).catch(console.error);
    recommendationsService.getForStudent(user.id)
      .then((data) => setRecommendations(data.slice(0, 5).map((r) => ({ ...r, description: r.description ?? "" }))))
      .catch(console.error);
  }, [user]);

  const progressData = stats?.gradeHistory?.map(g => ({ eval: g.titre.slice(0, 12), note: g.note })) ?? [];
  const competences = stats?.competences ?? [];
  const moyenne = stats?.moyenne ?? 0;
  const evalCount = stats?.totalEvaluations ?? 0;
  const recCount = stats?.activeRecommendations ?? 0;
  const progression = competences.length > 0 ? Math.round(competences.reduce((a, c) => a + c.score, 0) / competences.length) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Bonjour, {firstName}</h1>
        <p className="text-muted-foreground text-sm">Votre progression d'apprentissage</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Moyenne générale" value={`${moyenne.toFixed(1)}/20`} icon={Target} trend={moyenne >= 10 ? "Bon niveau" : "À améliorer"} trendUp={moyenne >= 10} />
        <StatCard title="Évaluations passées" value={evalCount} icon={ClipboardList} />
        <StatCard title="Progression" value={`${progression}%`} icon={BarChart3} />
        <StatCard title="Recommandations" value={recCount} icon={Lightbulb} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">Ma progression</CardTitle>
          </CardHeader>
          <CardContent>
            {progressData.length > 0 ? (
              <ResponsiveContainer width="100%" height={230}>
                <LineChart data={progressData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,15%,90%)" />
                  <XAxis dataKey="eval" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 20]} />
                  <Tooltip />
                  <Line type="monotone" dataKey="note" stroke="hsl(231,65%,55%)" strokeWidth={3} dot={{ fill: "hsl(231,65%,55%)", r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-muted-foreground text-sm py-8 text-center">Aucune note disponible encore.</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-accent" />
              Recommandations
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {recommendations.length === 0 && <p className="text-muted-foreground text-sm">Aucune recommandation pour le moment.</p>}
            {recommendations.slice(0, 5).map((r) => (
              <div key={r.id} className="p-3 rounded-xl bg-accent/10 space-y-1">
                <div className="flex items-center justify-between">
                  <Badge variant="secondary">{r.matiere}</Badge>
                  <Badge variant={r.priority === "haute" ? "destructive" : "secondary"} className="text-xs">{r.priority}</Badge>
                </div>
                <p className="text-sm font-medium text-foreground">{r.titre}</p>
                <p className="text-xs text-muted-foreground">{r.description}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Compétences par matière</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {competences.length === 0 && <p className="text-muted-foreground text-sm">Aucune donnée de compétence.</p>}
          {competences.map((m) => (
            <div key={m.matiere} className="space-y-1.5">
              <div className="flex justify-between text-sm">
                <span className="font-medium">{m.matiere}</span>
                <span className="text-muted-foreground">{m.score}%</span>
              </div>
              <Progress value={m.score} className="h-2" />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

