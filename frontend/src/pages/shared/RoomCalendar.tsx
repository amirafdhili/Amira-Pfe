import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { creneauxService, type Creneau, type Salle, type WeekData } from "@/services/salles.service";
import { api } from "@/services/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { ChevronLeft, ChevronRight, Lock, Unlock, CalendarDays, X } from "lucide-react";
import { useToast } from "@/hooks/useToast";

// ─── Constants ──────────────────────────────────────────────────────────────

const HOURS = [
  { start: "08:00", end: "09:00" },
  { start: "09:00", end: "10:00" },
  { start: "10:00", end: "11:00" },
  { start: "11:00", end: "12:00" },
  { start: "13:00", end: "14:00" },
  { start: "14:00", end: "15:00" },
  { start: "15:00", end: "16:00" },
  { start: "16:00", end: "17:00" },
  { start: "17:00", end: "18:00" },
];

const DAY_NAMES = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

function formatDate(d: string) {
  const date = new Date(d + "T00:00:00");
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

function addDays(dateStr: string, days: number) {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + days);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function isPastSlot(date: string, hourStart: string) {
  const now = new Date();
  const slot = new Date(`${date}T${hourStart}:00`);
  return slot < now;
}

function displaySalleNom(nom: string) {
  if (/^a?0*12$/i.test(nom)) return "12";
  return nom;
}

// ─── Slot colors ────────────────────────────────────────────────────────────

function slotStyle(status: string, isAdmin: boolean, isOwn?: boolean) {
  switch (status) {
    case "disponible":
      return "bg-emerald-100 dark:bg-emerald-900/40 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-200 dark:hover:bg-emerald-800/50 cursor-pointer";
    case "bloque":
      return isAdmin
        ? "bg-red-100 dark:bg-red-900/40 border-red-300 dark:border-red-700 text-red-800 dark:text-red-200 hover:bg-red-200 dark:hover:bg-red-800/50 cursor-pointer"
        : "bg-gray-100 dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-400 dark:text-gray-500 cursor-not-allowed";
    case "reserve":
      if (isAdmin) return "bg-blue-100 dark:bg-blue-900/40 border-blue-300 dark:border-blue-700 text-blue-800 dark:text-blue-200 cursor-default";
      return isOwn
        ? "bg-blue-100 dark:bg-blue-900/40 border-blue-300 dark:border-blue-700 text-blue-800 dark:text-blue-200 cursor-default"
        : "bg-gray-100 dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400 cursor-default";
    default:
      return "bg-gray-50 border-gray-200";
  }
}

function slotStylePast() {
  return "bg-gray-100 dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-400 dark:text-gray-500 cursor-not-allowed opacity-80";
}

function slotLabel(status: string, isAdmin: boolean) {
  switch (status) {
    case "disponible": return "Libre";
    case "bloque": return isAdmin ? "Bloqué" : "Indisponible";
    case "reserve": return "Réservé";
    default: return "";
  }
}

// ─── Group type ─────────────────────────────────────────────────────────────

interface TeacherGroup {
  id: string;
  name: string;
  matiere: string;
  status: string;
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function RoomCalendar() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const { toast } = useToast();

  const [weekData, setWeekData] = useState<WeekData | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentMonday, setCurrentMonday] = useState<string>("");

  // Selected salle filter (mobile-friendly)
  const [selectedSalle, setSelectedSalle] = useState<string>("all");

  // Teacher reservation dialog
  const [reserveSlot, setReserveSlot] = useState<Creneau | null>(null);
  const [groups, setGroups] = useState<TeacherGroup[]>([]);
  const [selectedGroup, setSelectedGroup] = useState("");
  const [reserving, setReserving] = useState(false);
  const [reserveEndHour, setReserveEndHour] = useState<string>("");

  // ─── Fetch week data ───────────────────────────────────────────────────

  const fetchWeek = useCallback(async (week?: string) => {
    setLoading(true);
    try {
      const data = await creneauxService.getWeek(week);
      setWeekData(data);
      setCurrentMonday(data.monday);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchWeek(); }, [fetchWeek]);

  // Load teacher groups (only confirmed ones for reservation)
  useEffect(() => {
    if (user?.role === "teacher") {
      api.get<TeacherGroup[]>("/groups?teacherId=" + user.id)
        .then((g) => setGroups(g.filter((x) => x.id && x.status === "confirme")))
        .catch(console.error);
    }
  }, [user]);

  // ─── Navigation ────────────────────────────────────────────────────────

  const goWeek = (offset: number) => {
    if (!currentMonday) return;
    const next = addDays(currentMonday, offset * 7);
    fetchWeek(next);
  };

  // ─── Past week check (read-only for past weeks) ───────────────────────

  const isPastWeek = useMemo(() => {
    if (!currentMonday) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const sunday = new Date(currentMonday + "T00:00:00");
    sunday.setDate(sunday.getDate() + 6); // Sunday of that week
    return sunday < today;
  }, [currentMonday]);

  // ─── Build grid data ──────────────────────────────────────────────────

  const salles = useMemo(() => {
    const list = [...(weekData?.salles ?? [])];
    list.sort((a, b) =>
      a.nom.localeCompare(b.nom, "fr", { numeric: true, sensitivity: "base" })
    );
    return list;
  }, [weekData?.salles]);
  const days = weekData?.days ?? [];

  const filteredSalles = useMemo(() => {
    if (selectedSalle === "all") return salles;
    return salles.filter((s) => s.id === selectedSalle);
  }, [salles, selectedSalle]);

  // Map: salleId-date-heureDebut → creneau
  const creneauMap = useMemo(() => {
    const m = new Map<string, Creneau>();
    for (const c of weekData?.creneaux ?? []) {
      m.set(`${c.salleId}-${c.date}-${c.heureDebut}`, c);
    }
    return m;
  }, [weekData]);

  const getCreneau = (salleId: string, date: string, hour: string): Creneau => {
    return creneauMap.get(`${salleId}-${date}-${hour}`) ?? {
      id: null, salleId, salleNom: "", date,
      heureDebut: hour, heureFin: "",
      status: "disponible",
    };
  };

  // Compute consecutive available end-hour options for multi-hour reservation
  const endHourOptions = useMemo(() => {
    if (!reserveSlot) return [];
    const startIdx = HOURS.findIndex((h) => h.start === reserveSlot.heureDebut);
    if (startIdx === -1) return [];
    const options = [{ value: HOURS[startIdx].end, label: `${HOURS[startIdx].end} (1h)` }];
    for (let i = startIdx + 1; i < HOURS.length; i++) {
      // Stop at lunch break gap (e.g. 12:00 ≠ 13:00)
      if (HOURS[i - 1].end !== HOURS[i].start) break;
      const sc = getCreneau(reserveSlot.salleId, reserveSlot.date, HOURS[i].start);
      if (sc.status !== "disponible") break;
      options.push({ value: HOURS[i].end, label: `${HOURS[i].end} (${i - startIdx + 1}h)` });
    }
    return options;
  }, [reserveSlot, creneauMap]);

  // ─── Admin: toggle slot ───────────────────────────────────────────────

  const handleAdminClick = async (salle: Salle, date: string, hour: typeof HOURS[0]) => {
    if (isPastWeek) {
      toast({ title: "Semaine passée", description: "Vous ne pouvez pas modifier une semaine passée." });
      return;
    }
    const c = getCreneau(salle.id, date, hour.start);
    if (c.status === "reserve") {
      toast({ title: "Réservé", description: "Ce créneau est déjà réservé par un enseignant." });
      return;
    }
    const newStatus = c.status === "disponible" ? "bloque" : "disponible";
    try {
      await creneauxService.toggle({
        salleId: salle.id, date, heureDebut: hour.start, heureFin: hour.end, status: newStatus,
      });
      // Optimistic update
      setWeekData((prev) => {
        if (!prev) return prev;
        const key = `${salle.id}-${date}-${hour.start}`;
        const updated = prev.creneaux.map((cr) => {
          const crKey = `${cr.salleId}-${cr.date}-${cr.heureDebut}`;
          return crKey === key ? { ...cr, status: newStatus as Creneau["status"] } : cr;
        });
        // If it didn't exist, add it
        if (!updated.some((cr) => `${cr.salleId}-${cr.date}-${cr.heureDebut}` === key)) {
          updated.push({
            id: null, salleId: salle.id, salleNom: salle.nom,
            date, heureDebut: hour.start, heureFin: hour.end,
            status: newStatus as Creneau["status"],
          });
        }
        return { ...prev, creneaux: updated };
      });
    } catch {
      toast({ title: "Erreur", description: "Impossible de modifier le créneau", variant: "destructive" });
    }
  };

  // ─── Admin: bulk actions ──────────────────────────────────────────────

  const handleBulk = async (status: "disponible" | "bloque") => {
    if (!weekData || isPastWeek) return;
    try {
      await creneauxService.bulk({
        salleIds: salles.map((s) => s.id),
        dates: days,
        status,
      });
      toast({
        title: status === "disponible" ? "Tout disponible" : "Tout bloqué",
        description: `Tous les créneaux de la semaine ont été mis à jour.`,
      });
      fetchWeek(currentMonday);
    } catch {
      toast({ title: "Erreur", variant: "destructive" });
    }
  };

  // ─── Teacher: start reservation ───────────────────────────────────────

  const handleTeacherClick = (salle: Salle, date: string, hour: typeof HOURS[0]) => {
    if (isPastWeek) {
      toast({ title: "Semaine passée", description: "Vous ne pouvez pas réserver dans une semaine passée." });
      return;
    }
    const c = getCreneau(salle.id, date, hour.start);
    if (c.status !== "disponible") return;
    setReserveSlot({
      ...c,
      salleNom: salle.nom,
      heureFin: hour.end,
    });
    setReserveEndHour(hour.end);
    setSelectedGroup("");
  };

  const handleReserve = async () => {
    if (!reserveSlot) return;
    if (!selectedGroup) {
      toast({ title: "Groupe requis", description: "Veuillez sélectionner un groupe avant de confirmer.", variant: "destructive" });
      return;
    }
    setReserving(true);
    try {
      const startIdx = HOURS.findIndex((h) => h.start === reserveSlot.heureDebut);
      const endIdx = HOURS.findIndex((h) => h.end === reserveEndHour);
      if (startIdx === -1 || endIdx === -1) return;
      for (let i = startIdx; i <= endIdx; i++) {
        await creneauxService.reserve({
          salleId: reserveSlot.salleId,
          date: reserveSlot.date,
          heureDebut: HOURS[i].start,
          heureFin: HOURS[i].end,
          groupId: selectedGroup,
        });
      }
      const totalHours = endIdx - startIdx + 1;
      const desc = totalHours > 1
        ? `Salle ${reserveSlot.salleNom} réservée de ${reserveSlot.heureDebut} à ${reserveEndHour} (${totalHours}h). Les élèves seront notifiés.`
        : `Le créneau a été réservé avec succès. Les élèves seront notifiés.`;
      toast({ title: "Réservé !", description: desc });
      setReserveSlot(null);
      fetchWeek(currentMonday);
    } catch {
      toast({ title: "Erreur", description: "Impossible de réserver ce créneau", variant: "destructive" });
    } finally {
      setReserving(false);
    }
  };

  // ─── Teacher: cancel reservation ──────────────────────────────────────

  const handleCancelReservation = async (creneauId: string) => {
    try {
      await creneauxService.cancel(creneauId);
      toast({ title: "Réservation annulée", description: "Le créneau est de nouveau disponible." });
      fetchWeek(currentMonday);
    } catch {
      toast({ title: "Erreur", description: "Impossible d'annuler la réservation", variant: "destructive" });
    }
  };

  // ─── Click handler ────────────────────────────────────────────────────

  const handleSlotClick = (salle: Salle, date: string, hour: typeof HOURS[0]) => {
    if (isAdmin) handleAdminClick(salle, date, hour);
    else handleTeacherClick(salle, date, hour);
  };

  // ─── Render ───────────────────────────────────────────────────────────

  if (loading && !weekData) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-600" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <CalendarDays className="w-6 h-6 text-violet-600" />
            Calendrier des salles
          </h1>
          <p className="text-sm text-muted-foreground">
            {isPastWeek
              ? "Consultation uniquement — semaine passée"
              : isAdmin
                ? "Cliquez sur un créneau pour le rendre disponible ou bloqué"
                : "Cliquez sur un créneau vert pour réserver"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => goWeek(-1)}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm font-medium min-w-[180px] text-center">
            {days.length > 0 && `${formatDate(days[0])} — ${formatDate(days[days.length - 1])}`}
          </span>
          <Button variant="outline" size="icon" onClick={() => goWeek(1)}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {isPastWeek && (
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-lg px-4 py-2 text-sm text-amber-800 dark:text-amber-200">
          Cette semaine est passée. Les créneaux sont en lecture seule.
        </div>
      )}

      {/* Salle filter + bulk actions */}
      <div className="flex flex-wrap items-center gap-3">
        <Select value={selectedSalle} onValueChange={setSelectedSalle}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Toutes les salles" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les salles</SelectItem>
            {salles.map((s) => (
              <SelectItem key={s.id} value={s.id}>{s.nom}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Legend */}
        <div className="flex items-center gap-3 text-xs ml-auto">
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-400" /> Disponible</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-400" /> {isAdmin ? "Bloqué" : "Indisponible"}</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-400" /> {isAdmin ? "Réservé" : "Ma réservation"}</span>
          {!isAdmin && <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-gray-400" /> Occupé</span>}
        </div>

        {isAdmin && !isPastWeek && (
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => handleBulk("disponible")} className="text-emerald-700 border-emerald-300 hover:bg-emerald-50">
              <Unlock className="w-3.5 h-3.5 mr-1" /> Tout disponible
            </Button>
            <Button size="sm" variant="outline" onClick={() => handleBulk("bloque")} className="text-red-700 border-red-300 hover:bg-red-50">
              <Lock className="w-3.5 h-3.5 mr-1" /> Tout bloquer
            </Button>
          </div>
        )}
      </div>

      {/* Calendar grid: one card per salle */}
      {filteredSalles.map((salle) => (
        <Card key={salle.id} className="border-0 shadow-sm overflow-hidden">
          <CardContent className="p-0">
            <div className="bg-violet-50 dark:bg-violet-900/20 px-4 py-2 border-b">
              <h3 className="font-semibold text-sm text-violet-800 dark:text-violet-200">
                🏫 Salle {displaySalleNom(salle.nom)}
                <span className="text-xs text-muted-foreground ml-2">({salle.capacite} places)</span>
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-muted/50">
                    <th className="px-2 py-2 text-left font-medium w-16">Heure</th>
                    {days.map((d, i) => (
                      <th key={d} className="px-1 py-2 text-center font-medium">
                        <div>{DAY_NAMES[i]}</div>
                        <div className="text-muted-foreground font-normal">{formatDate(d)}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {HOURS.map((hour) => (
                    <tr key={hour.start} className="border-t border-muted/30">
                      <td className="px-2 py-1 font-mono text-muted-foreground whitespace-nowrap">
                        {hour.start}
                      </td>
                      {days.map((day) => {
                        const c = getCreneau(salle.id, day, hour.start);
                        const isPast = isPastSlot(day, hour.start);
                        const isOwn = c.status === "reserve" && c.teacherId === user?.id;
                        const showDetails = isAdmin || isOwn;
                        return (
                          <td key={day} className="px-1 py-1">
                            <div className="relative">
                              <button
                                type="button"
                                onClick={() => handleSlotClick(salle, day, hour)}
                                disabled={isPastWeek || isPast || (!isAdmin && c.status !== "disponible")}
                                className={`w-full rounded-md border px-1.5 py-1.5 text-center transition-colors ${isPastWeek || isPast ? "opacity-60 cursor-default" : ""} ${isPast ? slotStylePast() : slotStyle(c.status, isAdmin, isOwn)}`}
                                title={isPast ? "Créneau passé — indisponible" : (showDetails && c.status === "reserve" ? `${c.teacherName} — ${c.groupName}` : slotLabel(c.status, isAdmin))}
                              >
                                {isPast ? (
                                  <span className="text-[10px] uppercase font-medium">Passé</span>
                                ) : c.status === "reserve" ? (
                                  showDetails ? (
                                    <div>
                                      <div className="font-semibold truncate">{c.groupName}</div>
                                      <div className="text-[10px] opacity-75 truncate">{c.teacherName}</div>
                                    </div>
                                  ) : (
                                    <span className="text-[10px] uppercase font-medium">Occupé</span>
                                  )
                                ) : (
                                  <span className="text-[10px] uppercase font-medium">{slotLabel(c.status, isAdmin)}</span>
                                )}
                              </button>
                              {isOwn && !isPastWeek && c.id && (
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); handleCancelReservation(c.id!); }}
                                  className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600 transition-colors shadow-sm"
                                  title="Annuler la réservation"
                                >
                                  <X className="w-2.5 h-2.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ))}

      {/* Teacher reservation dialog */}
      <Dialog open={!!reserveSlot} onOpenChange={() => setReserveSlot(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Réserver un créneau</DialogTitle>
            <DialogDescription>
              Salle {reserveSlot?.salleNom} — {reserveSlot?.date && formatDate(reserveSlot.date)} de {reserveSlot?.heureDebut} à {reserveEndHour || reserveSlot?.heureFin}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Choisir un groupe</label>
              <Select value={selectedGroup} onValueChange={setSelectedGroup}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un groupe..." />
                </SelectTrigger>
                <SelectContent>
                  {groups.map((g) => (
                    <SelectItem key={g.id} value={g.id}>
                      {g.name} — {g.matiere}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {groups.length === 0 && (
                <p className="text-xs text-muted-foreground mt-1">
                  Vous n'avez aucun groupe confirmé. Créez et envoyez un groupe d'abord.
                </p>
              )}
            </div>
            {endHourOptions.length > 1 && (
              <div>
                <label className="text-sm font-medium mb-1.5 block">Heure de fin</label>
                <Select value={reserveEndHour} onValueChange={setReserveEndHour}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choisir l'heure de fin..." />
                  </SelectTrigger>
                  <SelectContent>
                    {endHourOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setReserveSlot(null)}>Annuler</Button>
              <Button
                onClick={handleReserve}
                disabled={reserving}
                className="bg-violet-600 hover:bg-violet-700"
              >
                {reserving ? "Réservation..." : "Confirmer"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
