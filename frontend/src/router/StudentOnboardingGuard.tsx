import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { groupsService } from "@/services/groups.service";
import { useAuth } from "@/hooks/useAuth";

interface StudentOnboardingGuardProps {
  children: React.ReactNode;
}

/**
 * Guard that forces first-time students to join a course before accessing dashboard
 * Redirects to /student/groups if no courses are enrolled
 * 
 * Routes that don't require courses:
 * - /student/groups (join courses)
 * - /student/profile (edit profile)
 * - /student/quiz/* (take quiz)
 */
export default function StudentOnboardingGuard({ children }: StudentOnboardingGuardProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [hasGroups, setHasGroups] = useState(false);

  // Routes that don't require courses to access
  const exemptRoutes = ["/student/groups", "/student/profile", "/student/welcome"];
  const isExemptRoute = exemptRoutes.some((route) => location.pathname.startsWith(route));

  useEffect(() => {
    if (!user || user.role !== "student") {
      setLoading(false);
      return;
    }

    // If on exempt route, skip check
    if (isExemptRoute) {
      setLoading(false);
      setHasGroups(true);
      return;
    }

    // Check if student has any groups
    groupsService
      .getMyGroups()
      .then((groups) => {
        if (groups.length === 0) {
          // No groups → redirect to welcome/onboarding page
          setHasGroups(false);
          navigate("/student/welcome", { replace: true });
        } else {
          // Has groups → allow access
          setHasGroups(true);
        }
      })
      .catch(() => {
        // On error, allow access (don't block)
        setHasGroups(true);
      })
      .finally(() => setLoading(false));
  }, [user, navigate, isExemptRoute]);

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-muted-foreground">Chargement…</div>
      </div>
    );
  }

  // If no groups and not on exempt route, redirect is already happening via useEffect
  // This will return nothing momentarily while redirect happens
  if (!hasGroups && !isExemptRoute) {
    return null;
  }

  // Has groups or on exempt route → render children
  return <>{children}</>;
}

