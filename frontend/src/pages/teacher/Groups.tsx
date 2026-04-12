import { useState, useEffect } from "react";
import {
  Plus, FileEdit, CheckCircle2, Users, ChevronDown, ChevronUp,
  Search, Send, Trash2, Pencil,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/useToast";
import { useGroups } from "@/hooks/useGroups";
import { useAuth } from "@/hooks/useAuth";
import { studentsService } from "@/services/students.service";
import type { GroupStudent } from "@/types";

const NIVEAUX  = ["6eme", "7eme", "8eme", "9eme", "Bac"];
const MATIERES = ["Maths", "Physique", "Francais", "SVT", "Informatique", "Anglais"];

type GroupStatus = "brouillon" | "confirme";

const statusConfig: Record<GroupStatus, { label: string; variant: "secondary" | "default"; icon: React.ElementType }> = {
  brouillon: { label: "Brouillon", variant: "secondary", icon: FileEdit },
  confirme:  { label: "Confirme",  variant: "default",   icon: CheckCircle2 },
};

const FILTER_TABS = [
  { key: "all",       label: "Tous" },
  { key: "brouillon", label: "Brouillons" },
  { key: "confirme",  label: "Confirmes" },
] as const;

type FilterKey = typeof FILTER_TABS[number]["key"];

interface GroupCardProps {
  group: {
    id: string;
    name: string;
    niveau: string;
    matiere: string;
    status: GroupStatus;
    students: GroupStudent[];
  };
  onSubmit: (id: string) => void;
  onEdit: (group: GroupCardProps["group"]) => void;
  onDelete: (id: string) => void;
}

function GroupCard({ group, onSubmit, onEdit, onDelete }: GroupCardProps) {
  const [expanded, setExpanded] = useState(false);
  const cfg = statusConfig[group.status];
  const StatusIcon = cfg.icon;

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base leading-snug">{group.name}</CardTitle>
          <Badge variant={cfg.variant} className="shrink-0 flex items-center gap-1">
            <StatusIcon className="w-3 h-3" />
            {cfg.label}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground mt-1">
          <span>Niveau : {group.niveau}</span>
          <span>Matiere : {group.matiere}</span>
          <span>{group.students.length} eleve{group.students.length !== 1 ? "s" : ""}</span>
        </div>

        <div className="flex gap-2 mt-3 flex-wrap">
          <Button
            variant="ghost" size="sm"
            onClick={() => setExpanded((v) => !v)}
            className="text-muted-foreground"
          >
            <Users className="w-3.5 h-3.5 mr-1.5" />
            Eleves
            {expanded ? <ChevronUp className="w-3.5 h-3.5 ml-1" /> : <ChevronDown className="w-3.5 h-3.5 ml-1" />}
          </Button>

          <div className="flex gap-2 ml-auto">
            <Button size="sm" variant="outline" onClick={() => onEdit(group)}>
              <Pencil className="w-3.5 h-3.5 mr-1" /> Modifier
            </Button>
            <Button size="sm" variant="outline" className="text-red-600 border-red-200 hover:bg-red-50" onClick={() => onDelete(group.id)}>
              <Trash2 className="w-3.5 h-3.5 mr-1" /> Supprimer
            </Button>
            {group.status === "brouillon" && (
              <Button size="sm" onClick={() => onSubmit(group.id)}>
                <Send className="w-3.5 h-3.5 mr-1.5" /> Envoyer
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="pt-0">
          <div className="space-y-2">
            {group.students.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-3">Aucun eleve dans ce groupe</p>
            ) : (
              group.students.map((s) => (
                <div key={s.id} className="flex items-center justify-between py-1.5 border-b last:border-0">
                  <div>
                    <p className="text-sm font-medium">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.email}</p>
                  </div>
                  {s.niveau && <Badge variant="outline" className="text-xs">{s.niveau}</Badge>}
                </div>
              ))
            )}
          </div>
        </CardContent>
      )}
    </Card>
  );
}

interface GroupDialogProps {
  open: boolean;
  mode: "create" | "edit";
  initial?: { id: string; name: string; niveau: string; matiere: string; students: GroupStudent[] };
  onClose: () => void;
  onSave: (name: string, niveau: string, matiere: string, students: GroupStudent[]) => void;
}

function GroupDialog({ open, mode, initial, onClose, onSave }: GroupDialogProps) {
  const [name, setName]         = useState("");
  const [niveau, setNiveau]     = useState("");
  const [matiere, setMatiere]   = useState("");
  const [search, setSearch]     = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [errors, setErrors]     = useState<Record<string, string>>({});
  const [allStudents, setAllStudents] = useState<{ id: string; name: string; email: string }[]>([]);

  useEffect(() => {
    if (open) {
      studentsService.getAll().then(setAllStudents).catch(console.error);
      if (mode === "edit" && initial) {
        setName(initial.name);
        setNiveau(initial.niveau);
        setMatiere(initial.matiere);
        setSelected(initial.students.map((s) => s.id));
      } else {
        setName(""); setNiveau(""); setMatiere(""); setSelected([]);
      }
      setSearch(""); setErrors({});
    }
  }, [open, mode, initial]);

  const filtered = allStudents.filter(
    (s) => s.name.toLowerCase().includes(search.toLowerCase()) || s.email.toLowerCase().includes(search.toLowerCase())
  );

  const allFilteredSelected = filtered.length > 0 && filtered.every((s) => selected.includes(s.id));

  const toggleAll = () => {
    if (allFilteredSelected) {
      setSelected((prev) => prev.filter((id) => !filtered.some((s) => s.id === id)));
    } else {
      setSelected((prev) => Array.from(new Set([...prev, ...filtered.map((s) => s.id)])));
    }
  };

  const toggleStudent = (id: string) => {
    setSelected((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = "Obligatoire";
    if (!niveau) errs.niveau = "Obligatoire";
    if (!matiere) errs.matiere = "Obligatoire";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    const selectedStudents = allStudents.filter((s) => selected.includes(s.id));
    onSave(name, niveau, matiere, selectedStudents);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "Creer un nouveau groupe" : "Modifier le groupe"}</DialogTitle>
          <DialogDescription>
            {mode === "create" ? "Definissez les informations et selectionnez les eleves." : "Modifiez les informations du groupe."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="group-name">Nom du groupe</Label>
            <Input
              id="group-name" placeholder="Ex : Maths - 9eme A"
              value={name}
              onChange={(e) => { setName(e.target.value); setErrors((p) => ({ ...p, name: "" })); }}
              className={errors.name ? "border-destructive" : ""}
            />
            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Niveau</Label>
              <Select value={niveau} onValueChange={(v) => { setNiveau(v); setErrors((p) => ({ ...p, niveau: "" })); }}>
                <SelectTrigger className={errors.niveau ? "border-destructive" : ""}><SelectValue placeholder="Choisir" /></SelectTrigger>
                <SelectContent>{NIVEAUX.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent>
              </Select>
              {errors.niveau && <p className="text-xs text-destructive">{errors.niveau}</p>}
            </div>
            <div className="space-y-1.5">
              <Label>Matiere</Label>
              <Select value={matiere} onValueChange={(v) => { setMatiere(v); setErrors((p) => ({ ...p, matiere: "" })); }}>
                <SelectTrigger className={errors.matiere ? "border-destructive" : ""}><SelectValue placeholder="Choisir" /></SelectTrigger>
                <SelectContent>{MATIERES.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
              </Select>
              {errors.matiere && <p className="text-xs text-destructive">{errors.matiere}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Eleves ({selected.length} selectionne{selected.length !== 1 ? "s" : ""})</Label>
              <button type="button" className="text-xs text-primary hover:underline" onClick={toggleAll}>
                {allFilteredSelected ? "Tout deselectionner" : "Tout selectionner"}
              </button>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <Input placeholder="Rechercher un eleve..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-8 text-sm" />
            </div>
            <div className="max-h-44 overflow-y-auto rounded-md border divide-y">
              {filtered.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">Aucun resultat</p>
              ) : (
                filtered.map((s) => (
                  <label key={s.id} className="flex items-center gap-3 px-3 py-2.5 hover:bg-muted/50 cursor-pointer">
                    <Checkbox checked={selected.includes(s.id)} onCheckedChange={() => toggleStudent(s.id)} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{s.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{s.email}</p>
                    </div>
                  </label>
                ))
              )}
            </div>
          </div>

          <div className="flex gap-3 pt-1">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Annuler</Button>
            <Button type="button" className="flex-1" onClick={handleSave}>
              {mode === "create" ? <><Plus className="w-4 h-4 mr-1.5" /> Creer le groupe</> : "Enregistrer"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function TeacherGroups() {
  const { groups, createGroup, updateGroup, submitGroup, deleteGroup } = useGroups();
  const { user } = useAuth();
  const { toast } = useToast();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<"create" | "edit">("create");
  const [editingGroup, setEditingGroup] = useState<{ id: string; name: string; niveau: string; matiere: string; students: GroupStudent[] } | undefined>();

  const [activeFilter, setActiveFilter] = useState<FilterKey>("all");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const myGroups = groups.filter((g) => g.teacherId === user?.id);
  const filtered = activeFilter === "all" ? myGroups : myGroups.filter((g) => g.status === activeFilter);

  const handleCreate = (name: string, niveau: string, matiere: string, students: GroupStudent[]) => {
    createGroup(name, niveau, matiere, students);
    toast({ title: "Groupe cree", description: `"${name}" a ete enregistre comme brouillon.` });
  };

  const handleEdit = (group: { id: string; name: string; niveau: string; matiere: string; students: GroupStudent[] }) => {
    setEditingGroup(group);
    setDialogMode("edit");
    setDialogOpen(true);
  };

  const handleUpdate = (name: string, niveau: string, matiere: string, students: GroupStudent[]) => {
    if (!editingGroup) return;
    updateGroup(editingGroup.id, { name, niveau, matiere, students });
    toast({ title: "Groupe modifie", description: `"${name}" a ete mis a jour.` });
  };

  const handleSubmit = (id: string) => {
    submitGroup(id);
    toast({ title: "Groupe confirme", description: "Le groupe a ete envoye et est maintenant confirme." });
  };

  const handleDeleteConfirm = () => {
    if (!deleteId) return;
    deleteGroup(deleteId);
    toast({ title: "Groupe supprime" });
    setDeleteId(null);
  };

  const openCreate = () => {
    setEditingGroup(undefined);
    setDialogMode("create");
    setDialogOpen(true);
  };

  const groupToDelete = deleteId ? myGroups.find((g) => g.id === deleteId) : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Mes groupes</h1>
          <p className="text-muted-foreground text-sm">{myGroups.length} groupe{myGroups.length !== 1 ? "s" : ""}</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4 mr-2" /> Creer un groupe
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTER_TABS.map((tab) => {
          const count = tab.key === "all" ? myGroups.length : myGroups.filter((g) => g.status === tab.key).length;
          return (
            <Button key={tab.key} variant={activeFilter === tab.key ? "default" : "outline"} size="sm" onClick={() => setActiveFilter(tab.key)}>
              {tab.label}
              <Badge variant={activeFilter === tab.key ? "secondary" : "outline"} className="ml-1.5 text-xs px-1.5">{count}</Badge>
            </Button>
          );
        })}
      </div>

      <div className="space-y-4">
        {filtered.length === 0 ? (
          <Card className="border-0 shadow-sm">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <Users className="w-10 h-10 text-muted-foreground mb-3" />
              <p className="text-muted-foreground">Aucun groupe dans cette categorie</p>
            </CardContent>
          </Card>
        ) : (
          filtered.map((g) => (
            <GroupCard key={g.id} group={g} onSubmit={handleSubmit} onEdit={handleEdit} onDelete={setDeleteId} />
          ))
        )}
      </div>

      <GroupDialog
        open={dialogOpen}
        mode={dialogMode}
        initial={editingGroup}
        onClose={() => setDialogOpen(false)}
        onSave={dialogMode === "create" ? handleCreate : handleUpdate}
      />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer le groupe ?</AlertDialogTitle>
            <AlertDialogDescription>
              {groupToDelete?.status === "confirme"
                ? `Le groupe "${groupToDelete.name}" est confirme. Les reservations actives seront aussi annulees. Cette action est irreversible.`
                : `Le groupe "${groupToDelete?.name}" sera definitivement supprime. Cette action est irreversible.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm} className="bg-red-600 hover:bg-red-700">
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}