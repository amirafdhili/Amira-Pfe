import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { quizService } from "@/services/quiz.service";
import { useAuth } from "@/hooks/useAuth";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Clock, ChevronRight, Send } from "lucide-react";

interface Question {
  id: string;
  questionText: string;
  questionType: "mcq" | "true_false" | "short_answer";
  options?: string[];
  orderIndex: number;
}

interface Quiz {
  id: string;
  title: string;
  subjectId: string;
  totalQuestions: number;
  timeLimitMinutes?: number;
  questions: Question[];
}

export default function QuizTaker() {
  const { quizId } = useParams<{ quizId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeElapsed, setTimeElapsed] = useState(0);

  const { data: quiz } = useQuery<Quiz>({
    queryKey: ["quiz", quizId],
    queryFn: async () => {
      return quizService.getQuiz<Quiz>(quizId!);
    }
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      return quizService.submitQuiz<any>(quizId!, {
        student_id: user?.id,
        answers,
        time_taken: timeElapsed,
      });
    },
    onSuccess: () => {
      navigate(`/student/quiz/${quizId}/results`);
    }
  });

  useEffect(() => {
    const timer = setInterval(() => setTimeElapsed(t => t + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!quiz) return <div>Loading...</div>;

  const question = quiz.questions[currentQuestion];
  const progress = ((currentQuestion + 1) / quiz.totalQuestions) * 100;
  const timeRemaining = quiz.timeLimitMinutes ? quiz.timeLimitMinutes * 60 - timeElapsed : null;

  const handleAnswer = (value: string) => {
    setAnswers(prev => ({ ...prev, [question.id]: value }));
  };

  const nextQuestion = () => {
    if (currentQuestion < quiz.totalQuestions - 1) {
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-3xl mx-auto">
        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <h1 className="text-xl font-semibold">{quiz.title}</h1>
            {timeRemaining && (
              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4" />
                {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, "0")}
              </div>
            )}
          </div>
          <Progress value={progress} className="h-2" />
          <p className="text-sm text-muted-foreground mt-1">Question {currentQuestion + 1} of {quiz.totalQuestions}</p>
        </div>

        <Card className="p-6 mb-6">
          <h2 className="text-lg font-medium mb-6">{question.questionText}</h2>

          {question.questionType === "mcq" && (
            <RadioGroup value={answers[question.id] || ""} onValueChange={handleAnswer} className="space-y-3">
              {question.options?.map((option, idx) => (
                <div key={idx} className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-accent cursor-pointer">
                  <RadioGroupItem value={option} id={`option-${idx}`} />
                  <Label htmlFor={`option-${idx}`} className="flex-1 cursor-pointer">{option}</Label>
                </div>
              ))}
            </RadioGroup>
          )}

          {question.questionType === "true_false" && (
            <RadioGroup value={answers[question.id] || ""} onValueChange={handleAnswer} className="grid grid-cols-2 gap-4">
              <div className={`p-6 rounded-lg border text-center cursor-pointer transition-colors ${answers[question.id] === "True" ? "bg-primary text-primary-foreground" : "hover:bg-accent"}`}>
                <RadioGroupItem value="True" id="true" className="sr-only" />
                <Label htmlFor="true" className="text-lg font-medium cursor-pointer block">True</Label>
              </div>
              <div className={`p-6 rounded-lg border text-center cursor-pointer transition-colors ${answers[question.id] === "False" ? "bg-primary text-primary-foreground" : "hover:bg-accent"}`}>
                <RadioGroupItem value="False" id="false" className="sr-only" />
                <Label htmlFor="false" className="text-lg font-medium cursor-pointer block">False</Label>
              </div>
            </RadioGroup>
          )}

          {question.questionType === "short_answer" && (
            <Input 
              placeholder="Type your answer here..." 
              value={answers[question.id] || ""}
              onChange={(e) => handleAnswer(e.target.value)}
              className="text-lg p-4"
            />
          )}
        </Card>

        <div className="flex justify-end">
          {currentQuestion < quiz.totalQuestions - 1 ? (
            <Button onClick={nextQuestion} disabled={!answers[question.id]}>
              Next <ChevronRight className="ml-2 h-4 w-4" />
            </Button>
          ) : (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button disabled={Object.keys(answers).length < quiz.totalQuestions}>
                  Submit Quiz <Send className="ml-2 h-4 w-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Submit Quiz?</AlertDialogTitle>
                  <AlertDialogDescription>
                    You have answered {Object.keys(answers).length} out of {quiz.totalQuestions} questions. Are you sure you want to submit?
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={() => submitMutation.mutate()}>Submit</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>
    </div>
  );
}
