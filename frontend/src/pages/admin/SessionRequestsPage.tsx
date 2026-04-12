import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Check, X } from "lucide-react";
import { useSessionRequests } from "@/hooks/useSessionRequests";

export default function SessionRequestsPage() {
  const { requests, updateStatus } = useSessionRequests();

  const pending = requests.filter((r) => r.status === "en_attente");
  const processed = requests.filter((r) => r.status !== "en_attente");

  const statusColor = (s: string) =>
    s === "acceptée" ? "default" : s === "refusée" ? "destructive" : "secondary";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Demandes de réservation</h1>
        <p className="text-muted-foreground text-sm">Gérer les demandes de séances des enseignants</p>
      </div>

      {/* Pending */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            En attente
            {pending.length > 0 && (
              <Badge variant="secondary" className="text-xs">{pending.length}</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {pending.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">Aucune demande en attente</p>
          ) : (
            pending.map((r) => (
              <div key={r.id} className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                <div className="space-y-1">
                  <p className="font-medium text-sm">{r.groupe}</p>
                  <p className="text-xs text-muted-foreground">
                    Par {r.teacherName} • {r.date} • {r.heure} • Salle {r.salle}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="default" onClick={() => updateStatus(r.id, "acceptée")}>
                    <Check className="h-4 w-4 mr-1" /> Accepter
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => updateStatus(r.id, "refusée")}>
                    <X className="h-4 w-4 mr-1" /> Refuser
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Processed */}
      {processed.length > 0 && (
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Historique</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {processed.map((r) => (
              <div key={r.id} className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
                <div>
                  <p className="font-medium text-sm">{r.groupe}</p>
                  <p className="text-xs text-muted-foreground">
                    Par {r.teacherName} • {r.date} • {r.heure} • Salle {r.salle}
                  </p>
                </div>
                <Badge variant={statusColor(r.status)}>{r.status}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

