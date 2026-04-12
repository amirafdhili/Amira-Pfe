import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { quizService } from "@/services/quiz.service";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, ArrowUp, ArrowDown, Minus, RefreshCw } from "lucide-react";

interface QuestionResult {
  questionId: string;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  explanation: string;
  topic: string;
}

interface QuizResults {
  score: number;
  correct: number;
  total: number;
  passed: boolean;
  levelBefore: number;
  levelAfter: number;
  questionResults: QuestionResult[];
  aiFeedback: string;
}

export default function QuizResults() {
  const { quizId } = useParams<{ quizId: string }>();
  const navigate = useNavigate();

  const { data: results } = useQuery<QuizResults>({
    queryKey: ["quizResults", quizId],
    queryFn: async () => {
      return quizService.getQuiz<QuizResults>(quizId!);
    }
  });

  if (!results) return <div>Loading...</div>;

  const levelChange = results.levelAfter - results.levelBefore;

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-3xl mx-auto">
        <Card className="p-6 mb-6 text-center">
          <div className="relative w-32 h-32 mx-auto mb-4">
            <svg className="w-32 h-32 transform -rotate-90">
              <circle cx="64" cy="64" r="56" fill="none" stroke="hsl(var(--muted))" strokeWidth="8" />
              <circle 
                cx="64" cy="64" r="56" 
                fill="none" 
                stroke={results.passed ? "hsl(var(--primary))" : "hsl(var(--destructive))"} 
                strokeWidth="8"
                strokeDasharray={`${(results.score / 100) * 352} 352`}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-3xl font-bold">{results.score}%</span>
            </div>
          </div>

          <h1 className="text-2xl font-bold mb-2">{results.correct} / {results.total} Correct</h1>
          
          <div className="flex items-center justify-center gap-2 mb-4">
            <Badge variant="outline">Level {results.levelBefore}</Badge>
            {levelChange > 0 && <ArrowUp className="h-5 w-5 text-emerald-500" />}
            {levelChange < 0 && <ArrowDown className="h-5 w-5 text-red-500" />}
            {levelChange === 0 && <Minus className="h-5 w-5 text-yellow-500" />}
            <Badge variant="outline">Level {results.levelAfter}</Badge>
          </div>

          <p className="text-muted-foreground mb-6 max-w-md mx-auto">{results.aiFeedback}</p>

          <Button onClick={() => navigate("/student/quizzes")}>
            <RefreshCw className="mr-2 h-4 w-4" /> Try Another Quiz
          </Button>
        </Card>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Question Breakdown</h2>
          
          {results.questionResults.map((q, idx) => (
            <Card key={idx} className={`p-4 ${q.isCorrect ? "border-l-4 border-l-emerald-500" : "border-l-4 border-l-red-500"}`}>
              <div className="flex items-start justify-between mb-2">
                <p className="font-medium flex items-center gap-2">
                  {q.isCorrect ? <CheckCircle2 className="h-5 w-5 text-emerald-500" /> : <XCircle className="h-5 w-5 text-red-500" />}
                  Question {idx + 1}
                </p>
                <Badge variant="secondary">{q.topic}</Badge>
              </div>
              
              {!q.isCorrect && (
                <>
                  <p className="text-sm text-red-500">Your answer: {q.userAnswer || "No answer"}</p>
                  <p className="text-sm text-emerald-600">Correct answer: {q.correctAnswer}</p>
                </>
              )}
              
              {q.explanation && (
                <p className="text-sm text-muted-foreground mt-2">{q.explanation}</p>
              )}
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}