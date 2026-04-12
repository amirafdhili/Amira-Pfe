import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from "recharts";
import { useAuth } from "@/hooks/useAuth";
import { statsService } from "@/services/stats.service";
import { progressService } from "@/services/progress.service";

interface SubjectProgress {
  matiere: string;
  progression: number[];
  objectif: number;
}

export default function StudentProgress() {
  const { user } = useAuth();
  const [progressData, setProgressData] = useState<SubjectProgress[]>([]);
  const [selectedMatiere, setSelectedMatiere] = useState("");

  useEffect(() => {
    if (!user?.id) return;
    statsService.getStudentStats<{ competences: { matiere: string; count: number; avgNote: number }[] }>(user.id)
      .then(() => {
        return progressService.getForStudent<SubjectProgress[]>(user.id).then(prog => {
          if (prog.length > 0) {
            setProgressData(prog);
            setSelectedMatiere(prog[0].matiere);
          }
        });
      })
      .catch(console.error);
  }, [user]);

  const activeSubject = progressData.find((s) => s.matiere === selectedMatiere) ?? progressData[0];

  const chartData = activeSubject?.progression.map((note, i) => ({
    label: `Eval ${i + 1}`,
    note,
  })) ?? [];

  // Generate radar data from all subjects
  const radarData = progressData.map(s => {
    const last = s.progression[s.progression.length - 1] ?? 0;
    return { skill: s.matiere, score: Math.round((last / 20) * 100) };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Ma progression</h1>
        <p className="text-muted-foreground text-sm">Suivi détaillé de votre apprentissage</p>
      </div>

      {/* Radar — skills */}
      {radarData.length > 0 && (
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">Compétences par matière</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="hsl(220,15%,90%)" />
                <PolarAngleAxis dataKey="skill" tick={{ fontSize: 11 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} />
                <Radar dataKey="score" stroke="hsl(231,65%,55%)" fill="hsl(231,65%,55%)" fillOpacity={0.2} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Line chart per subject */}
      {progressData.length > 0 && (
        <Card className="border-0 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Évolution des notes</CardTitle>
            <Select value={selectedMatiere} onValueChange={setSelectedMatiere}>
              <SelectTrigger className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {progressData.map((s) => (
                  <SelectItem key={s.matiere} value={s.matiere}>{s.matiere}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,15%,90%)" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 20]} />
                <Tooltip />
                <Line type="monotone" dataKey="note" stroke="hsl(231,65%,55%)" strokeWidth={3} dot={{ fill: "hsl(231,65%,55%)", r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Progress bars per subject */}
      {progressData.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <CardContent className="py-8 text-center text-muted-foreground">Aucune donnée de progression disponible.</CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {progressData.map((s) => {
            const last = s.progression[s.progression.length - 1];
            return (
              <Card key={s.matiere} className="border-0 shadow-sm">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-semibold text-foreground">{s.matiere}</p>
                    <Badge variant="secondary">Objectif : {s.objectif}/20</Badge>
                  </div>
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-sm text-muted-foreground">Dernière note :</span>
                    <span className={`font-bold ${last >= 14 ? "text-success" : "text-warning"}`}>
                      {last}/20
                    </span>
                    {last >= s.objectif && (
                      <Badge variant="default" className="text-xs">Objectif atteint</Badge>
                    )}
                  </div>
                  <Progress value={(last / 20) * 100} className="h-2" />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

