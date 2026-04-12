import { useQuery } from "@tanstack/react-query";
import { quizService } from "@/services/quiz.service";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { AlertTriangle } from "lucide-react";

interface ProgressData {
  attempts: { completedAt: string; scorePercentage: number; levelAfter: number; quiz: { subjectId: string } }[];
  progressBySubject: Record<string, { attempts: any[]; currentLevel: number; weakTopics: string[] }>;
}

export function ProgressDashboard({ studentId }: { studentId: string }) {
  const { data: progress } = useQuery<ProgressData>({
    queryKey: ["studentProgress", studentId],
    queryFn: async () => {
      return quizService.getProgress<ProgressData>(studentId);
    },
    enabled: !!studentId,
  });

  if (!progress) return <div>Loading...</div>;

  const chartData = progress.attempts.slice(-10).map((a, idx) => ({
    name: `Attempt ${idx + 1}`,
    score: a.scorePercentage,
    level: a.levelAfter
  }));

  const allWeakTopics = Object.values(progress.progressBySubject).flatMap(s => s.weakTopics);

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Score Progress</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Line type="monotone" dataKey="score" stroke="hsl(var(--primary))" strokeWidth={2} activeDot={{ r: 8 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Object.entries(progress.progressBySubject).map(([subject, data]) => (
          <Card key={subject} className="p-4">
            <div className="flex justify-between items-center mb-2">
              <h4 className="font-medium">{subject}</h4>
              <Badge>Level {data.currentLevel}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">{data.attempts.length} attempts</p>
          </Card>
        ))}
      </div>

      {allWeakTopics.length > 0 && (
        <Card className="p-4 border-yellow-500">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="h-5 w-5 text-yellow-500" />
            <h3 className="font-semibold">Weakest Topics</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {allWeakTopics.map((topic, idx) => (
              <Badge key={idx} variant="secondary">{topic}</Badge>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}