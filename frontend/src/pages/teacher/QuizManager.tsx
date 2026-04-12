import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import axios from "axios";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus } from "lucide-react";

export default function QuizManager() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [numQuestions, setNumQuestions] = useState("5");
  const [difficulty, setDifficulty] = useState("3");

  const { data: quizzes = [] } = useQuery({
    queryKey: ["teacherQuizzes"],
    queryFn: async () => {
      const res = await axios.get("/api/quizzes");
      return res.data;
    }
  });

  const { data: students = [] } = useQuery({
    queryKey: ["students"],
    queryFn: async () => {
      const res = await axios.get("/api/students");
      return res.data;
    }
  });

  const { data: subjects = [] } = useQuery({
    queryKey: ["subjects"],
    queryFn: async () => {
      const res = await axios.get("/api/subjects");
      return res.data;
    }
  });

  const generateMutation = useMutation({
    mutationFn: async () => {
      const res = await axios.post("/api/quizzes/assign", {
        student_id: selectedStudent,
        subject_id: selectedSubject,
        num_questions: parseInt(numQuestions),
        difficulty_level: parseInt(difficulty),
        teacher_id: localStorage.getItem("userId")
      });
      return res.data;
    },
    onSuccess: () => {
      setIsDialogOpen(false);
    }
  });

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Quiz Manager</h1>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> Generate Quiz
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Generate Quiz for Student</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <Select onValueChange={setSelectedStudent}>
                <SelectTrigger>
                  <SelectValue placeholder="Select student" />
                </SelectTrigger>
                <SelectContent>
                  {students?.map((s: any) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select onValueChange={setSelectedSubject}>
                <SelectTrigger>
                  <SelectValue placeholder="Select subject" />
                </SelectTrigger>
                <SelectContent>
                  {subjects?.map((s: string) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Input 
                type="number" 
                placeholder="Number of questions" 
                value={numQuestions}
                onChange={(e) => setNumQuestions(e.target.value)}
                min={3}
                max={20}
              />

              <Select onValueChange={setDifficulty}>
                <SelectTrigger>
                  <SelectValue placeholder="Difficulty level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Level 1 - Beginner</SelectItem>
                  <SelectItem value="2">Level 2 - Elementary</SelectItem>
                  <SelectItem value="3">Level 3 - Intermediate</SelectItem>
                  <SelectItem value="4">Level 4 - Advanced</SelectItem>
                  <SelectItem value="5">Level 5 - Expert</SelectItem>
                </SelectContent>
              </Select>

              <Button 
                className="w-full" 
                onClick={() => generateMutation.mutate()}
                disabled={!selectedStudent || !selectedSubject}
              >
                Generate Quiz
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Subject</TableHead>
              <TableHead>Difficulty</TableHead>
              <TableHead>Questions</TableHead>
              <TableHead>Status</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {quizzes?.map((quiz: any) => (
              <TableRow key={quiz.id}>
                <TableCell className="font-medium">{quiz.title}</TableCell>
                <TableCell>{quiz.subjectId}</TableCell>
                <TableCell>Level {quiz.difficultyLevel}</TableCell>
                <TableCell>{quiz.totalQuestions}</TableCell>
                <TableCell>{quiz.status}</TableCell>
                <TableCell>
                  <Button variant="secondary" size="sm">View</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}