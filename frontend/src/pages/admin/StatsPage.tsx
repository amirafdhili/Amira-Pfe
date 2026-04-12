import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import { statsService } from "@/services/stats.service";

interface OverviewStats {
  progressData: { mois: string; moyenne: number }[];
  matiereData: { matiere: string; faible: number; moyen: number; fort: number }[];
}

export default function StatsPage() {
  const [data, setData] = useState<OverviewStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    statsService
      .getOverview<OverviewStats>()
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const progressData = data?.progressData ?? [];
  const matiereData = data?.matiereData ?? [];

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-[360px]" />
          <Skeleton className="h-[360px]" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Statistiques</h1>
        <p className="text-muted-foreground text-sm">Analyse des performances du centre</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">Évolution de la moyenne générale</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={progressData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,15%,90%)" />
                <XAxis dataKey="mois" />
                <YAxis domain={[8, 16]} />
                <Tooltip />
                <Line type="monotone" dataKey="moyenne" stroke="hsl(231,65%,55%)" strokeWidth={3} dot={{ fill: "hsl(231,65%,55%)", r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">Répartition des niveaux par matière</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={matiereData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,15%,90%)" />
                <XAxis dataKey="matiere" tick={{ fontSize: 11 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="faible" stackId="a" fill="hsl(0,72%,55%)" name="Faible" radius={[0, 0, 0, 0]} />
                <Bar dataKey="moyen" stackId="a" fill="hsl(38,92%,50%)" name="Moyen" />
                <Bar dataKey="fort" stackId="a" fill="hsl(152,60%,42%)" name="Fort" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
