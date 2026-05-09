import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  FileEdit, CheckCircle2, Users, ChevronDown, ChevronUp,
  Trash2, Pencil, Copy, Check, X, BookOpen,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/useToast";
import { useGroups } from "@/hooks/useGroups";
import { useAuth } from "@/hooks/useAuth";
import { groupsService } from "@/services/groups.service";
import type { GroupStudent } from "@/types";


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
    code?: string;
    students: GroupStudent[];
  };
  onEdit: (group: GroupCardProps["group"]) => void;
  onDelete: (id: string) => void;
  onRemoveStudent: (groupId: string, studentId: string, studentName: string) => void;
}

function CopyCodeChip({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(code).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        });
      }}
      className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 hover:bg-primary/20 transition-colors text-primary font-mono text-xs font-semibold"
    >
      {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
      {code}
    </button>
  );
}

function GroupCard({ group, onEdit, onDelete, onRemoveStudent }: GroupCardProps) {
  const [expanded, setExpanded] = useState(false);
  const navigate = useNavigate();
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

        {group.code && (
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs text-muted-foreground">Code :</span>
            <CopyCodeChip code={group.code} />
          </div>
        )}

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
            <Button size="sm" variant="secondary" onClick={() => navigate(`/teacher/cours/${group.id}`)}>
              <BookOpen className="w-3.5 h-3.5 mr-1" /> Cours
            </Button>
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
                  <div className="flex items-center gap-2">
                    {s.niveau && <Badge variant="outline" className="text-xs">{s.niveau}</Badge>}
                    <button
                      onClick={() => onRemoveStudent(group.id, s.id, s.name)}
                      className="p-1 rounded hover:bg-red-50 text-red-500 hover:text-red-700 transition-colors"
                      title="Retirer l'élève"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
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
  initial?: { id: string; name: string; niveau: string; matiere: string; students: GroupStudent[] };
  onClose: () => void;
  onSave: (name: string) => void;
}

function GroupDialog({ open, initial, onClose, onSave }: GroupDialogProps) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open && initial) {
      setName(initial.name);
      setError("");
    }
  }, [open, initial]);

  const handleSave = () => {
    if (!name.trim()) { setError("Obligatoire"); return; }
    onSave(name.trim());
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Modifier le groupe</DialogTitle>
          <DialogDescription>Modifiez le nom du groupe.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="group-name">Nom du groupe</Label>
            <Input
              id="group-name"
              placeholder="Ex : Maths - 9ème A"
              value={name}
              onChange={(e) => { setName(e.target.value); setError(""); }}
              className={error ? "border-destructive" : ""}
              autoFocus
            />
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>
          <div className="flex gap-3 pt-1">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Annuler</Button>
            <Button type="button" className="flex-1" onClick={handleSave}>Enregistrer</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function TeacherGroups() {
  const { groups, updateGroup, deleteGroup, refresh } = useGroups();
  const { user } = useAuth();
  const { toast } = useToast();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<{ id: string; name: string; niveau: string; matiere: string; students: GroupStudent[] } | undefined>();

  const [activeFilter, setActiveFilter] = useState<FilterKey>("all");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<{ groupId: string; studentId: string; studentName: string } | null>(null);

  const myGroups = groups.filter((g) => g.teacherId === user?.id);
  const filtered = activeFilter === "all" ? myGroups : myGroups.filter((g) => g.status === activeFilter);

  const handleEdit = (group: { id: string; name: string; niveau: string; matiere: string; students: GroupStudent[] }) => {
    setEditingGroup(group);
    setDialogOpen(true);
  };

  const handleUpdate = (name: string) => {
    if (!editingGroup) return;
    updateGroup(editingGroup.id, { name, niveau: editingGroup.niveau, matiere: editingGroup.matiere, students: editingGroup.students });
    toast({ title: "Groupe modifié", description: `"${name}" a été mis à jour.` });
  };

  const handleRemoveStudent = async () => {
    if (!removeTarget) return;
    try {
      await groupsService.removeStudent(removeTarget.groupId, removeTarget.studentId);
      toast({ title: "Élève retiré", description: `${removeTarget.studentName} a été retiré du groupe.` });
      setRemoveTarget(null);
      refresh();
    } catch {
      toast({ title: "Erreur", description: "Impossible de retirer l'élève.", variant: "destructive" });
    }
  };

  const handleDeleteConfirm = () => {
    if (!deleteId) return;
    deleteGroup(deleteId);
    toast({ title: "Groupe supprimé" });
    setDeleteId(null);
  };

  const groupToDelete = deleteId ? myGroups.find((g) => g.id === deleteId) : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Mes groupes</h1>
          <p className="text-muted-foreground text-sm">{myGroups.length} groupe{myGroups.length !== 1 ? "s" : ""}</p>
        </div>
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
            <GroupCard key={g.id} group={g} onEdit={handleEdit} onDelete={setDeleteId} onRemoveStudent={(gId, sId, sName) => setRemoveTarget({ groupId: gId, studentId: sId, studentName: sName })} />
          ))
        )}
      </div>

      <GroupDialog
        open={dialogOpen}
        initial={editingGroup}
        onClose={() => setDialogOpen(false)}
        onSave={handleUpdate}
      />

      <AlertDialog open={!!removeTarget} onOpenChange={() => setRemoveTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Retirer l'élève ?</AlertDialogTitle>
            <AlertDialogDescription>
              {removeTarget?.studentName} sera retiré(e) du groupe. Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleRemoveStudent} className="bg-red-600 hover:bg-red-700">
              Retirer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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
