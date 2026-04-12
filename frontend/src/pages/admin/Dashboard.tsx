import { useMemo, useEffect, useState } from "react";
import { Users, BookOpen, GraduationCap, TrendingUp, Clock } from "lucide-react";
import { StatCard } from "@/components/shared/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts";
import { useUsers } from "@/hooks/useUsers";
import { useGroups } from "@/hooks/useGroups";
import { useRegistrations } from "@/hooks/useRegistrations";
import { statsService } from "@/services/stats.service";

interface OverviewStats {
  totalStudents: number;
  totalTeachers: number;
  totalGroups: number;
  validatedGroups: number;
  pendingRegistrations: number;
  subjectAverages: { matiere: string; moyenne: number }[];
}

const COLORS = [
  "hsl(231,65%,55%)", "hsl(165,60%,45%)", "hsl(38,92%,50%)",
  "hsl(0,72%,55%)",   "hsl(205,85%,52%)",
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function AdminDashboard() {
  const { users }                         = useUsers();
  const { groups }                        = useGroups();
  const { registrations, pendingCount }   = useRegistrations();
  const [overview, setOverview] = useState<OverviewStats | null>(null);

  useEffect(() => {
    statsService.getOverview<OverviewStats>().then(setOverview).catch(console.error);
  }, []);

  // Computed stats
  const activeStudents  = overview?.totalStudents ?? users.filter((u) => u.role === "student" && u.status === "actif").length;
  const activeTeachers  = overview?.totalTeachers ?? users.filter((u) => u.role === "teacher" && u.status === "actif").length;
  const validatedGroups = overview?.validatedGroups ?? groups.filter((g) => g.status === "confirme").length;

  const barData = overview?.subjectAverages ?? [];

  // Pie chart — validated groups grouped by niveau
  const pieData = useMemo(() => {
    const validated = groups.filter((g) => g.status === "confirme");
    const byNiveau: Record<string, number> = {};
    validated.forEach((g) => {
      byNiveau[g.niveau] = (byNiveau[g.niveau] ?? 0) + 1;
    });
    return Object.entries(byNiveau).map(([name, value]) => ({ name, value }));
  }, [groups]);

  // Recent accepted registrations (up to 5, most recent first)
  const recentRegs = useMemo(() => {
    return registrations
      .filter((r) => r.status === "accepted")
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 5);
  }, [registrations]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Tableau de bord</h1>
        <p className="text-muted-foreground text-sm">
          Vue d'ensemble du centre de soutien scolaire
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Élèves"            value={activeStudents}  icon={Users}         trend="2 archivé(s)" />
        <StatCard title="Enseignants actifs"      value={activeTeachers}  icon={BookOpen}      />
        <StatCard title="Groupes validés"         value={validatedGroups} icon={GraduationCap} />
        <StatCard title="Inscriptions en attente" value={pendingCount}    icon={Clock}         trend="Action requise" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              Moyenne par matière
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,15%,90%)" />
                <XAxis dataKey="matiere" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 20]} tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v: number) => [`${v}/20`, "Moyenne"]} />
                <Bar dataKey="moyenne" fill="hsl(231,65%,55%)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-primary" />
              Répartition par niveau
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base font-semibold">Inscriptions récentes acceptées</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {recentRegs.length === 0 ? (
              <p className="text-center py-6 text-muted-foreground text-sm">
                Aucune inscription acceptée
              </p>
            ) : (
              recentRegs.map((r) => (
                <div key={r.id} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div>
                    <p className="font-medium text-sm text-foreground">{r.prenom} {r.nom}</p>
                    <p className="text-xs text-muted-foreground">{r.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">
                      {r.role === "teacher" ? "Enseignant" : "Élève"}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {r.createdAt.toLocaleDateString("fr-FR")}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

