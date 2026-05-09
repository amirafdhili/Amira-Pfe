import { useEffect, useState } from "react";
import { attendanceService, type AttendanceRecord, type AttendanceStat } from "@/services/attendance.service";
import { api } from "@/services/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckSquare, Users, TrendingUp, X, RefreshCw } from "lucide-react";

type TabKey = "registre" | "statistiques";

interface Group  { id: string; name: string; matiere: string; teacherName: string; teacherId: string }
interface Teacher { id: string; name: string }

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  present: { label: "Présent",  className: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  absent:  { label: "Absent",   className: "bg-red-100 text-red-700 border-red-200"             },
  retard:  { label: "Retard",   className: "bg-amber-100 text-amber-700 border-amber-200"       },
};

function statusBadge(status: string, present: boolean) {
  const s = status || (present ? "present" : "absent");
  const cfg = STATUS_BADGE[s] ?? STATUS_BADGE.absent;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cfg.className}`}>
      {cfg.label}
    </span>
  );
}

export default function AdminAttendancePage() {
  const [tab, setTab]               = useState<TabKey>("registre");
  const [records, setRecords]       = useState<AttendanceRecord[]>([]);
  const [stats, setStats]           = useState<AttendanceStat[]>([]);
  const [groups, setGroups]         = useState<Group[]>([]);
  const [teachers, setTeachers]     = useState<Teacher[]>([]);
  const [loading, setLoading]       = useState(false);

  // Filters
  const [filterGroup,   setFilterGroup]   = useState<string>("all");
  const [filterTeacher, setFilterTeacher] = useState<string>("all");
  const [filterDate,    setFilterDate]    = useState<string>("");

  // Load groups and teachers once
  useEffect(() => {
    api.get<Group[]>("/groups").then(setGroups).catch(console.error);
    api.get<Teacher[]>("/teachers").then(setTeachers).catch(console.error);
  }, []);

  const fetchData = () => {
    setLoading(true);
    const filters = {
      groupId:   filterGroup   !== "all" ? filterGroup   : undefined,
      teacherId: filterTeacher !== "all" ? filterTeacher : undefined,
      date:      filterDate    || undefined,
    };
    Promise.all([
      attendanceService.getAllRecords(filters),
      attendanceService.getStats(filterGroup !== "all" ? filterGroup : undefined),
    ])
      .then(([recs, st]) => { setRecords(recs); setStats(st); })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, []); // initial load

  const resetFilters = () => {
    setFilterGroup("all");
    setFilterTeacher("all");
    setFilterDate("");
  };

  // Summary cards
  const totalRecords  = records.length;
  const totalPresent  = records.filter((r) => (r.status || (r.present ? "present" : "absent")) === "present").length;
  const totalAbsent   = records.filter((r) => (r.status || (r.present ? "present" : "absent")) === "absent").length;
  const avgTaux       = stats.length > 0
    ? Math.round(stats.reduce((a, s) => a + s.tauxPresence, 0) / stats.length)
    : 0;

  return (
    <main className="flex-1 overflow-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold flex items-center gap-2">
        <CheckSquare className="h-7 w-7" /> Présences
      </h1>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total séances",    value: totalRecords, icon: CheckSquare,  color: "text-primary"         },
          { label: "Présences",         value: totalPresent, icon: Users,         color: "text-emerald-600"     },
          { label: "Absences",          value: totalAbsent,  icon: X,             color: "text-red-600"         },
          { label: "Taux moyen",        value: `${avgTaux}%`, icon: TrendingUp,   color: "text-amber-600"       },
        ].map((c) => (
          <Card key={c.label}>
            <CardContent className="pt-5 pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">{c.label}</p>
                  <p className={`text-2xl font-bold mt-0.5 ${c.color}`}>{c.value}</p>
                </div>
                <c.icon className={`h-8 w-8 opacity-20 ${c.color}`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-4 pb-4">
          <div className="flex flex-wrap gap-3 items-end">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Groupe</label>
              <Select value={filterGroup} onValueChange={setFilterGroup}>
                <SelectTrigger className="w-[200px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les groupes</SelectItem>
                  {groups.map((g) => (
                    <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Enseignant</label>
              <Select value={filterTeacher} onValueChange={setFilterTeacher}>
                <SelectTrigger className="w-[200px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les enseignants</SelectItem>
                  {teachers.map((t) => (
                    <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Date</label>
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="flex gap-2 pb-0.5">
              <Button onClick={fetchData} className="gap-1.5" disabled={loading}>
                {loading ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                Filtrer
              </Button>
              <Button variant="outline" onClick={resetFilters} className="gap-1.5">
                <X className="h-3.5 w-3.5" /> Réinitialiser
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <div className="flex gap-1 border-b">
        {(["registre", "statistiques"] as TabKey[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px capitalize ${
              tab === t
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {t === "registre" ? "Registre des présences" : "Statistiques par élève"}
          </button>
        ))}
      </div>

      {/* Registre tab */}
      {tab === "registre" && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              {records.length} enregistrement{records.length !== 1 ? "s" : ""}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {records.length === 0 ? (
              <p className="py-8 text-center text-muted-foreground text-sm">
                Aucun enregistrement trouvé pour les filtres sélectionnés.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/40">
                      <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Date</th>
                      <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Élève</th>
                      <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Groupe</th>
                      <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Matière</th>
                      <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Enseignant</th>
                      <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {records.map((r) => (
                      <tr key={r.id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-2.5 text-muted-foreground">
                          {new Date(r.date).toLocaleDateString("fr-FR")}
                        </td>
                        <td className="px-4 py-2.5 font-medium">
                          {r.student?.name ?? "—"}
                          <div className="text-xs text-muted-foreground font-normal">{r.student?.email}</div>
                        </td>
                        <td className="px-4 py-2.5">{r.group?.name ?? "—"}</td>
                        <td className="px-4 py-2.5 text-muted-foreground">{r.group?.matiere ?? "—"}</td>
                        <td className="px-4 py-2.5 text-muted-foreground">{r.group?.teacherName ?? "—"}</td>
                        <td className="px-4 py-2.5">{statusBadge(r.status, r.present)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Statistiques tab */}
      {tab === "statistiques" && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{stats.length} élève{stats.length !== 1 ? "s" : ""}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {stats.length === 0 ? (
              <p className="py-8 text-center text-muted-foreground text-sm">Aucune donnée disponible.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/40">
                      <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Élève</th>
                      <th className="text-center px-4 py-2.5 font-medium text-muted-foreground">Total</th>
                      <th className="text-center px-4 py-2.5 font-medium text-emerald-600">Présences</th>
                      <th className="text-center px-4 py-2.5 font-medium text-red-600">Absences</th>
                      <th className="text-center px-4 py-2.5 font-medium text-amber-600">Retards</th>
                      <th className="text-center px-4 py-2.5 font-medium text-muted-foreground">Taux présence</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {stats
                      .sort((a, b) => a.tauxPresence - b.tauxPresence)
                      .map((s) => (
                        <tr key={s.studentId} className="hover:bg-muted/20 transition-colors">
                          <td className="px-4 py-2.5">
                            <p className="font-medium">{s.studentName}</p>
                            <p className="text-xs text-muted-foreground">{s.studentEmail}</p>
                          </td>
                          <td className="px-4 py-2.5 text-center text-muted-foreground">{s.total}</td>
                          <td className="px-4 py-2.5 text-center text-emerald-600 font-medium">{s.present}</td>
                          <td className="px-4 py-2.5 text-center text-red-600 font-medium">{s.absent}</td>
                          <td className="px-4 py-2.5 text-center text-amber-600 font-medium">{s.retard}</td>
                          <td className="px-4 py-2.5 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <div className="w-24 h-2 rounded-full bg-muted overflow-hidden">
                                <div
                                  className={`h-2 rounded-full ${
                                    s.tauxPresence >= 75 ? "bg-emerald-500" :
                                    s.tauxPresence >= 50 ? "bg-amber-500" : "bg-red-500"
                                  }`}
                                  style={{ width: `${s.tauxPresence}%` }}
                                />
                              </div>
                              <span className={`text-sm font-semibold w-10 text-right ${
                                s.tauxPresence >= 75 ? "text-emerald-600" :
                                s.tauxPresence >= 50 ? "text-amber-600" : "text-red-600"
                              }`}>
                                {s.tauxPresence}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </main>
  );
}
