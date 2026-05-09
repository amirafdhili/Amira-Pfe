import { Bell, Check } from "lucide-react";
import { useNotifications } from "@/hooks/useNotifications";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { teachersService } from "@/services/teachers.service";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

export function NotificationBell() {
  const { notifications, markAsRead, markAllAsRead, unreadCount } = useNotifications();
  const { user } = useAuth();
  const { toast } = useToast();

  if (!user) return null;

  const userNotifications = notifications.filter(
    (n) => n.targetRoles.includes(user.role) || n.targetUserId === user.id
  );
  const userUnread = userNotifications.filter((n) => !n.read).length;

  const typeStyles: Record<string, string> = {
    info: "bg-primary/10 text-primary",
    success: "bg-emerald-500/10 text-emerald-600",
    warning: "bg-amber-500/10 text-amber-600",
    error: "bg-destructive/10 text-destructive",
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {userUnread > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
              {userUnread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="flex items-center justify-between p-3 border-b">
          <h4 className="text-sm font-semibold">Notifications</h4>
          {userUnread > 0 && (
            <Button variant="ghost" size="sm" className="text-xs h-7" onClick={markAllAsRead}>
              <Check className="h-3 w-3 mr-1" />
              Tout marquer lu
            </Button>
          )}
        </div>
        <ScrollArea className="max-h-80">
          {userNotifications.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">Aucune notification</p>
          ) : (
            <div className="divide-y">
              {userNotifications.map((n) => {
                // Archived teacher login attempt: show Restore / Ignore action buttons
                const isArchivedAlert = user.role === "admin" && n.type === "warning" && !!n.targetUserId;
                return isArchivedAlert ? (
                  <div
                    key={n.id}
                    className={`w-full text-left p-3 ${!n.read ? "bg-primary/5" : ""}`}
                  >
                    <div className="flex items-start gap-2">
                      <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${!n.read ? "bg-primary" : "bg-transparent"}`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium truncate">{n.title}</p>
                          <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${typeStyles[n.type]}`}>!</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.message}</p>
                        <p className="text-[10px] text-muted-foreground/60 mt-1">
                          {new Date(n.createdAt).toLocaleDateString("fr-FR")} {new Date(n.createdAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                        </p>
                        {!n.read && (
                          <div className="flex gap-2 mt-2">
                            <button
                              className="text-xs px-2.5 py-1 rounded-md bg-green-600 text-white hover:bg-green-700 transition-colors"
                              onClick={async () => {
                                try {
                                  await teachersService.restore(n.targetUserId!);
                                  markAsRead(n.id);
                                  toast({ title: "Enseignant restauré", description: "Le compte est maintenant actif." });
                                } catch {
                                  toast({ title: "Erreur", description: "Restauration échouée.", variant: "destructive" });
                                }
                              }}
                            >
                              Restaurer maintenant
                            </button>
                            <button
                              className="text-xs px-2.5 py-1 rounded-md border hover:bg-muted transition-colors"
                              onClick={() => markAsRead(n.id)}
                            >
                              Ignorer
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                <button
                  key={n.id}
                  className={`w-full text-left p-3 hover:bg-muted/50 transition-colors ${!n.read ? "bg-primary/5" : ""}`}
                  onClick={() => markAsRead(n.id)}
                >
                  <div className="flex items-start gap-2">
                    <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${!n.read ? "bg-primary" : "bg-transparent"}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium truncate">{n.title}</p>
                        <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${typeStyles[n.type]}`}>
                          {n.type === "info" ? "Info" : n.type === "success" ? "OK" : n.type === "warning" ? "!" : "×"}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.message}</p>
                      <p className="text-[10px] text-muted-foreground/60 mt-1">
                       {new Date(n.createdAt).toLocaleDateString("fr-FR")} {new Date(n.createdAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                  </div>
                </button>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}

