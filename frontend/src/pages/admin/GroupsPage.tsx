import { useState, useEffect } from "react";
import { Search, Eye, Users, FileEdit, CheckCircle2, Plus, Copy, Check, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useGroups } from "@/hooks/useGroups";
import { groupsService, type AdminCreateGroupPayload } from "@/services/groups.service";
import { teachersService, type TeacherRecord } from "@/services/teachers.service";
import { SELECTION_DATA } from "@/config/selectionData";
import type { GroupStatus } from "@/hooks/useGroups";
import type { Group } from "@/types";

// Flat list of all matieres (deduplicated)
const ALL_MATIERES = [
  ...new Set(Object.values(SELECTION_DATA).flatMap((c) => c.matieres)),
];

const statusConfig: Record<
  GroupStatus,
  { label: string; variant: "default" | "secondary"; icon: React.ElementType }
> = {
  brouillon: { label: "Brouillon", variant: "secondary", icon: FileEdit },
  confirme:  { label: "Confirmé",  variant: "default",   icon: CheckCircle2 },
};

// ─── Copy-code chip ──────────────────────────────────────────────────────────

function CopyCodeChip({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 hover:bg-primary/20 transition-colors text-primary font-mono text-xs font-semibold"
    >
      {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
      {code}
    </button>
  );
}

// ─── Create Group Dialog ─────────────────────────────────────────────────────

interface CreateGroupDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated: (g: Group) => void;
  teachers: TeacherRecord[];
}

function CreateGroupDialog({ open, onClose, onCreated, teachers }: CreateGroupDialogProps) {
  const [form, setForm] = useState<AdminCreateGroupPayload>({ name: "", matiere: "", teacherId: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const set = (field: keyof AdminCreateGroupPayload) => (value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.matiere || !form.teacherId) {
      setError("Veuillez remplir tous les champs obligatoires.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const group = await groupsService.createByAdmin(form);
      onCreated(group);
      setForm({ name: "", matiere: "", teacherId: "" });
      onClose();
    } catch (e: any) {
      setError(e?.message ?? "Erreur lors de la création");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Créer un groupe</DialogTitle>
          <DialogDescription>
            Un code d'accès unique sera généré automatiquement.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label>Nom du groupe <span className="text-destructive">*</span></Label>
            <Input
              placeholder="ex: Maths 3ème A"
              value={form.name}
              onChange={(e) => set("name")(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Matière <span className="text-destructive">*</span></Label>
            <Select value={form.matiere} onValueChange={set("matiere")}>
              <SelectTrigger><SelectValue placeholder="Choisir une matière" /></SelectTrigger>
              <SelectContent>
                {ALL_MATIERES.map((m) => (
                  <SelectItem key={m} value={m}>{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Enseignant assigné <span className="text-destructive">*</span></Label>
            <Select value={form.teacherId} onValueChange={set("teacherId")}>
              <SelectTrigger><SelectValue placeholder="Choisir un enseignant" /></SelectTrigger>
              <SelectContent>
                {teachers.map((t) => (
                  <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>Annuler</Button>
            <Button onClick={handleSubmit} disabled={loading}>
              {loading ? "Création…" : "Créer le groupe"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function GroupsPage() {
  const { groups, deleteGroup, refresh } = useGroups();
  const [teachers, setTeachers] = useState<TeacherRecord[]>([]);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<GroupStatus | "all">("all");
  const [detailGroupId, setDetailGroupId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    teachersService.getAll().then(setTeachers).catch(() => {});
  }, []);

  const filtered = groups.filter((g) => {
    const matchSearch =
      g.name.toLowerCase().includes(search.toLowerCase()) ||
      g.teacherName.toLowerCase().includes(search.toLowerCase()) ||
      g.matiere.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === "all" || g.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const detailGroup = detailGroupId ? groups.find((g) => g.id === detailGroupId) ?? null : null;

  const handleCreated = (_group: Group) => {
    refresh();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Supprimer ce groupe ?")) return;
    setDeletingId(id);
    try {
      await deleteGroup(id);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Groupes</h1>
          <p className="text-muted-foreground text-sm">
            {groups.length} groupe{groups.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)} className="shrink-0">
          <Plus className="w-4 h-4 mr-2" /> Créer un groupe
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Rechercher..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v as typeof filterStatus)}>
          <SelectTrigger className="w-[170px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les statuts</SelectItem>
            <SelectItem value="brouillon">Brouillons</SelectItem>
            <SelectItem value="confirme">Confirmés</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <p className="col-span-full text-center py-10 text-muted-foreground">Aucun groupe trouvé</p>
        ) : (
          filtered.map((g) => {
            const cfg = statusConfig[g.status];
            const StatusIcon = cfg.icon;
            return (
              <Card key={g.id} className="border-0 shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-foreground">{g.name}</p>
                      <p className="text-xs text-muted-foreground">{g.teacherName}</p>
                    </div>
                    <Badge variant={cfg.variant} className="flex items-center gap-1 shrink-0">
                      <StatusIcon className="w-3 h-3" />
                      {cfg.label}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span>{g.matiere}</span>
                    {g.niveau && <span>{g.niveau}</span>}
                    <span className="flex items-center gap-1"><Users className="w-3 h-3" />{g.students.length}</span>
                  </div>
                  {g.code && <CopyCodeChip code={g.code} />}
                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" className="flex-1" onClick={() => setDetailGroupId(g.id)}>
                      <Eye className="w-3.5 h-3.5 mr-1.5" /> Détails
                    </Button>
                    <Button
                      variant="ghost" size="sm"
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      disabled={deletingId === g.id}
                      onClick={() => handleDelete(g.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Detail dialog */}
      <Dialog open={!!detailGroupId} onOpenChange={() => setDetailGroupId(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{detailGroup?.name}</DialogTitle>
            <DialogDescription>
              {detailGroup?.teacherName} · {detailGroup?.matiere}
              {detailGroup?.niveau ? ` · ${detailGroup.niveau}` : ""}
            </DialogDescription>
          </DialogHeader>
          {detailGroup && (
            <div className="space-y-4">
              {detailGroup.code && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Code d'accès :</span>
                  <CopyCodeChip code={detailGroup.code} />
                </div>
              )}
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-medium">
                  {detailGroup.students.length} élève{detailGroup.students.length !== 1 ? "s" : ""}
                </span>
              </div>
              <div className="border rounded-xl divide-y max-h-60 overflow-y-auto">
                {detailGroup.students.length === 0 ? (
                  <p className="text-center py-6 text-sm text-muted-foreground">Aucun élève inscrit</p>
                ) : (
                  detailGroup.students.map((s) => (
                    <div key={s.id} className="flex items-center justify-between px-4 py-3">
                      <div>
                        <p className="text-sm font-medium">{s.name}</p>
                        <p className="text-xs text-muted-foreground">{s.email}</p>
                      </div>
                      {s.niveau && <Badge variant="outline" className="text-xs">{s.niveau}</Badge>}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Create dialog */}
      <CreateGroupDialog
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={handleCreated}
        teachers={teachers}
      />
    </div>
  );
}
