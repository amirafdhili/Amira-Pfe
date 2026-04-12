import { useQuery, useMutation } from "@tanstack/react-query";
import { quizService } from "@/services/quiz.service";
import { useAuth } from "@/hooks/useAuth";
import { QuizCard } from "@/components/shared/QuizCard";
import { ProgressDashboard } from "@/components/shared/ProgressDashboard";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export default function StudentQuizzes() {
  const { user } = useAuth();
  const studentId = user?.id || "";

  const { data: quizzes = [], refetch } = useQuery({
    queryKey: ["studentQuizzes", studentId],
    queryFn: async () => {
      return quizService.listForStudent<any[]>(studentId);
    },
    enabled: !!studentId,
  });

  const generateMutation = useMutation({
    mutationFn: async (subject: string) => {
      return quizService.generate<any>({
        student_id: studentId,
        subject_id: subject,
        num_questions: 5,
      });
    },
    onSuccess: () => refetch()
  });

  return (
    <div className="p-6 space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">My Quizzes</h1>
        <Button onClick={() => generateMutation.mutate("Mathematics")}>
          <Plus className="mr-2 h-4 w-4" /> New Quiz
        </Button>
      </div>

      <ProgressDashboard studentId={studentId} />

      <div>
        <h2 className="text-xl font-semibold mb-4">Available Quizzes</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {quizzes?.map((quiz: any) => (
            <QuizCard key={quiz.id} quiz={quiz} />
          ))}
        </div>
      </div>
    </div>
  );
}
