import { useState, useRef } from "react";
import { Camera, Save, Key } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { profileService } from "@/services/profile.service";
import { useToast } from "@/hooks/useToast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function ProfileSettings() {
  const { user, updateProfile } = useAuth();
  const { toast } = useToast();

  // ── Name ──────────────────────────────────────────────────────────────────
  const [name, setName] = useState(user?.name ?? "");
  const [savingName, setSavingName] = useState(false);

  // ── Password ──────────────────────────────────────────────────────────────
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  // ── Photo ─────────────────────────────────────────────────────────────────
  const [avatarSrc, setAvatarSrc] = useState<string | undefined>(user?.avatar ?? undefined);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const initials = (user?.name ?? "U")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleSaveName = async () => {
    if (!user?.id || !name.trim()) return;
    setSavingName(true);
    try {
      const updated = await profileService.updateProfile(user.id, { name: name.trim() });
      updateProfile({ name: updated.name });
      toast({ title: "Nom mis à jour", description: "Votre nom a été modifié avec succès." });
    } catch (err: unknown) {
      toast({
        title: "Erreur",
        description: err instanceof Error ? err.message : "Impossible de mettre à jour le nom",
        variant: "destructive",
      });
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePassword = async () => {
    if (!user?.id) return;
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast({ title: "Champs requis", description: "Veuillez remplir tous les champs.", variant: "destructive" });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: "Mots de passe différents", description: "Le nouveau mot de passe et sa confirmation ne correspondent pas.", variant: "destructive" });
      return;
    }
    if (newPassword.length < 6) {
      toast({ title: "Mot de passe trop court", description: "Le mot de passe doit contenir au moins 6 caractères.", variant: "destructive" });
      return;
    }
    setSavingPassword(true);
    try {
      await profileService.changePassword(user.id, currentPassword, newPassword);
      toast({ title: "Mot de passe modifié", description: "Votre mot de passe a été changé avec succès." });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      toast({
        title: "Erreur",
        description: err instanceof Error ? err.message : "Impossible de changer le mot de passe",
        variant: "destructive",
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user?.id) return;
    setUploadingPhoto(true);
    try {
      const result = await profileService.uploadAvatarFile(user.id, file);
      setAvatarSrc(result.avatar);
      updateProfile({ avatar: result.avatar });
      toast({ title: "Photo mise à jour", description: "Votre photo de profil a été enregistrée." });
    } catch (err: unknown) {
      toast({
        title: "Erreur",
        description: err instanceof Error ? err.message : "Impossible de télécharger la photo",
        variant: "destructive",
      });
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Mon Profil</h1>
        <p className="text-muted-foreground text-sm">Gérez vos informations personnelles</p>
      </div>

      {/* Photo de profil */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Camera className="w-4 h-4 text-violet-600" />
            Photo de profil
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center gap-5">
          <Avatar className="h-20 w-20 shrink-0">
            {avatarSrc && <AvatarImage src={avatarSrc} alt={user?.name} />}
            <AvatarFallback className="bg-violet-100 text-violet-700 text-xl font-bold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingPhoto}
            >
              <Camera className="w-4 h-4 mr-1.5" />
              {uploadingPhoto ? "Envoi en cours..." : "Changer la photo"}
            </Button>
            <p className="text-xs text-muted-foreground">JPG, PNG ou GIF</p>
          </div>
        </CardContent>
      </Card>

      {/* Nom complet */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Save className="w-4 h-4 text-violet-600" />
            Nom complet
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label htmlFor="profile-name">Nom</Label>
            <Input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1"
              placeholder="Votre nom complet"
            />
          </div>
          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={handleSaveName}
              disabled={savingName || !name.trim()}
              className="bg-violet-600 hover:bg-violet-700"
            >
              {savingName ? "Enregistrement..." : "Enregistrer"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Changer le mot de passe */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Key className="w-4 h-4 text-violet-600" />
            Changer le mot de passe
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label htmlFor="current-password">Mot de passe actuel</Label>
            <Input
              id="current-password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1"
              autoComplete="current-password"
            />
          </div>
          <div>
            <Label htmlFor="new-password">Nouveau mot de passe</Label>
            <Input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1"
              autoComplete="new-password"
            />
          </div>
          <div>
            <Label htmlFor="confirm-password">Confirmer le nouveau mot de passe</Label>
            <Input
              id="confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1"
              autoComplete="new-password"
            />
          </div>
          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={handleChangePassword}
              disabled={savingPassword}
              className="bg-violet-600 hover:bg-violet-700"
            >
              {savingPassword ? "Modification..." : "Changer le mot de passe"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
