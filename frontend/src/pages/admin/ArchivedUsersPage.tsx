import { useState } from "react";
import { Search, RotateCcw, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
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
import { useUsers } from "@/hooks/useUsers";
import type { ManagedUser } from "@/hooks/useUsers";

// ─── Role badge helper ────────────────────────────────────────────────────────

function RoleBadge({ role }: { role: ManagedUser["role"] | "admin" }) {
  if (role === "admin")
    return <Badge className="bg-purple-100 text-purple-700 border-purple-200 hover:bg-purple-100">Admin</Badge>;
  if (role === "teacher")
    return <Badge className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100">Enseignant</Badge>;
  return <Badge className="bg-green-100 text-green-700 border-green-200 hover:bg-green-100">Élève</Badge>;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function ArchivedUsersPage() {
  const { users, restoreUser } = useUsers();
  const navigate               = useNavigate();
  const [search, setSearch]       = useState("");
  const [toRestore, setToRestore] = useState<ManagedUser | null>(null);

  const archivedUsers = users.filter((u) => u.status === "archive");

  const filtered = archivedUsers.filter(
    (u) =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleRestore = (id: string) => {
    restoreUser(id);
    setToRestore(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Utilisateurs archivés</h1>
          <p className="text-muted-foreground text-sm">
            {archivedUsers.length} utilisateur{archivedUsers.length !== 1 ? "s" : ""} archivé{archivedUsers.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => navigate("/admin/users")}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour aux actifs
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Rechercher un utilisateur archivé..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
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
                <TableHead>Inscription</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                    Aucun utilisateur archivé
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((u) => (
                  <TableRow key={u.id} className="opacity-75">
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground font-bold text-xs shrink-0">
                          {u.name.split(" ").map((n) => n[0]).join("")}
                        </div>
                        <p className="font-medium text-sm">{u.name}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm text-muted-foreground">{u.email}</p>
                    </TableCell>
                    <TableCell>
                      <RoleBadge role={u.role} />
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-muted-foreground">{u.createdAt}</span>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setToRestore(u)}
                        className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                      >
                        <RotateCcw className="w-4 h-4 mr-1.5" />
                        Restaurer
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Restore confirmation */}
      <AlertDialog open={!!toRestore} onOpenChange={() => setToRestore(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restaurer l'utilisateur</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir restaurer <strong>{toRestore?.name}</strong> ?
              L'utilisateur pourra à nouveau se connecter à la plateforme.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => toRestore && handleRestore(toRestore.id)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <RotateCcw className="w-4 h-4 mr-1.5" />
              Restaurer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

