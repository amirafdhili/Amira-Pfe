import { useEffect, useState } from "react";
import { groupsService } from "@/services/groups.service";

export function useStudentCourses() {
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasCourses, setHasCourses] = useState(false);

  useEffect(() => {
    groupsService
      .getMyGroups()
      .then((groups) => {
        setCourses(groups);
        setHasCourses(groups.length > 0);
      })
      .catch(() => {
        setHasCourses(false);
      })
      .finally(() => setLoading(false));
  }, []);

  return { courses, loading, hasCourses };
}
