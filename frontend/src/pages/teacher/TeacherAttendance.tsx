import { useEffect, useState } from "react";
import { attendanceService, type TeacherGroup } from "@/services/attendance.service";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckSquare, Save, Users, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/useToast";

type Status = "present" | "absent" | "retard";

const STATUS_OPTIONS: { value: Status; label: string; active: string; inactive: string }[] = [
  { value: "present", label: "Présent",  active: "bg-emerald-100 text-emerald-700 ring-2 ring-emerald-400 ring-offset-1", inactive: "bg-muted text-muted-foreground hover:bg-emerald-50 hover:text-emerald-600" },
  { value: "absent",  label: "Absent",   active: "bg-red-100 text-red-700 ring-2 ring-red-400 ring-offset-1",             inactive: "bg-muted text-muted-foreground hover:bg-red-50 hover:text-red-600"     },
  { value: "retard",  label: "Retard",   active: "bg-amber-100 text-amber-700 ring-2 ring-amber-400 ring-offset-1",       inactive: "bg-muted text-muted-foreground hover:bg-amber-50 hover:text-amber-600" },
];

export default function TeacherAttendance() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [groups, setGroups]         = useState<TeacherGroup[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<string>("");
  const [date, setDate]             = useState(() => new Date().toISOString().slice(0, 10));
  const [attendance, setAttendance] = useState<Record<string, Status>>({});
  const [loading, setLoading]       = useState(true);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [saving, setSaving]         = useState(false);

  // Load teacher's groups on mount
  useEffect(() => {
    attendanceService.getTeacherGroups()
      .then((data) => {
        setGroups(data);
        if (data.length > 0) setSelectedGroup(data[0].id);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const currentGroup = groups.find((g) => g.id === selectedGroup);

  // Initialize all students to "present" when group changes
  useEffect(() => {
    if (!currentGroup) return;
    const init: Record<string, Status> = {};
    currentGroup.students.forEach((s) => { init[s.studentId] = "present"; });
    setAttendance(init);
  }, [selectedGroup, groups]);

  // Load existing records when group+date changes
  useEffect(() => {
    if (!selectedGroup || !date) return;
    setLoadingRecords(true);
    attendanceService.getTeacherRecords(selectedGroup, date)
      .then((records) => {
        if (records.length > 0) {
          const loaded: Record<string, Status> = {};
          records.forEach((r) => { loaded[r.studentId] = (r.status as Status) || (r.present ? "present" : "absent"); });
          setAttendance((prev) => ({ ...prev, ...loaded }));
        }
      })
      .catch(() => {}) // silent — no existing records is fine
      .finally(() => setLoadingRecords(false));
  }, [selectedGroup, date]);

  const markAll = (status: Status) => {
    if (!currentGroup) return;
    const all: Record<string, Status> = {};
    currentGroup.students.forEach((s) => { all[s.studentId] = status; });
    setAttendance(all);
  };

  const handleSave = async () => {
    if (!currentGroup) return;
    setSaving(true);
    try {
      const records = currentGroup.students.map((s) => ({
        studentId: s.studentId,
        groupId:   currentGroup.id,
        date,
        status:    attendance[s.studentId] ?? "present",
      }));
      const res = await attendanceService.saveRecords(records);
      toast({
        title: "Présences enregistrées",
        description: `${res.count} élèves enregistrés pour le ${date}.`,
      });
    } catch {
      toast({ title: "Erreur", description: "Impossible d'enregistrer les présences.", variant: "destructive" });
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="p-6 text-center text-muted-foreground flex items-center justify-center gap-2">
        <RefreshCw className="h-4 w-4 animate-spin" /> Chargement des groupes...
      </div>
    );
  }

  const stats = currentGroup
    ? {
        total:   currentGroup.students.length,
        present: Object.values(attendance).filter((s) => s === "present").length,
        absent:  Object.values(attendance).filter((s) => s === "absent").length,
        retard:  Object.values(attendance).filter((s) => s === "retard").length,
      }
    : null;

  return (
    <main className="flex-1 overflow-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold flex items-center gap-2">
        <CheckSquare className="h-7 w-7" /> Gestion des présences
      </h1>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 items-end">
        <div className="space-y-1">
          <label className="text-sm font-medium">Groupe</label>
          <Select value={selectedGroup} onValueChange={setSelectedGroup}>
            <SelectTrigger className="w-[220px]">
              <SelectValue placeholder="Choisir un groupe" />
            </SelectTrigger>
            <SelectContent>
              {groups.map((g) => (
                <SelectItem key={g.id} value={g.id}>
                  {g.name} <span className="text-muted-foreground text-xs ml-1">— {g.matiere}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
        </div>
      </div>

      {groups.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            <Users className="h-10 w-10 mx-auto mb-2 opacity-30" />
            Vous n'avez aucun groupe actif.
          </CardContent>
        </Card>
      ) : !currentGroup ? null : currentGroup.students.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            Aucun élève inscrit dans ce groupe.
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-lg">
              {currentGroup.name} — {date}
              {loadingRecords && <RefreshCw className="inline h-4 w-4 ml-2 animate-spin opacity-50" />}
            </CardTitle>
            {/* Quick-mark buttons */}
            <div className="flex gap-2">
              <button
                onClick={() => markAll("present")}
                className="text-xs px-2.5 py-1 rounded-md bg-emerald-100 text-emerald-700 hover:bg-emerald-200 transition-colors"
              >
                Tous présents
              </button>
              <button
                onClick={() => markAll("absent")}
                className="text-xs px-2.5 py-1 rounded-md bg-red-100 text-red-700 hover:bg-red-200 transition-colors"
              >
                Tous absents
              </button>
            </div>
          </CardHeader>
          <CardContent>
            {/* Summary row */}
            {stats && (
              <div className="flex gap-4 mb-4 p-3 bg-muted/40 rounded-lg text-sm">
                <span className="text-emerald-600 font-medium">✓ {stats.present} présents</span>
                <span className="text-red-600 font-medium">✗ {stats.absent} absents</span>
                <span className="text-amber-600 font-medium">⏱ {stats.retard} retards</span>
                <span className="text-muted-foreground ml-auto">Total : {stats.total} élèves</span>
              </div>
            )}

            <div className="space-y-2">
              {currentGroup.students.map((s, i) => (
                <div
                  key={s.studentId}
                  className="flex items-center justify-between py-2.5 px-3 rounded-lg border bg-card hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground w-6 text-right">{i + 1}.</span>
                    <span className="font-medium text-sm">{s.name}</span>
                    <span className="text-xs text-muted-foreground">{s.email}</span>
                  </div>
                  <div className="flex gap-1.5">
                    {STATUS_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => setAttendance((prev) => ({ ...prev, [s.studentId]: opt.value }))}
                        className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                          attendance[s.studentId] === opt.value ? opt.active : opt.inactive
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-end">
              <Button onClick={handleSave} disabled={saving} className="gap-2">
                <Save className="h-4 w-4" />
                {saving ? "Enregistrement..." : "Enregistrer les présences"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </main>
  );
}
