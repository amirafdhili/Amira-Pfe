import { useState, useEffect } from "react";
import { Plus, Search, Archive, Mail, RotateCcw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/useToast";
import { teachersService, type TeacherRecord as Teacher } from "@/services/teachers.service";

export default function TeachersPage() {
  const [teachers, setTeachers]         = useState<Teacher[]>([]);
  const [search, setSearch]             = useState("");
  const [filterStatus, setFilterStatus] = useState<"actif" | "archive" | "all">("all");
  const [toArchive, setToArchive]       = useState<Teacher | null>(null);
  const [addOpen, setAddOpen]           = useState(false);
  const [addForm, setAddForm]           = useState({ nom: "", prenom: "", email: "", telephone: "" });
  const [addErrors, setAddErrors]       = useState<Record<string, string>>({});
  const [addLoading, setAddLoading]     = useState(false);
  const { toast } = useToast();

  // Auto-restore from email link (?restore=teacherId)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const restoreId = params.get("restore");
    if (!restoreId) return;
    window.history.replaceState(null, "", window.location.pathname);
    teachersService.restore(restoreId)
      .then(() => {
        setTeachers((prev) => prev.map((t) => t.id === restoreId ? { ...t, status: "actif" as const } : t));
        toast({ title: "Enseignant restauré", description: "Le compte a été réactivé depuis le lien email." });
      })
      .catch(() => toast({ title: "Erreur", description: "Restauration depuis lien email échouée.", variant: "destructive" }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    teachersService.getAll().then(setTeachers).catch(console.error);
  }, []);

  const filtered = teachers.filter((t) => {
    const matchSearch = t.name.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === "all" || t.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const updateAddForm = (field: keyof typeof addForm, value: string) => {
    setAddForm((prev) => ({ ...prev, [field]: value }));
    if (addErrors[field]) setAddErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const handleAddTeacher = async () => {
    const errs: Record<string, string> = {};
    if (!addForm.nom.trim())    errs.nom    = "Obligatoire";
    if (!addForm.prenom.trim()) errs.prenom = "Obligatoire";
    if (!addForm.email.trim())  errs.email  = "Obligatoire";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addForm.email)) errs.email = "Email invalide";
    if (!addForm.telephone.trim()) errs.telephone = "Obligatoire";
    setAddErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setAddLoading(true);
    try {
      const newTeacher = await teachersService.create({
        nom: addForm.nom, prenom: addForm.prenom,
        email: addForm.email, telephone: addForm.telephone,
      });
      setTeachers((prev) => [newTeacher, ...prev]);
      toast({
        title: "Enseignant ajouté",
        description: `Un email avec le mot de passe temporaire a été envoyé à ${addForm.email}.`,
      });
      setAddOpen(false);
      setAddForm({ nom: "", prenom: "", email: "", telephone: "" });
      setAddErrors({});
    } catch (err: unknown) {
      toast({
        title: "Erreur",
        description: err instanceof Error ? err.message : "Impossible d'ajouter l'enseignant",
        variant: "destructive",
      });
    } finally {
      setAddLoading(false);
    }
  };

  const handleArchive = (id: string) => {
    const t = teachers.find((x) => x.id === id);
    setTeachers((prev) =>
      prev.map((x) => (x.id === id ? { ...x, status: "archive" as const } : x))
    );
    teachersService.archive(id).catch(console.error);
    toast({
      title: "Enseignant archivé",
      description: (t?.name ?? "") + " a été archivé.",
    });
    setToArchive(null);
  };

  const handleRestore = async (id: string) => {
    const t = teachers.find((x) => x.id === id);
    setTeachers((prev) => prev.map((x) => (x.id === id ? { ...x, status: "actif" as const } : x)));
    try {
      await teachersService.restore(id);
      toast({ title: "Enseignant restauré", description: `${t?.name ?? "L'enseignant"} est maintenant actif.` });
    } catch {
      setTeachers((prev) => prev.map((x) => (x.id === id ? { ...x, status: "archive" as const } : x)));
      toast({ title: "Erreur", description: "Impossible de restaurer l'enseignant.", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Gestion des enseignants</h1>
          <p className="text-muted-foreground text-sm">
            {teachers.filter((t) => t.status === "actif").length} enseignants actifs
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Ajouter
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v as typeof filterStatus)}>
          <SelectTrigger className="w-[150px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous</SelectItem>
            <SelectItem value="actif">Actifs</SelectItem>
            <SelectItem value="archive">Archivés</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <p className="col-span-full text-center py-10 text-muted-foreground">
            Aucun enseignant trouvé
          </p>
        ) : (
          filtered.map((t) => (
            <Card
              key={t.id}
              className={"border-0 shadow-sm hover:shadow-md transition-shadow " + (t.status === "archive" ? "opacity-60" : "")}
            >
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  <Avatar className="h-11 w-11">
                    {t.avatar && <AvatarImage src={t.avatar} alt={t.name} />}
                    <AvatarFallback className="bg-primary/10 text-primary font-bold text-sm">
                      {t.name.split(" ").map((n) => n[0]).join("")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-sm text-foreground">{t.name}</p>
                        <p className="text-xs text-muted-foreground">{t.email}</p>
                      </div>
                      {t.status === "archive" && (
                        <Badge variant="secondary" className="text-xs shrink-0">Archivé</Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {t.matieres.map((m) => (
                        <Badge key={m} variant="secondary" className="text-xs">{m}</Badge>
                      ))}
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex gap-4 text-xs text-muted-foreground">
                        <span>{t.groupes} groupes</span>
                        <span>{t.seances} séances/sem</span>
                      </div>
                      <div className="flex gap-1">
                        {t.status === "actif" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                            title="Archiver"
                            onClick={() => setToArchive(t)}
                          >
                            <Archive className="w-3.5 h-3.5" />
                          </Button>
                        )}
                        {t.status === "archive" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-green-600 hover:text-green-700 hover:bg-green-50"
                            title="Restaurer"
                            onClick={() => handleRestore(t.id)}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Archive confirmation */}
      <AlertDialog open={!!toArchive} onOpenChange={() => setToArchive(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archiver l'enseignant</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir archiver <strong>{toArchive?.name}</strong> ?
              L'enseignant ne sera plus actif sur la plateforme.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => toArchive && handleArchive(toArchive.id)}
              className="bg-amber-600 hover:bg-amber-700 text-white"
            >
              <Archive className="w-4 h-4 mr-1.5" />
              Archiver
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Add Teacher Dialog */}
      <Dialog open={addOpen} onOpenChange={(o) => { setAddOpen(o); if (!o) { setAddForm({ nom: "", prenom: "", email: "", telephone: "" }); setAddErrors({}); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ajouter un enseignant</DialogTitle>
            <DialogDescription>
              Un mot de passe temporaire sera généré et envoyé par email à l'enseignant.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-1">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="t-prenom">Prénom</Label>
                <Input id="t-prenom" placeholder="Sana" value={addForm.prenom}
                  onChange={(e) => updateAddForm("prenom", e.target.value)}
                  className={addErrors.prenom ? "border-destructive" : ""} />
                {addErrors.prenom && <p className="text-xs text-destructive">{addErrors.prenom}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="t-nom">Nom</Label>
                <Input id="t-nom" placeholder="Ben Ali" value={addForm.nom}
                  onChange={(e) => updateAddForm("nom", e.target.value)}
                  className={addErrors.nom ? "border-destructive" : ""} />
                {addErrors.nom && <p className="text-xs text-destructive">{addErrors.nom}</p>}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-email">Email professionnel</Label>
              <Input id="t-email" type="email" placeholder="enseignant@email.com" value={addForm.email}
                onChange={(e) => updateAddForm("email", e.target.value)}
                className={addErrors.email ? "border-destructive" : ""} />
              {addErrors.email && <p className="text-xs text-destructive">{addErrors.email}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-telephone">Téléphone</Label>
              <Input id="t-telephone" placeholder="12 345 678" value={addForm.telephone}
                onChange={(e) => updateAddForm("telephone", e.target.value)}
                className={addErrors.telephone ? "border-destructive" : ""} />
              {addErrors.telephone && <p className="text-xs text-destructive">{addErrors.telephone}</p>}
            </div>
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-lg px-3 py-2 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
              <Mail className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>Un email contenant le mot de passe temporaire (non sécurisé) sera envoyé à l'enseignant. Il devra le modifier dès sa première connexion.</span>
            </div>
            <div className="flex gap-2 justify-end pt-1">
              <Button variant="outline" onClick={() => setAddOpen(false)} disabled={addLoading}>Annuler</Button>
              <Button onClick={handleAddTeacher} disabled={addLoading} className="bg-violet-600 hover:bg-violet-700">
                {addLoading ? "Création..." : "Créer le compte"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

