import { BookOpen, Clock, Play, CheckCircle2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";

const difficultyColors: Record<number, string> = {
  1: "bg-emerald-500",
  2: "bg-green-500",
  3: "bg-yellow-500",
  4: "bg-orange-500",
  5: "bg-red-500"
};

const difficultyLabels: Record<number, string> = {
  1: "Beginner",
  2: "Elementary",
  3: "Intermediate",
  4: "Advanced",
  5: "Expert"
};

interface Quiz {
  id: string;
  title: string;
  subjectId: string;
  difficultyLevel: number;
  totalQuestions: number;
  timeLimitMinutes?: number;
  status: string;
  attempts: { scorePercentage: number }[];
}

export function QuizCard({ quiz }: { quiz: Quiz }) {
  const navigate = useNavigate();
  const attempts = quiz.attempts || [];
  const hasAttempt = attempts.length > 0;
  const lastAttempt = hasAttempt ? attempts[0] : null;

  return (
    <Card className="p-4 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-3">
        <div>
          <h3 className="font-semibold text-lg">{quiz.title}</h3>
          <p className="text-sm text-muted-foreground">{quiz.subjectId}</p>
        </div>
        <Badge className={`${difficultyColors[quiz.difficultyLevel]} text-white`}>
          {difficultyLabels[quiz.difficultyLevel]}
        </Badge>
      </div>

      <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
        <div className="flex items-center gap-1">
          <BookOpen className="h-4 w-4" />
          {quiz.totalQuestions} questions
        </div>
        {quiz.timeLimitMinutes && (
          <div className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            {quiz.timeLimitMinutes} min
          </div>
        )}
      </div>

      {hasAttempt && lastAttempt && (
        <div className="mb-4 p-2 bg-muted rounded-md">
          <p className="text-sm font-medium">Score: {lastAttempt.scorePercentage}%</p>
        </div>
      )}

      <Button 
        className="w-full" 
        onClick={() => navigate(`/student/quiz/${quiz.id}`)}
        variant={hasAttempt ? "secondary" : "default"}
      >
        {hasAttempt ? (
          <><CheckCircle2 className="h-4 w-4 mr-2" /> View Results</>
        ) : (
          <><Play className="h-4 w-4 mr-2" /> Start Quiz</>
        )}
      </Button>
    </Card>
  );
}