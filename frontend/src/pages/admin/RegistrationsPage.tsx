import { useState } from "react";
import { useRegistrations, type Registration, type RegistrationStatus } from "@/hooks/useRegistrations";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Search, CheckCircle, XCircle, Clock, Eye, FileDown } from "lucide-react";
import { useToast } from "@/hooks/useToast";

// ─── Config ───────────────────────────────────────────────────────────────────

const statusConfig: Record<
  RegistrationStatus,
  { label: string; variant: "default" | "secondary" | "destructive" | "outline" }
> = {
  pending:  { label: "En attente", variant: "outline"      },
  accepted: { label: "Accepté",    variant: "default"      },
  rejected: { label: "Refusé",     variant: "destructive"  },
};

const niveauLabels: Record<string, string> = {
  primaire: "Primaire",
  college: "Collège",
  lycee: "Lycée",
  universitaire: "Universitaire",
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function RegistrationsPage() {
  const { registrations, acceptRegistration, rejectRegistration } = useRegistrations();
  const [search, setSearch]             = useState("");
  const [filterStatus, setFilterStatus] = useState<RegistrationStatus | "all">("all");
  const [selectedReg, setSelectedReg]   = useState<Registration | null>(null);
  const [toReject, setToReject]         = useState<Registration | null>(null);
  const { toast } = useToast();

  const pendingCount = registrations.filter((r) => r.status === "pending").length;

  const filtered = registrations.filter((r) => {
    const matchSearch = `${r.prenom} ${r.nom} ${r.email}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchStatus = filterStatus === "all" || r.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const handleAccept = (reg: Registration) => {
    acceptRegistration(reg.id);
    toast({
      title: "Inscription acceptée",
      description: `Le compte de ${reg.prenom} ${reg.nom} a été activé.`,
    });
    setSelectedReg(null);
  };

  const handleReject = (reg: Registration) => {
    rejectRegistration(reg.id);
    toast({
      title: "Inscription refusée",
      description: `La demande de ${reg.prenom} ${reg.nom} a été refusée.`,
      variant: "destructive",
    });
    setToReject(null);
    setSelectedReg(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Demandes d'inscription</h1>
        <p className="text-sm text-muted-foreground">
          {pendingCount} demande{pendingCount !== 1 ? "s" : ""} en attente de validation
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher par nom ou email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
          {(["all", "pending", "accepted", "rejected"] as const).map((s) => (
            <Button
              key={s}
              variant={filterStatus === s ? "default" : "outline"}
              size="sm"
              onClick={() => setFilterStatus(s)}
            >
              {s === "all" ? "Tous" : statusConfig[s].label}
              {s === "pending" && pendingCount > 0 && (
                <Badge variant="secondary" className="ml-1.5 h-5 px-1.5 text-xs">
                  {pendingCount}
                </Badge>
              )}
            </Button>
          ))}
        </div>
      </div>

      {/* Table */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nom</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Rôle</TableHead>
                <TableHead>Téléphone</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                    Aucune demande trouvée
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((reg) => (
                  <TableRow key={reg.id}>
                    <TableCell className="font-medium">
                      {reg.prenom} {reg.nom}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{reg.email}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {reg.role === "teacher" ? "Enseignant" : "Élève"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{reg.telephone}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {reg.createdAt.toLocaleDateString("fr-FR")}
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusConfig[reg.status].variant}>
                        {reg.status === "pending"  && <Clock       className="w-3 h-3 mr-1" />}
                        {reg.status === "accepted" && <CheckCircle className="w-3 h-3 mr-1" />}
                        {reg.status === "rejected" && <XCircle     className="w-3 h-3 mr-1" />}
                        {statusConfig[reg.status].label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1.5 justify-end">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setSelectedReg(reg)}
                          title="Voir les détails"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {reg.status === "pending" && (
                          <>
                            <Button
                              size="sm"
                              onClick={() => handleAccept(reg)}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white"
                            >
                              <CheckCircle className="h-3.5 w-3.5 mr-1" />
                              Accepter
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => setToReject(reg)}
                            >
                              <XCircle className="h-3.5 w-3.5 mr-1" />
                              Refuser
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Detail dialog */}
      <Dialog open={!!selectedReg} onOpenChange={() => setSelectedReg(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Détails de la demande</DialogTitle>
            <DialogDescription>Informations complètes de l'inscription</DialogDescription>
          </DialogHeader>
          {selectedReg && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Nom complet</p>
                  <p className="font-medium">{selectedReg.prenom} {selectedReg.nom}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Rôle</p>
                  <Badge variant="secondary">
                    {selectedReg.role === "teacher" ? "Enseignant" : "Élève"}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p>{selectedReg.email}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Téléphone</p>
                  <p>{selectedReg.telephone}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-muted-foreground">Adresse</p>
                  <p>{selectedReg.adresse}</p>
                </div>
                {selectedReg.niveauEnseigne && (
                  <div>
                    <p className="text-xs text-muted-foreground">Niveau d'enseignement</p>
                    <p>{niveauLabels[selectedReg.niveauEnseigne] ?? selectedReg.niveauEnseigne}</p>
                  </div>
                )}
                {selectedReg.cvFileName && (
                  <div>
                    <p className="text-xs text-muted-foreground">CV</p>
                    <a
                      href={`/uploads/cv/${selectedReg.cvFileName}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline font-medium"
                    >
                      <FileDown className="w-4 h-4" />
                      Télécharger le CV
                    </a>
                  </div>
                )}
                <div>
                  <p className="text-xs text-muted-foreground">Date de demande</p>
                  <p>
                    {selectedReg.createdAt.toLocaleDateString("fr-FR")} à{" "}
                    {selectedReg.createdAt.toLocaleTimeString("fr-FR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Statut</p>
                  <Badge variant={statusConfig[selectedReg.status].variant}>
                    {statusConfig[selectedReg.status].label}
                  </Badge>
                </div>
              </div>

              {selectedReg.status === "pending" && (
                <div className="flex gap-2 pt-2 border-t">
                  <Button
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                    onClick={() => handleAccept(selectedReg)}
                  >
                    <CheckCircle className="h-4 w-4 mr-1.5" />
                    Accepter
                  </Button>
                  <Button
                    variant="destructive"
                    className="flex-1"
                    onClick={() => { setSelectedReg(null); setToReject(selectedReg); }}
                  >
                    <XCircle className="h-4 w-4 mr-1.5" />
                    Refuser
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Reject confirmation */}
      <AlertDialog open={!!toReject} onOpenChange={() => setToReject(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Refuser l'inscription</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir refuser la demande de{" "}
              <strong>{toReject?.prenom} {toReject?.nom}</strong> ?
              Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90 text-white"
              onClick={() => toReject && handleReject(toReject)}
            >
              Refuser
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

