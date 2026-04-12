import { useEffect, useState } from "react";
import { attendanceService } from "@/services/attendance.service";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckSquare, Save } from "lucide-react";
import { useToast } from "@/hooks/useToast";

interface Group {
  id: string;
  name: string;
  matiere: string;
  students: { studentId: string; student: { id: string; name: string } }[];
}

type Status = "present" | "absent" | "late" | "excused";

export default function TeacherAttendance() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<string>("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [attendance, setAttendance] = useState<Record<string, Status>>({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    attendanceService.getGroupsForTeacher<Group[]>(user?.id ?? "").then(data => {
      setGroups(data);
      if (data.length > 0) setSelectedGroup(data[0].id);
    }).catch(console.error).finally(() => setLoading(false));
  }, [user]);

  const currentGroup = groups.find(g => g.id === selectedGroup);
  const students = currentGroup?.students ?? [];

  useEffect(() => {
    const init: Record<string, Status> = {};
    students.forEach(s => { init[s.studentId] = "present"; });
    setAttendance(init);
  }, [selectedGroup, groups]);

  const handleSave = async () => {
    if (!currentGroup) return;
    setSaving(true);
    try {
      const records = Object.entries(attendance).map(([studentId, status]) => ({
        studentId,
        teacherId: user!.id,
        date,
        status,
        matiere: currentGroup.matiere,
      }));
      await attendanceService.saveRecords(records);
      toast({ title: "Présences enregistrées", description: `${records.length} élèves enregistrés pour le ${date}.` });
    } catch (e) {
      toast({ title: "Erreur", description: "Impossible d'enregistrer les présences.", variant: "destructive" });
    }
    setSaving(false);
  };

  if (loading) return <div className="p-6 text-center text-muted-foreground">Chargement...</div>;

  const statusOptions: { value: Status; label: string; color: string }[] = [
    { value: "present", label: "Présent", color: "bg-green-100 text-green-700" },
    { value: "absent", label: "Absent", color: "bg-red-100 text-red-700" },
    { value: "late", label: "En retard", color: "bg-yellow-100 text-yellow-700" },
    { value: "excused", label: "Excusé", color: "bg-blue-100 text-blue-700" },
  ];

  return (
    <main className="flex-1 overflow-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold flex items-center gap-2"><CheckSquare className="h-7 w-7" /> Gestion des présences</h1>

      <div className="flex flex-wrap gap-4 items-end">
        <div className="space-y-1">
          <label className="text-sm font-medium">Groupe</label>
          <Select value={selectedGroup} onValueChange={setSelectedGroup}>
            <SelectTrigger className="w-[220px]"><SelectValue placeholder="Choisir un groupe" /></SelectTrigger>
            <SelectContent>
              {groups.map(g => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium">Date</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm" />
        </div>
      </div>

      {students.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">Aucun élève dans ce groupe.</CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>{currentGroup?.name} — {date}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {students.map(s => (
                <div key={s.studentId} className="flex items-center justify-between py-2 border-b last:border-b-0">
                  <span className="font-medium">{s.student.name}</span>
                  <div className="flex gap-1">
                    {statusOptions.map(opt => (
                      <button
                        key={opt.value}
                        onClick={() => setAttendance(prev => ({ ...prev, [s.studentId]: opt.value }))}
                        className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${attendance[s.studentId] === opt.value ? opt.color + " ring-2 ring-offset-1 ring-primary" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}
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

