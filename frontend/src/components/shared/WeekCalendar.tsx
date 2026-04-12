import { useState } from "react";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Reservation } from "@/types";

// ─── Constants ────────────────────────────────────────────────────────────────

const TIME_SLOTS = [
  "08:00","09:00","10:00","11:00","12:00",
  "13:00","14:00","15:00","16:00","17:00",
];

const DAY_NAMES = ["Lun","Mar","Mer","Jeu","Ven","Sam","Dim"];
const DAY_NAMES_FULL = ["Lundi","Mardi","Mercredi","Jeudi","Vendredi","Samedi","Dimanche"];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const pad = (n: number) => String(n).padStart(2, "0");
const fmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function getMondayOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = (day === 0 ? -6 : 1 - day);
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function formatHeaderDate(date: Date): string {
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
}

function endTime(start: string): string {
  const [h, m] = start.split(":").map(Number);
  return `${pad(h + 1)}:${pad(m)}`;
}

function isToday(date: Date): boolean {
  const t = new Date();
  return date.getFullYear() === t.getFullYear() &&
    date.getMonth() === t.getMonth() &&
    date.getDate() === t.getDate();
}

function isPast(date: Date, startTime: string): boolean {
  const now = new Date();
  const slotDate = new Date(date);
  const [h, m] = startTime.split(":").map(Number);
  slotDate.setHours(h, m, 0, 0);
  return slotDate < now;
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SlotClickPayload {
  date: string;
  startTime: string;
  endTime: string;
  dayName: string;
}

interface WeekCalendarProps {
  reservations: Reservation[];
  teacherId: string;
  onSlotClick: (payload: SlotClickPayload) => void;
  /** Show Saturday & Sunday (blocked red). Default true */
  showWeekend?: boolean;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function WeekCalendar({
  reservations,
  teacherId,
  onSlotClick,
  showWeekend = false,
}: WeekCalendarProps) {
  const [weekStart, setWeekStart] = useState<Date>(() => getMondayOfWeek(new Date()));

  const daysCount = showWeekend ? 7 : 5;
  const days = Array.from({ length: daysCount }, (_, i) => addDays(weekStart, i));

  const prevWeek = () => setWeekStart((w) => addDays(w, -7));
  const nextWeek = () => setWeekStart((w) => addDays(w,  7));
  const goToday  = () => setWeekStart(getMondayOfWeek(new Date()));

  // Format week label
  const weekLabel = (() => {
    const end = addDays(weekStart, daysCount - 1);
    const months = ["Jan","Fév","Mar","Avr","Mai","Jun","Jul","Aoû","Sep","Oct","Nov","Déc"];
    if (weekStart.getMonth() === end.getMonth()) {
      return `${weekStart.getDate()} – ${end.getDate()} ${months[weekStart.getMonth()]} ${weekStart.getFullYear()}`;
    }
    return `${weekStart.getDate()} ${months[weekStart.getMonth()]} – ${end.getDate()} ${months[end.getMonth()]} ${weekStart.getFullYear()}`;
  })();

  /** Classify a slot and return its visual style + clickability */
  const classifySlot = (date: Date, slot: string) => {
    const dateStr = fmt(date);
    const isWeekend = date.getDay() === 0 || date.getDay() === 6;
    const past = isPast(date, slot);

    if (isWeekend) {
      return { type: "weekend" as const, res: null };
    }
    if (past) {
      return { type: "past" as const, res: null };
    }
    const res = reservations.find((r) => r.date === dateStr && r.startTime === slot);
    if (res) {
      const mine = res.teacherId === teacherId;
      return { type: mine ? "mine" : "taken", res };
    }
    return { type: "free" as const, res: null };
  };

  return (
    <div className="flex flex-col h-full">
      {/* ── Toolbar ── */}
      <div className="flex items-center justify-between px-1 mb-4 gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={prevWeek} className="h-8 w-8">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-semibold text-foreground min-w-[200px] text-center">{weekLabel}</span>
          <Button variant="outline" size="icon" onClick={nextWeek} className="h-8 w-8">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <Button variant="outline" size="sm" onClick={goToday} className="gap-1.5 h-8">
          <CalendarDays className="h-3.5 w-3.5" />
          Aujourd'hui
        </Button>

        {/* Legend */}
        <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-emerald-400" />Disponible</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-primary" />Ma réservation</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-rose-400" />Indisponible</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-muted border" />Passé</span>
        </div>
      </div>

      {/* ── Grid ── */}
      <div className="overflow-auto rounded-xl border border-border shadow-sm">
        <div
          className="grid min-w-[640px]"
          style={{ gridTemplateColumns: `64px repeat(${daysCount}, 1fr)` }}
        >
          {/* Header row */}
          <div className="sticky top-0 z-10 bg-muted/80 backdrop-blur border-b border-r border-border" />
          {days.map((day, i) => {
            const weekend = day.getDay() === 0 || day.getDay() === 6;
            const today   = isToday(day);
            return (
              <div
                key={i}
                className={`sticky top-0 z-10 backdrop-blur border-b border-r border-border px-1 py-2 text-center ${
                  today    ? "bg-primary/10"
                  : weekend ? "bg-rose-50 dark:bg-rose-950/20"
                  : "bg-muted/80"
                }`}
              >
                <p className={`text-xs font-semibold uppercase tracking-wider ${today ? "text-primary" : weekend ? "text-rose-500" : "text-muted-foreground"}`}>
                  {DAY_NAMES[i]}
                </p>
                <p className={`text-base font-bold ${today ? "text-primary" : weekend ? "text-rose-500" : "text-foreground"}`}>
                  {formatHeaderDate(day)}
                </p>
              </div>
            );
          })}

          {/* Time rows */}
          {TIME_SLOTS.map((slot) => (
            <>
              {/* Time label */}
              <div
                key={`label-${slot}`}
                className="border-b border-r border-border flex items-center justify-center text-xs font-mono text-muted-foreground bg-muted/40 py-0"
                style={{ minHeight: "56px" }}
              >
                {slot}
              </div>

              {/* Day cells */}
              {days.map((day, di) => {
                const { type, res } = classifySlot(day, slot);
                const isWeekend = day.getDay() === 0 || day.getDay() === 6;
                const clickable = type === "free";

                const cellClass = [
                  "border-b border-r border-border transition-all relative group",
                  "flex items-center justify-center p-1",
                  type === "free"    ? "bg-emerald-50 dark:bg-emerald-950/20 hover:bg-emerald-100 dark:hover:bg-emerald-900/30 cursor-pointer" : "",
                  type === "mine"    ? "bg-primary/10 dark:bg-primary/20" : "",
                  type === "taken"   ? "bg-rose-50 dark:bg-rose-950/20" : "",
                  type === "weekend" ? "bg-rose-50/60 dark:bg-rose-950/10" : "",
                  type === "past"    ? "bg-muted/50 opacity-50" : "",
                ].join(" ");

                return (
                  <div
                    key={`${di}-${slot}`}
                    className={cellClass}
                    style={{ minHeight: "56px" }}
                    onClick={() => {
                      if (clickable) {
                        onSlotClick({
                          date: fmt(day),
                          startTime: slot,
                          endTime: endTime(slot),
                          dayName: DAY_NAMES_FULL[di],
                        });
                      }
                    }}
                  >
                    {type === "free" && (
                      <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity select-none">
                        + Réserver
                      </span>
                    )}
                    {(type === "mine" || type === "taken") && res && (
                      <div className={`w-full h-full rounded-lg px-1.5 py-1 flex flex-col justify-center ${type === "mine" ? "bg-primary/20 border border-primary/30" : "bg-rose-100 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800"}`}>
                        <p className={`text-[9px] font-bold truncate ${type === "mine" ? "text-primary" : "text-rose-700 dark:text-rose-300"}`}>
                          {res.subject}
                        </p>
                        {res.groupName && (
                          <p className={`text-[9px] truncate ${type === "mine" ? "text-primary/70" : "text-rose-600/70 dark:text-rose-400/70"}`}>
                            {res.groupName}
                          </p>
                        )}
                        <p className={`text-[9px] truncate ${type === "mine" ? "text-primary/60" : "text-rose-500/60"}`}>
                          {res.room}
                        </p>
                      </div>
                    )}
                    {type === "weekend" && (
                      <span className="text-[9px] text-rose-400 font-medium select-none">W-E</span>
                    )}
                  </div>
                );
              })}
            </>
          ))}
        </div>
      </div>
    </div>
  );
}

