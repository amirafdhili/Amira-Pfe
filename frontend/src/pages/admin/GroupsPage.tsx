import { useState } from "react";
import { Search, Eye, Users, FileEdit, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useGroups } from "@/hooks/useGroups";
import type { GroupStatus } from "@/hooks/useGroups";

const statusConfig: Record<
  GroupStatus,
  { label: string; variant: "default" | "secondary"; icon: React.ElementType }
> = {
  brouillon: { label: "Brouillon", variant: "secondary", icon: FileEdit },
  confirme:  { label: "Confirme",  variant: "default",   icon: CheckCircle2 },
};

export default function GroupsPage() {
  const { groups } = useGroups();

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<GroupStatus | "all">("all");
  const [detailGroupId, setDetailGroupId] = useState<string | null>(null);

  const filtered = groups.filter((g) => {
    const matchSearch =
      g.name.toLowerCase().includes(search.toLowerCase()) ||
      g.teacherName.toLowerCase().includes(search.toLowerCase()) ||
      g.matiere.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === "all" || g.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const detailGroup = detailGroupId ? groups.find((g) => g.id === detailGroupId) ?? null : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Groupes des enseignants</h1>
        <p className="text-muted-foreground text-sm">
          {groups.length} groupe{groups.length !== 1 ? "s" : ""} - consultation uniquement
        </p>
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
            <SelectItem value="confirme">Confirmes</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <p className="col-span-full text-center py-10 text-muted-foreground">Aucun groupe trouve</p>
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
                    <span>{g.niveau}</span>
                    <span>{g.students.length} eleve{g.students.length !== 1 ? "s" : ""}</span>
                  </div>
                  <Button variant="ghost" size="sm" className="w-full" onClick={() => setDetailGroupId(g.id)}>
                    <Eye className="w-3.5 h-3.5 mr-1.5" /> Details
                  </Button>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      <Dialog open={!!detailGroupId} onOpenChange={() => setDetailGroupId(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{detailGroup?.name}</DialogTitle>
            <DialogDescription>
              Enseignant : {detailGroup?.teacherName} - {detailGroup?.matiere} / {detailGroup?.niveau}
            </DialogDescription>
          </DialogHeader>
          {detailGroup && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-medium">
                  {detailGroup.students.length} eleve{detailGroup.students.length !== 1 ? "s" : ""}
                </span>
              </div>
              <div className="border rounded-xl divide-y max-h-60 overflow-y-auto">
                {detailGroup.students.map((s) => (
                  <div key={s.id} className="flex items-center justify-between px-4 py-3">
                    <div>
                      <p className="text-sm font-medium">{s.name}</p>
                      <p className="text-xs text-muted-foreground">{s.email}</p>
                    </div>
                    {s.niveau && <Badge variant="outline" className="text-xs">{s.niveau}</Badge>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}