import { useState, useEffect } from "react";
import { Users, Plus, Search, Edit, Archive } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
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
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/useToast";
import { studentsService, type StudentRecord as Student } from "@/services/students.service";

export default function StudentsPage() {
  const [students, setStudents]           = useState<Student[]>([]);
  const [search, setSearch]               = useState("");
  const [filterNiveau, setFilterNiveau]   = useState("all");
  const [filterStatus, setFilterStatus]   = useState<"actif" | "archive" | "all">("all");
  const [toArchive, setToArchive]         = useState<Student | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    studentsService.getAll().then(setStudents).catch(console.error);
  }, []);

  const filtered = students.filter((s) => {
    const matchSearch = s.name.toLowerCase().includes(search.toLowerCase());
    const matchNiveau = filterNiveau === "all" || s.niveau === filterNiveau;
    const matchStatus = filterStatus === "all" || s.status === filterStatus;
    return matchSearch && matchNiveau && matchStatus;
  });

  const niveaux = [...new Set(students.map((s) => s.niveau).filter(n => n && n !== ""))];

  const handleArchive = (id: string) => {
    const s = students.find((x) => x.id === id);
    setStudents((prev) =>
      prev.map((x) => (x.id === id ? { ...x, status: "archive" as const } : x))
    );
    studentsService.archive(id).catch(console.error);
    toast({
      title: "Élève archivé",
      description: (s?.name ?? "") + " a été archivé.",
    });
    setToArchive(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Gestion des élèves</h1>
          <p className="text-muted-foreground text-sm">
            {students.filter((s) => s.status === "actif").length} élèves actifs
          </p>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Ajouter un élève
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nouvel élève</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Nom complet</Label>
                <Input placeholder="Nom et prénom" />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input type="email" placeholder="email@exemple.com" />
              </div>
              <div className="space-y-2">
                <Label>Niveau</Label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Choisir un niveau" />
                  </SelectTrigger>
                  <SelectContent>
                    {["6ème", "7ème", "8ème", "9ème", "Bac"].map((n) => (
                      <SelectItem key={n} value={n}>{n}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full">Enregistrer</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search + filters */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher un élève..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={filterNiveau} onValueChange={setFilterNiveau}>
              <SelectTrigger className="w-[150px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous niveaux</SelectItem>
                {niveaux.map((n) => (
                  <SelectItem key={n} value={n}>{n}</SelectItem>
                ))}
              </SelectContent>
            </Select>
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
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nom</TableHead>
                <TableHead>Niveau</TableHead>
                <TableHead>Matières</TableHead>
                <TableHead>Moyenne</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                    Aucun élève trouvé
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((s) => (
                  <TableRow key={s.id} className={s.status === "archive" ? "opacity-60" : ""}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {s.avatar ? (
                          <img
                            src={s.avatar}
                            alt={s.name}
                            className="h-8 w-8 rounded-full object-cover shrink-0"
                          />
                        ) : (
                          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs shrink-0">
                            {s.name.split(" ").map((n) => n[0]).join("")}
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-sm">{s.name}</p>
                          <p className="text-xs text-muted-foreground">{s.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{s.niveau}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {s.matieres.map((m) => (
                          <Badge key={m} variant="outline" className="text-xs">{m}</Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span
                        className={"font-semibold text-sm " + (
                          s.moyenne >= 14
                            ? "text-success"
                            : s.moyenne >= 10
                            ? "text-warning"
                            : "text-destructive"
                        )}
                      >
                        {s.moyenne.toFixed(1)}/20
                      </span>
                    </TableCell>
                    <TableCell>
                      {s.status === "actif" ? (
                        <Badge variant="default">Actif</Badge>
                      ) : (
                        <Badge variant="secondary">Archivé</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        {s.status === "actif" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Archiver"
                            onClick={() => setToArchive(s)}
                            className="text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                          >
                            <Archive className="w-4 h-4" />
                          </Button>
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

      {/* Archive confirmation */}
      <AlertDialog open={!!toArchive} onOpenChange={() => setToArchive(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archiver l'élève</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir archiver <strong>{toArchive?.name}</strong> ?
              L'élève ne sera plus actif sur la plateforme.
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
    </div>
  );
}

