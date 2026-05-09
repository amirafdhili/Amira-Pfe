import {
  LayoutDashboard, Users, BookOpen, Calendar, ClipboardList,
  GraduationCap, BarChart3, Lightbulb, LogOut, Archive,
  Brain, CheckSquare, Lock,
} from "lucide-react";
import { NavLink } from "@/components/layout/NavLink";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth, UserRole } from "@/hooks/useAuth";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  SidebarFooter, useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useStudentCourses } from "@/hooks/useStudentCourses";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface NavItem {
  title: string;
  url: string;
  icon: React.ElementType;
}

const navByRole: Record<UserRole, { label: string; items: NavItem[] }> = {
  admin: {
    label: "Administration",
    items: [
      { title: "Tableau de bord",       url: "/admin",               icon: LayoutDashboard },
      { title: "Utilisateurs",          url: "/admin/users",         icon: Users           },
      { title: "Archivés",              url: "/admin/archived",      icon: Archive         },
      { title: "Élèves",                url: "/admin/students",      icon: Users           },
      { title: "Enseignants",           url: "/admin/teachers",      icon: BookOpen        },
      { title: "Groupes",               url: "/admin/groups",        icon: GraduationCap   },
      { title: "Calendrier des salles", url: "/admin/calendar",      icon: Calendar        },
      { title: "Présences",             url: "/admin/attendance",    icon: CheckSquare     },
      { title: "Statistiques",          url: "/admin/stats",         icon: BarChart3       },
    ],
  },
  teacher: {
    label: "Espace Enseignant",
    items: [
      { title: "Tableau de bord",       url: "/teacher",              icon: LayoutDashboard },
      { title: "Mes groupes",           url: "/teacher/groups",       icon: GraduationCap   },
      { title: "Calendrier des salles", url: "/teacher/calendar",     icon: Calendar        },
      { title: "Élèves en difficulté",  url: "/teacher/alerts",       icon: Lightbulb       },
      { title: "Présences",             url: "/teacher/attendance",    icon: CheckSquare     },
    ],
  },
  student: {
    label: "Espace Élève",
    items: [
      { title: "Tableau de bord",   url: "/student",                     icon: LayoutDashboard },
      { title: "Mes groupes",       url: "/student/groups",              icon: GraduationCap   },
      { title: "Ma progression",    url: "/student/progress",            icon: BarChart3       },
      { title: "Recommandations",   url: "/student/recommendations",     icon: Lightbulb       },
      { title: "Mes présences",      url: "/student/attendance",          icon: CheckSquare     },
    ],
  },

};

export function AppSidebar() {
  const { user, logout } = useAuth();
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const navigate = useNavigate();
  const { hasCourses } = useStudentCourses();

  if (!user) return null;

  const nav = navByRole[user.role];
  const isActive = (path: string) => location.pathname === path;

  // Routes that require at least one course for students
  const restrictedRoutes = [
    "/student",
    "/student/progress",
    "/student/recommendations",
  ];

  const isRouteRestricted = (url: string) => {
    return user.role === "student" && restrictedRoutes.includes(url) && !hasCourses;
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-sidebar-primary text-sidebar-primary-foreground flex-shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          {!collapsed && <span className="font-bold text-lg text-sidebar-foreground">EduCenter</span>}
        </div>

        <SidebarGroup>
          {!collapsed && <SidebarGroupLabel className="text-sidebar-foreground/60 text-xs uppercase tracking-wider">{nav.label}</SidebarGroupLabel>}
          <SidebarGroupContent>
            <SidebarMenu>
              {nav.items.map((item) => {
                const isRestricted = isRouteRestricted(item.url);
                return (
                  <SidebarMenuItem key={item.url}>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <SidebarMenuButton
                            asChild
                            disabled={isRestricted}
                            className={isRestricted ? "opacity-50 cursor-not-allowed" : ""}
                          >
                            {isRestricted ? (
                              <div className="flex items-center gap-2 cursor-not-allowed">
                                <Lock className="mr-2 h-4 w-4 flex-shrink-0" />
                                {!collapsed && <span>{item.title}</span>}
                              </div>
                            ) : (
                              <NavLink
                                to={item.url}
                                end={item.url === `/${user.role}`}
                                className="hover:bg-sidebar-accent/50"
                                activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                              >
                                <item.icon className="mr-2 h-4 w-4 flex-shrink-0" />
                                {!collapsed && <span>{item.title}</span>}
                              </NavLink>
                            )}
                          </SidebarMenuButton>
                        </TooltipTrigger>
                        {isRestricted && (
                          <TooltipContent side="right">
                            Rejoignez un cours pour accéder
                          </TooltipContent>
                        )}
                      </Tooltip>
                    </TooltipProvider>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-3">
        {!collapsed && (
          <button
            type="button"
            onClick={() => navigate(`/${user.role}/profile`)}
            className="flex items-center gap-3 mb-3 px-1 w-full hover:opacity-80 transition-opacity text-left"
          >
            <Avatar className="h-8 w-8">
              {user.avatar && <AvatarImage src={user.avatar} alt={user.name} />}
              <AvatarFallback className="bg-sidebar-accent text-sidebar-accent-foreground text-xs font-bold">
                {user.name.split(" ").map(n => n[0]).join("")}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-sidebar-foreground truncate">{user.name}</p>
              <p className="text-xs text-sidebar-foreground/60 truncate">{user.email}</p>
            </div>
          </button>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={handleLogout}
          className="w-full justify-start text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
        >
          <LogOut className="h-4 w-4 mr-2" />
          {!collapsed && "Déconnexion"}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}

