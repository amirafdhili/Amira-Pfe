import { useState, useEffect } from "react";
import { Plus, Search, Edit, Archive } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
  const { toast } = useToast();

  useEffect(() => {
    teachersService.getAll().then(setTeachers).catch(console.error);
  }, []);

  const filtered = teachers.filter((t) => {
    const matchSearch = t.name.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === "all" || t.status === filterStatus;
    return matchSearch && matchStatus;
  });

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
        <Button>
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
    </div>
  );
}

