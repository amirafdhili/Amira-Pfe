import { useRef, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { profileService } from "@/services/profile.service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/useToast";
import { Camera, Save, KeyRound, User as UserIcon } from "lucide-react";
import { NIVEAUX, MATIERES } from "@/config/profile";

const MAX_AVATAR_SIZE_MB = 7;

const ROLE_LABEL: Record<string, string> = {
  admin: "Administrateur",
  teacher: "Enseignant",
  student: "Élève",
};

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");
  const [niveau, setNiveau] = useState(user?.niveau ?? "");
  const [matieres, setMatieres] = useState<string[]>(user?.matieres ?? []);
  const [saving, setSaving] = useState(false);

  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);

  if (!user) {
    return (
      <div className="space-y-6 max-w-2xl">
        <Skeleton className="h-8 w-48" />
        <Card>
          <CardContent className="pt-6 space-y-4">
            <Skeleton className="h-20 w-20 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-64" />
              <Skeleton className="h-4 w-48" />
            </div>
          </CardContent>
        </Card>
        <Card><CardContent className="pt-6"><Skeleton className="h-32 w-full" /></CardContent></Card>
      </div>
    );
  }

  const isAdmin = user.role === "admin";
  const initials = user.name.split(" ").map(n => n[0]).join("").toUpperCase();

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_AVATAR_SIZE_MB * 1024 * 1024) {
      toast({ title: "Image trop grande", description: `Maximum ${MAX_AVATAR_SIZE_MB} Mo.`, variant: "destructive" });
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      try {
        await profileService.updateAvatar(user.id, base64);
        updateProfile({ avatar: base64 });
        toast({ title: "Photo mise à jour" });
      } catch {
        toast({ title: "Erreur", description: "Impossible de mettre à jour la photo.", variant: "destructive" });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveInfo = async () => {
    if (!name.trim() || !email.trim()) {
      toast({ title: "Erreur", description: "Nom et email sont obligatoires.", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const updated = await profileService.updateProfile(user.id, { name, email, phone, bio, niveau, matieres });
      updateProfile(updated);
      toast({ title: "Profil mis à jour", description: "Vos informations ont été sauvegardées." });
    } catch (err) {
      toast({ title: "Erreur", description: (err as Error).message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPwd || !newPwd) {
      toast({ title: "Erreur", description: "Tous les champs sont obligatoires.", variant: "destructive" });
      return;
    }
    if (newPwd !== confirmPwd) {
      toast({ title: "Erreur", description: "Les mots de passe ne correspondent pas.", variant: "destructive" });
      return;
    }
    if (newPwd.length < 6) {
      toast({ title: "Erreur", description: "Le mot de passe doit contenir au moins 6 caractères.", variant: "destructive" });
      return;
    }
    setSavingPwd(true);
    try {
      await profileService.changePassword(user.id, currentPwd, newPwd);
      setCurrentPwd(""); setNewPwd(""); setConfirmPwd("");
      toast({ title: "Mot de passe modifié", description: "Votre mot de passe a été changé avec succès." });
    } catch (err) {
      toast({ title: "Erreur", description: (err as Error).message, variant: "destructive" });
    } finally {
      setSavingPwd(false);
    }
  };

  const toggleMatiere = (m: string) =>
    setMatieres(prev => prev.includes(m) ? prev.filter(x => x !== m) : [...prev, m]);

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-foreground">Mon profil</h1>

      {/* ── Avatar + Identity ──────────────────────────────────────────── */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-5">
            <div className="relative">
              <Avatar className="h-20 w-20">
                {user.avatar && <AvatarImage src={user.avatar} alt={user.name} />}
                <AvatarFallback className="bg-primary text-primary-foreground text-2xl font-bold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-md hover:bg-primary/90 transition-colors"
                title="Changer la photo"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarChange}
              />
            </div>
            <div className="space-y-1">
              <p className="text-lg font-semibold text-foreground">{user.name}</p>
              <p className="text-sm text-muted-foreground">{user.email}</p>
              <div className="flex items-center gap-2">
                <Badge variant="secondary">{ROLE_LABEL[user.role]}</Badge>
                {isAdmin && (
                  <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50">
                    Compte protégé
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Personal info ─────────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <UserIcon className="w-4 h-4" />
            Informations personnelles
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Nom complet</Label>
              <Input value={name} onChange={e => setName(e.target.value)} readOnly={isAdmin} />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input type="email" value={email} onChange={e => setEmail(e.target.value)} readOnly={isAdmin} />
            </div>
            <div className="space-y-1.5">
              <Label>Téléphone</Label>
              <Input
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="+216 XX XXX XXX"
                readOnly={isAdmin}
              />
            </div>
            {user.role === "student" && (
              <div className="space-y-1.5">
                <Label>Niveau</Label>
                <select
                  value={niveau}
                  onChange={e => setNiveau(e.target.value)}
                  className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground"
                >
                  <option value="">Choisir un niveau</option>
                  {NIVEAUX.map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Bio</Label>
            <textarea
              value={bio}
              onChange={e => setBio(e.target.value)}
              rows={3}
              readOnly={isAdmin}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground resize-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"
              placeholder="Quelques mots sur vous..."
            />
          </div>

          {(user.role === "teacher" || user.role === "student") && (
            <div className="space-y-1.5">
              <Label>Matières</Label>
              <div className="flex flex-wrap gap-2">
                {MATIERES.map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => toggleMatiere(m)}
                    className={`px-3 py-1 rounded-full text-sm border transition-colors ${
                      matieres.includes(m)
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-transparent text-foreground border-border hover:border-primary"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!isAdmin && (
            <div className="flex justify-end pt-2">
              <Button onClick={handleSaveInfo} disabled={saving}>
                <Save className="w-4 h-4 mr-2" />
                {saving ? "Sauvegarde..." : "Sauvegarder"}
              </Button>
            </div>
          )}
          {isAdmin && (
            <p className="text-xs text-amber-600 mt-2 italic text-right">
              Ce compte administrateur est protégé. Les modifications sont désactivées pour des raisons de sécurité.
            </p>
          )}
        </CardContent>
      </Card>

      {/* ── Change password ───────────────────────────────────────────── */}
      {!isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <KeyRound className="w-4 h-4" />
              Changer le mot de passe
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Mot de passe actuel</Label>
              <Input
                type="password"
                value={currentPwd}
                onChange={e => setCurrentPwd(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Nouveau mot de passe</Label>
                <Input
                  type="password"
                  value={newPwd}
                  onChange={e => setNewPwd(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Confirmer</Label>
                <Input
                  type="password"
                  value={confirmPwd}
                  onChange={e => setConfirmPwd(e.target.value)}
                />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <Button variant="outline" onClick={handleChangePassword} disabled={savingPwd}>
                <KeyRound className="w-4 h-4 mr-2" />
                {savingPwd ? "Modification..." : "Modifier le mot de passe"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

