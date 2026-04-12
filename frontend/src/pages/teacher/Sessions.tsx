import { useState } from "react";
import { CalendarDays, Clock, MapPin, BookOpen, Trash2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/useToast";
import { useAuth } from "@/hooks/useAuth";
import { useGroups } from "@/hooks/useGroups";
import { useReservations } from "@/hooks/useReservations";
import WeekCalendar, { type SlotClickPayload } from "@/components/shared/WeekCalendar";

const ROOMS    = ["Salle A","Salle B","Salle C","Salle D","Salle Informatique","Salle de Sciences"];
const SUBJECTS = ["Maths","Physique","Chimie","Français","SVT","Informatique","Anglais","Histoire-Géo"];

export default function TeacherSessions() {
  const { user }                                          = useAuth();
  const { groups }                                        = useGroups();
  const { reservations, addReservation, cancelReservation } = useReservations();
  const { toast }                                         = useToast();

  const [pendingSlot, setPendingSlot]   = useState<SlotClickPayload | null>(null);
  const [room, setRoom]                 = useState(ROOMS[0]);
  const [subject, setSubject]           = useState("");
  const [groupId, setGroupId]           = useState("");
  const [subjectError, setSubjectError] = useState("");
  const [toCancel, setToCancel]         = useState<string | null>(null);

  const myGroups = groups.filter(
    (g) => g.teacherId === user?.id && g.status === "confirme"
  );

  const today = new Date().toISOString().split("T")[0];
  const myReservations = reservations
    .filter((r) => r.teacherId === user?.id && r.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));

  const openBooking = (slot: SlotClickPayload) => {
    setPendingSlot(slot);
    setRoom(ROOMS[0]);
    setSubject("");
    setGroupId("");
    setSubjectError("");
  };

  const handleBook = () => {
    if (!subject.trim()) { setSubjectError("Sélectionnez une matière"); return; }
    if (!pendingSlot || !user) return;
    const selectedGroup = myGroups.find((g) => g.id === groupId);
    addReservation({
      teacherId:   user.id,
      teacherName: user.name,
      groupId:     selectedGroup?.id,
      groupName:   selectedGroup?.name,
      subject,
      room,
      date:      pendingSlot.date,
      startTime: pendingSlot.startTime,
      endTime:   pendingSlot.endTime,
    });
    toast({
      title: "Réservation confirmée !",
      description: `${pendingSlot.dayName} ${pendingSlot.date} · ${pendingSlot.startTime}–${pendingSlot.endTime} · ${room}`,
    });
    setPendingSlot(null);
  };

  const handleCancel = () => {
    if (!toCancel) return;
    cancelReservation(toCancel);
    setToCancel(null);
    toast({ title: "Réservation annulée", variant: "destructive" });
  };

  const formatDate = (d: string) => {
    const [y, m, day] = d.split("-");
    const months = ["jan","fév","mar","avr","mai","jun","jul","aoû","sep","oct","nov","déc"];
    return `${day} ${months[parseInt(m) - 1]} ${y}`;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Agenda des séances</h1>
        <p className="text-muted-foreground text-sm">
          Cliquez sur un créneau{" "}
          <span className="font-semibold text-emerald-600">vert</span> pour réserver instantanément
        </p>
      </div>

      {/* Calendar */}
      <WeekCalendar
        reservations={reservations}
        teacherId={user?.id ?? ""}
        onSlotClick={openBooking}
      />

      {/* Upcoming reservations */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-primary" />
            Mes prochaines séances
            {myReservations.length > 0 && (
              <Badge variant="secondary">{myReservations.length}</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {myReservations.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              Aucune séance à venir. Cliquez sur un créneau disponible dans le calendrier.
            </p>
          ) : (
            <div className="space-y-2">
              {myReservations.map((r) => (
                <div key={r.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-muted/50 hover:bg-muted/80 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <BookOpen className="w-5 h-5 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-foreground truncate">{r.subject}</p>
                      {r.groupName && <p className="text-xs text-muted-foreground truncate">{r.groupName}</p>}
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

      {/* Booking dialog */}
      <Dialog open={!!pendingSlot} onOpenChange={(open) => !open && setPendingSlot(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              Réserver ce créneau
            </DialogTitle>
            {pendingSlot && (
              <DialogDescription>
                <span className="font-semibold text-foreground">{pendingSlot.dayName}</span>{" "}
                {pendingSlot.date} · {pendingSlot.startTime} – {pendingSlot.endTime}
              </DialogDescription>
            )}
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Matière</Label>
              <Select value={subject} onValueChange={(v) => { setSubject(v); setSubjectError(""); }}>
                <SelectTrigger className={subjectError ? "border-destructive" : ""}>
                  <SelectValue placeholder="Choisir une matière..." />
                </SelectTrigger>
                <SelectContent>
                  {SUBJECTS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
              {subjectError && <p className="text-xs text-destructive">{subjectError}</p>}
            </div>

            <div className="space-y-1.5">
              <Label>Groupe <span className="text-muted-foreground text-xs">(optionnel)</span></Label>
              <Select value={groupId} onValueChange={setGroupId}>
                <SelectTrigger>
                  <SelectValue placeholder="Aucun groupe sélectionné" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Aucun</SelectItem>
                  {myGroups.map((g) => (
                    <SelectItem key={g.id} value={g.id}>{g.name} — {g.matiere}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Salle</Label>
              <Select value={room} onValueChange={setRoom}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ROOMS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setPendingSlot(null)}>Annuler</Button>
            <Button onClick={handleBook} className="gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Confirmer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel confirmation */}
      <AlertDialog open={!!toCancel} onOpenChange={(o) => !o && setToCancel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Annuler cette réservation ?</AlertDialogTitle>
            <AlertDialogDescription>
              Le créneau sera libéré et redeviendra disponible pour les autres enseignants.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Retour</AlertDialogCancel>
            <AlertDialogAction onClick={handleCancel} className="bg-destructive hover:bg-destructive/90">
              Oui, annuler
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

