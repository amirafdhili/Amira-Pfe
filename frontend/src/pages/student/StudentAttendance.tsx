import { useEffect, useState } from "react";
import { attendanceService, type AttendanceRecord } from "@/services/attendance.service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckSquare, RefreshCw, AlertCircle } from "lucide-react";

function getStatus(r: AttendanceRecord): "present" | "absent" | "retard" {
  return (r.status as "present" | "absent" | "retard") || (r.present ? "present" : "absent");
}

const STATUS_CONFIG = {
  present: { label: "Présent",  dot: "bg-emerald-500", badge: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  absent:  { label: "Absent",   dot: "bg-red-500",     badge: "bg-red-100 text-red-700 border-red-200"             },
  retard:  { label: "Retard",   dot: "bg-amber-500",   badge: "bg-amber-100 text-amber-700 border-amber-200"       },
};

export default function StudentAttendance() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);

  useEffect(() => {
    attendanceService.getMyAttendance()
      .then(setRecords)
      .catch((e) => setError(e?.message ?? "Erreur de chargement"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="p-6 text-center text-muted-foreground flex items-center justify-center gap-2">
        <RefreshCw className="h-4 w-4 animate-spin" /> Chargement...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center text-destructive flex items-center justify-center gap-2">
        <AlertCircle className="h-4 w-4" /> {error}
      </div>
    );
  }

  const totalSessions = records.length;
  const totalAbsent   = records.filter((r) => getStatus(r) === "absent").length;
  const totalRetard   = records.filter((r) => getStatus(r) === "retard").length;
  const totalPresent  = records.filter((r) => getStatus(r) === "present").length;
  const tauxPresence  = totalSessions > 0 ? Math.round((totalPresent / totalSessions) * 100) : 0;

  return (
    <main className="flex-1 overflow-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold flex items-center gap-2">
        <CheckSquare className="h-7 w-7" /> Mes présences
      </h1>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-5 pb-4 text-center">
            <p className="text-3xl font-bold text-primary">{totalSessions}</p>
            <p className="text-xs text-muted-foreground mt-1">Séances au total</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5 pb-4 text-center">
            <p className="text-3xl font-bold text-emerald-600">{totalPresent}</p>
            <p className="text-xs text-muted-foreground mt-1">Présences</p>
          </CardContent>
        </Card>
        <Card className={totalAbsent >= 3 ? "border-red-200" : ""}>
          <CardContent className="pt-5 pb-4 text-center">
            <p className={`text-3xl font-bold ${totalAbsent >= 3 ? "text-red-600" : "text-muted-foreground"}`}>
              {totalAbsent}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {totalAbsent === 0
                ? "Aucune absence 🎉"
                : `Absence${totalAbsent > 1 ? "s" : ""}`}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5 pb-4 text-center">
            <p className={`text-3xl font-bold ${tauxPresence >= 75 ? "text-emerald-600" : tauxPresence >= 50 ? "text-amber-600" : "text-red-600"}`}>
              {tauxPresence}%
            </p>
            <p className="text-xs text-muted-foreground mt-1">Taux de présence</p>
          </CardContent>
        </Card>
      </div>

      {/* Alert banner if many absences */}
      {totalAbsent >= 3 && (
        <div className="flex items-center gap-3 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700">
          <AlertCircle className="h-5 w-5 flex-shrink-0" />
          <p className="text-sm font-medium">
            Vous avez été absent(e) <strong>{totalAbsent} fois</strong>.
            Pensez à régulariser votre situation auprès de votre enseignant.
          </p>
        </div>
      )}

      {/* Summary sentence */}
      {totalAbsent > 0 && totalAbsent < 3 && (
        <p className="text-sm text-muted-foreground">
          Vous avez été absent(e) <strong>{totalAbsent} fois</strong> sur {totalSessions} séances.
          {totalRetard > 0 && ` Vous avez eu ${totalRetard} retard${totalRetard > 1 ? "s" : ""}.`}
        </p>
      )}

      {/* Records list */}
      {records.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <CheckSquare className="h-10 w-10 mx-auto mb-3 opacity-20" />
            <p>Aucune donnée de présence disponible pour le moment.</p>
            <p className="text-xs mt-1">Les présences apparaîtront ici après votre première séance.</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Historique des séances</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y">
              {records.map((r) => {
                const s = getStatus(r);
                const cfg = STATUS_CONFIG[s];
                return (
                  <div
                    key={r.id}
                    className="flex items-center justify-between px-4 py-3 hover:bg-muted/20 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${cfg.dot}`} />
                      <div>
                        <p className="font-medium text-sm">
                          {r.group?.name ?? "Groupe inconnu"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {r.group?.matiere && <span className="mr-2">{r.group.matiere}</span>}
                          {r.group?.teacherName && <span>Prof. {r.group.teacherName}</span>}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className="text-sm text-muted-foreground">
                        {new Date(r.date).toLocaleDateString("fr-FR", {
                          weekday: "short", day: "numeric", month: "long", year: "numeric",
                        })}
                      </span>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cfg.badge}`}>
                        {cfg.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </main>
  );
}
