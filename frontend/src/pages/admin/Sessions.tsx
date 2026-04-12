import { useState } from "react";
import { Search, CalendarDays, Clock, MapPin, BookOpen, Trash2, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/useToast";
import { useReservations } from "@/hooks/useReservations";
import { StatCard } from "@/components/shared/StatCard";

const DAY_FILTERS = [
  { value: "all",     label: "Toutes les dates" },
  { value: "today",   label: "Aujourd'hui"      },
  { value: "week",    label: "Cette semaine"    },
  { value: "future",  label: "À venir"          },
];

export default function SessionsPage() {
  const { reservations, cancelReservation } = useReservations();
  const { toast } = useToast();

  const [search,     setSearch]     = useState("");
  const [dayFilter,  setDayFilter]  = useState("all");
  const [toCancel,   setToCancel]   = useState<string | null>(null);

  const today     = new Date().toISOString().split("T")[0];
  const weekStart = (() => {
    const d = new Date();
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d.toISOString().split("T")[0];
  })();
  const weekEnd = (() => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + 6);
    return d.toISOString().split("T")[0];
  })();

  const filtered = reservations
    .filter((r) => {
      const matchSearch =
        r.teacherName.toLowerCase().includes(search.toLowerCase()) ||
        r.subject.toLowerCase().includes(search.toLowerCase()) ||
        r.room.toLowerCase().includes(search.toLowerCase()) ||
        (r.groupName ?? "").toLowerCase().includes(search.toLowerCase());

      const matchDay =
        dayFilter === "all"    ? true :
        dayFilter === "today"  ? r.date === today :
        dayFilter === "week"   ? r.date >= weekStart && r.date <= weekEnd :
        dayFilter === "future" ? r.date >= today :
        true;

      return matchSearch && matchDay;
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));

  const handleCancel = () => {
    if (!toCancel) return;
    cancelReservation(toCancel);
    setToCancel(null);
    toast({ title: "Réservation supprimée", variant: "destructive" });
  };

  const formatDate = (d: string) => {
    const [y, m, day] = d.split("-");
    const months = ["jan","fév","mar","avr","mai","jun","jul","aoû","sep","oct","nov","déc"];
    return `${day} ${months[parseInt(m) - 1]} ${y}`;
  };

  const todayCount  = reservations.filter((r) => r.date === today).length;
  const weekCount   = reservations.filter((r) => r.date >= weekStart && r.date <= weekEnd).length;
  const totalRooms  = [...new Set(reservations.map((r) => r.room))].length;
  const totalTeach  = [...new Set(reservations.map((r) => r.teacherId))].length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Toutes les séances</h1>
        <p className="text-muted-foreground text-sm">
          {reservations.length} réservation{reservations.length !== 1 ? "s" : ""} au total · les enseignants réservent directement
        </p>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Aujourd'hui"    value={todayCount}  icon={CalendarDays} />
        <StatCard title="Cette semaine"  value={weekCount}   icon={Clock}        />
        <StatCard title="Salles actives" value={totalRooms}  icon={MapPin}       />
        <StatCard title="Enseignants"    value={totalTeach}  icon={Users}        />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Rechercher enseignant, matière, salle..."
            value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={dayFilter} onValueChange={setDayFilter}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DAY_FILTERS.map((f) => (
              <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Reservations list */}
      <Card className="border-0 shadow-sm">
        <CardContent className="pt-6">
          {filtered.length === 0 ? (
            <p className="text-center py-10 text-muted-foreground">Aucune réservation trouvée</p>
          ) : (
            <div className="space-y-2">
              {filtered.map((r) => (
                <div key={r.id}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-border hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <BookOpen className="w-5 h-5 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-sm text-foreground">{r.subject}</p>
                        {r.groupName && (
                          <Badge variant="secondary" className="text-xs">{r.groupName}</Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">{r.teacherName}</p>
                      <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <CalendarDays className="w-3 h-3" />{formatDate(r.date)}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="w-3 h-3" />{r.startTime} – {r.endTime}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin className="w-3 h-3" />{r.room}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon"
                    className="text-muted-foreground hover:text-destructive flex-shrink-0"
                    onClick={() => setToCancel(r.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Cancel confirmation */}
      <AlertDialog open={!!toCancel} onOpenChange={(o) => !o && setToCancel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer cette réservation ?</AlertDialogTitle>
            <AlertDialogDescription>
              L'enseignant sera libéré de ce créneau. Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleCancel} className="bg-destructive hover:bg-destructive/90">
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

