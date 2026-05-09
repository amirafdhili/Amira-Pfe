import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { io, type Socket } from "socket.io-client";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowLeft, Plus, Trash2, Pencil, Download, Eye,
  BookOpen, ClipboardList, Users, FileText, Film,
  Image as ImageIcon, File, FileSpreadsheet, Copy, Check,
  Clock, CheckCircle2, AlertCircle, X, Upload, Brain,
  MessageCircle, Send, ShieldAlert, Timer, ChevronRight,
  Loader2, Sparkles,
} from "lucide-react";

import { Button }           from "@/components/ui/button";
import { Badge }            from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input }    from "@/components/ui/input";
import { Label }    from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

import { useAuthStore }   from "@/store/authStore";
import { coursService }   from "@/services/cours.service";
import { api }            from "@/services/api";
import type { Group, Cours, Evaluation } from "@/types";

// ââ€â‚¬ââ€â‚¬ââ€â‚¬ File-type helpers ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬

type FileType = Cours["typeFichier"];

function FileIcon({ type, size = 20 }: { type?: FileType; size?: number }) {
  const cls = `w-${size === 20 ? 5 : 6} h-${size === 20 ? 5 : 6}`;
  switch (type) {
    case "pdf":   return <FileText    className={`${cls} text-red-500`} />;
    case "video": return <Film        className={`${cls} text-blue-500`} />;
    case "image": return <ImageIcon   className={`${cls} text-green-500`} />;
    case "word":  return <File        className={`${cls} text-blue-600`} />;
    case "pptx":  return <FileSpreadsheet className={`${cls} text-orange-500`} />;
    default:      return <File        className={`${cls} text-muted-foreground`} />;
  }
}

// ─── Fisher-Yates shuffle ────────────────────────────────────────────────────
function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function fileTypeBg(type?: FileType) {
  switch (type) {
    case "pdf":   return "bg-red-50    border-red-100";
    case "video": return "bg-blue-50   border-blue-100";
    case "image": return "bg-green-50  border-green-100";
    case "word":  return "bg-blue-50   border-blue-100";
    case "pptx":  return "bg-orange-50 border-orange-100";
    default:      return "bg-muted/50  border-border";
  }
}

// ââ€â‚¬ââ€â‚¬ââ€â‚¬ Code chip (teacher only) ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬

function CopyCodeChip({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() =>
        navigator.clipboard.writeText(code).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        })
      }
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 hover:bg-primary/20 transition-colors text-primary font-mono text-sm font-semibold"
    >
      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      {code}
    </button>
  );
}

// ââ€â‚¬ââ€â‚¬ââ€â‚¬ Tab bar ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬

type Tab = "cours" | "evaluations" | "quiz" | "chat";

const TEACHER_TABS: { key: Tab; label: string; icon: React.ElementType; emoji?: string }[] = [
  { key: "cours",       label: "Cours",        icon: BookOpen,      emoji: "\uD83D\uDCD6" },
  { key: "evaluations", label: "\u00C9valuations", icon: ClipboardList, emoji: "\uD83D\uDCCB" },
  { key: "chat",        label: "Chat",          icon: MessageCircle, emoji: "\uD83D\uDCAC" },
];

const STUDENT_TABS: { key: Tab; label: string; icon: React.ElementType; emoji?: string }[] = [
  { key: "cours",       label: "Cours",        icon: BookOpen,      emoji: "\uD83D\uDCD6" },
  { key: "evaluations", label: "\u00C9valuations", icon: ClipboardList, emoji: "\uD83D\uDCCB" },
  { key: "quiz",        label: "Quiz",          icon: Brain          },
  { key: "chat",        label: "Chat",          icon: MessageCircle, emoji: "\uD83D\uDCAC" },
];

// ââ€â‚¬ââ€â‚¬ââ€â‚¬ Upload modal ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬

interface UploadModalProps {
  open:          boolean;
  groupeId:      string;
  editingCours?: Cours | null;
  onClose:       () => void;
  onSaved:       (c: Cours) => void;
}

function UploadModal({ open, groupeId, editingCours, onClose, onSaved }: UploadModalProps) {
  const [titre,       setTitre]       = useState("");
  const [chapitre,    setChapitre]    = useState("");
  const [description, setDescription] = useState("");
  const [file,        setFile]        = useState<File | null>(null);
  const [progress,    setProgress]    = useState(0);
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const isEdit = !!editingCours;

  // Prefill on edit
  useEffect(() => {
    if (editingCours) {
      setTitre(editingCours.titre);
      setChapitre(editingCours.chapitre ?? "");
      setDescription(editingCours.description ?? "");
    } else {
      setTitre(""); setChapitre(""); setDescription(""); setFile(null);
    }
    setProgress(0); setError("");
  }, [editingCours, open]);

  const handleSubmit = async () => {
    if (!titre.trim()) { setError("Le titre est requis"); return; }
    setLoading(true); setError("");

    try {
      if (isEdit) {
        const updated = await coursService.update(editingCours!.id, {
          titre: titre.trim(),
          chapitre: chapitre.trim() || undefined,
          description: description.trim() || undefined,
        });
        onSaved(updated);
      } else {
        const fd = new FormData();
        fd.append("titre",       titre.trim());
        fd.append("chapitre",    chapitre.trim());
        fd.append("description", description.trim());
        if (file) fd.append("fichier", file);

        const created = await coursService.upload(groupeId, fd, setProgress);
        onSaved(created);
      }
      onClose();
    } catch (e: unknown) {
      setError((e as Error).message ?? "Erreur lors de l'enregistrement");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v && !loading) onClose(); }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Modifier le cours" : "Ajouter un cours"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label htmlFor="u-titre">Titre *</Label>
            <Input
              id="u-titre"
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
              placeholder="ex : Introduction aux variables"
              disabled={loading}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="u-chapitre">Chapitre</Label>
            <Input
              id="u-chapitre"
              value={chapitre}
              onChange={(e) => setChapitre(e.target.value)}
              placeholder="ex : Chapitre 1 - Introduction"
              disabled={loading}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="u-desc">Description</Label>
            <Textarea
              id="u-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description optionnelle du contenu..."
              rows={3}
              disabled={loading}
            />
          </div>

          {!isEdit && (
            <div className="space-y-1.5">
              <Label>Fichier (optionnel)</Label>
              <div
                className="border-2 border-dashed border-border rounded-lg p-4 text-center cursor-pointer hover:border-primary/50 transition-colors"
                onClick={() => fileRef.current?.click()}
              >
                {file ? (
                  <div className="flex items-center justify-center gap-2 text-sm">
                    <FileText className="w-4 h-4 text-primary" />
                    <span className="font-medium truncate max-w-xs">{file.name}</span>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setFile(null); }}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <Upload className="w-6 h-6 mx-auto text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Cliquez ou glissez un fichier
                    </p>
                    <p className="text-xs text-muted-foreground/70">
                      PDF, MP4, JPG, PNG, DOCX, PPTX ââ‚¬â€ max 50 Mo
                    </p>
                  </div>
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.mp4,.jpg,.jpeg,.png,.docx,.pptx"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </div>
          )}

          {/* Progress bar */}
          {loading && !isEdit && (
            <div className="space-y-1">
              <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs text-center text-muted-foreground">{progress}%</p>
            </div>
          )}

          {error && (
            <div className="flex gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <Button variant="outline" onClick={onClose} disabled={loading} className="flex-1">
              Annuler
            </Button>
            <Button onClick={handleSubmit} disabled={loading} className="flex-1">
              {loading ? (isEdit ? "Enregistrement..." : "Upload...") : (isEdit ? "Enregistrer" : "Ajouter")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ââ€â‚¬ââ€â‚¬ââ€â‚¬ Group quiz ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬

interface QuizQuestion {
  id:       string;
  question: string;
  options:  string[];
}

interface GroupQuizRecord {
  id: string;
  title: string;
  questions: QuizQuestion[];
}

interface QuizResult {
  score: number;
  correct: number;
  total: number;
}

interface GroupQuizPanelProps {
  quiz: GroupQuizRecord | null;
  isTeacher: boolean;
  answers: Record<string, string>;
  result: QuizResult | null;
  quizSubmitting: boolean;
  onAnswerChange: (questionId: string, answer: string) => void;
  onSubmit: () => void;
  onReset: () => void;
}

function GroupQuizPanel({
  quiz,
  isTeacher,
  answers,
  result,
  quizSubmitting,
  onAnswerChange,
  onSubmit,
  onReset,
}: GroupQuizPanelProps) {
  // Shuffle questions and options on quiz load (different order every time)
  const [shuffledQuestions, setShuffledQuestions] = useState<QuizQuestion[]>([]);

  useEffect(() => {
    if (!quiz) { setShuffledQuestions([]); return; }
    setShuffledQuestions(
      shuffleArray(quiz.questions).map((q) => ({
        ...q,
        options: shuffleArray(q.options),
      }))
    );
  }, [quiz]);

  if (!quiz) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <Brain className="w-12 h-12 text-muted-foreground/40 mb-3" />
        <p className="text-muted-foreground text-sm">
          Aucun quiz disponible. Allez dans l'onglet Cours et cliquez sur Générer un quiz IA.
        </p>
      </div>
    );
  }

  const allAnswered = shuffledQuestions.length > 0 && shuffledQuestions.every((question) => !!answers[question.id]);
  const scoreColor = result
    ? result.score >= 70 ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"
    : result.score >= 50 ? "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
    : "bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300"
    : "";

  return (
    <div className="space-y-5">
      <div className="rounded-xl border bg-card p-5 space-y-2">
        <div className="flex items-center gap-2 text-violet-600 dark:text-violet-400">
          <Brain className="w-5 h-5" />
          <h2 className="font-semibold text-foreground">{quiz.title}</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          {isTeacher
            ? "Aperçu enseignant : le quiz est visible mais non jouable depuis cet espace."
            : "Répondez Ã  toutes les questions puis soumettez pour voir votre score."}
        </p>
      </div>

      {shuffledQuestions.map((question, index) => (
        <Card key={question.id} className="border-0 shadow-sm">
          <CardContent className="p-5 space-y-3">
            <p className="text-sm font-semibold leading-snug">
              {index + 1}. {question.question}
            </p>
            <div className="space-y-2">
              {question.options.map((option) => (
                <label
                  key={option}
                  className={[
                    "flex items-start gap-2.5 px-3 py-2.5 rounded-lg border text-sm transition-colors",
                    isTeacher
                      ? "border-border bg-muted/20 cursor-default"
                      : answers[question.id] === option
                      ? "border-violet-500 bg-violet-50 dark:bg-violet-950/40 dark:border-violet-400"
                      : "border-border hover:bg-muted/40 cursor-pointer",
                  ].join(" ")}
                >
                  {!isTeacher && (
                    <input
                      type="radio"
                      name={question.id}
                      value={option}
                      checked={answers[question.id] === option}
                      onChange={() => onAnswerChange(question.id, option)}
                      className="mt-0.5 accent-violet-600 shrink-0"
                    />
                  )}
                  <span>{option}</span>
                </label>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}

      {!isTeacher && (
        <div className="space-y-4">
          {result && (
            <div className="flex flex-col items-center py-4 gap-4 rounded-xl border bg-card">
              <div className={`w-24 h-24 rounded-full flex items-center justify-center text-2xl font-bold ${scoreColor}`}>
                {result.correct}/{result.total}
              </div>
              <p className="text-sm text-muted-foreground">Score : {result.correct}/{result.total} correct</p>
            </div>
          )}

          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={onReset}>Réessayer</Button>
            <Button
              onClick={onSubmit}
              disabled={quizSubmitting || !allAnswered}
              className="bg-violet-600 hover:bg-violet-700"
            >
              {quizSubmitting ? "Correction..." : "Soumettre le quiz"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Evaluation create modal (teacher) ──────────────────────────────────────

interface ReviewQuestion {
  id:            string;
  question:      string;
  type:          "mcq" | "open";
  options:       string[];
  correctAnswer: string;
}

interface EvalCreateResponse {
  id:               string;
  titre:            string;
  confirmed:        boolean;
  questions:        ReviewQuestion[];
  hasQuestions:     boolean;
  timeLimitMinutes: number;
  [key: string]: unknown;
}

interface EvalModalProps {
  open:      boolean;
  group:     Group;
  teacherId: string;
  onClose:   () => void;
  onSaved:   (e: Evaluation) => void;
}

const EVAL_TYPES = ["Contrôle", "Devoir maison", "Examen", "Quiz", "TP"] as const;
const TIME_LIMITS = [30, 45, 60, 90, 120] as const;

function EvalModal({ open, group, teacherId, onClose, onSaved }: EvalModalProps) {
  // Step 1 — form
  const [titre,            setTitre]            = useState("");
  const [type,             setType]             = useState<string>("Contrôle");
  const [date,             setDate]             = useState("");
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<number>(60);
  const [file,             setFile]             = useState<File | null>(null);
  const [importAsIs,       setImportAsIs]       = useState(false);
  const [loading,          setLoading]          = useState(false);
  const [error,            setError]            = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  // Step 2 — review questions
  const [step,         setStep]         = useState<"form" | "review">("form");
  const [createdEval,  setCreatedEval]  = useState<EvalCreateResponse | null>(null);
  const [questions,    setQuestions]    = useState<ReviewQuestion[]>([]);
  const [confirming,   setConfirming]   = useState(false);

  useEffect(() => {
    if (open) {
      setTitre(""); setType("Contrôle"); setDate("");
      setTimeLimitMinutes(60); setFile(null); setImportAsIs(false); setError("");
      setStep("form"); setCreatedEval(null); setQuestions([]);
    }
  }, [open]);

  // ── Step 1: Create evaluation ─────────────────────────────────────────────
  const handleCreate = async () => {
    if (!titre.trim()) { setError("Le titre est requis"); return; }
    if (!date)         { setError("La date limite est requise"); return; }
    setLoading(true); setError("");
    try {
      const fd = new FormData();
      fd.append("titre",            titre.trim());
      fd.append("matiere",          group.matiere);
      fd.append("type",             type);
      fd.append("date",             date);
      fd.append("groupeId",         group.id);
      fd.append("groupe",           group.name);
      fd.append("teacherId",        teacherId);
      fd.append("timeLimitMinutes", String(timeLimitMinutes));
      if (file) fd.append("fichier", file);
      if (importAsIs) fd.append("importAsIs", "true");

      const evaluation = await api.postForm<EvalCreateResponse>("/evaluations", fd);

      if (!evaluation.confirmed && evaluation.hasQuestions && Array.isArray(evaluation.questions)) {
        // AI generated questions — teacher must review before confirming
        setCreatedEval(evaluation);
        setQuestions(evaluation.questions as ReviewQuestion[]);
        setStep("review");
      } else {
        // No questions or already confirmed — add directly
        onSaved(evaluation as unknown as Evaluation);
        onClose();
      }
    } catch (e: unknown) {
      setError((e as Error).message ?? "Erreur lors de la création");
    } finally {
      setLoading(false);
    }
  };

  // ── Step 2 helpers: edit questions ────────────────────────────────────────
  const updateQuestion = (idx: number, patch: Partial<ReviewQuestion>) => {
    setQuestions((prev) => prev.map((q, i) => i === idx ? { ...q, ...patch } : q));
  };

  const updateOption = (qIdx: number, oIdx: number, value: string) => {
    setQuestions((prev) => prev.map((q, i) => {
      if (i !== qIdx) return q;
      const newOptions = q.options.map((o, j) => j === oIdx ? value : o);
      const newCorrect = q.correctAnswer === q.options[oIdx] ? value : q.correctAnswer;
      return { ...q, options: newOptions, correctAnswer: newCorrect };
    }));
  };

  const addOption = (qIdx: number) => {
    setQuestions((prev) => prev.map((q, i) =>
      i !== qIdx ? q : { ...q, options: [...q.options, ""] }
    ));
  };

  const removeOption = (qIdx: number, oIdx: number) => {
    setQuestions((prev) => prev.map((q, i) => {
      if (i !== qIdx) return q;
      const newOptions = q.options.filter((_, j) => j !== oIdx);
      const newCorrect = q.options[oIdx] === q.correctAnswer ? (newOptions[0] ?? "") : q.correctAnswer;
      return { ...q, options: newOptions, correctAnswer: newCorrect };
    }));
  };

  const deleteQuestion = (idx: number) => {
    setQuestions((prev) => prev.filter((_, i) => i !== idx));
  };

  const addQuestion = () => {
    const newQ: ReviewQuestion = {
      id:            `q${Date.now()}`,
      question:      "",
      type:          "mcq",
      options:       ["", "", "", ""],
      correctAnswer: "",
    };
    setQuestions((prev) => [...prev, newQ]);
  };

  // ── Step 2: Confirm evaluation ────────────────────────────────────────────
  const handleConfirm = async () => {
    if (!createdEval) return;
    setConfirming(true); setError("");
    try {
      // Save edited questions first
      await api.patch(`/evaluations/${createdEval.id}/questions`, { questions });
      // Confirm → visible to students
      await api.post(`/evaluations/${createdEval.id}/confirm`, {});
      onSaved({ ...createdEval, questions } as unknown as Evaluation);
      onClose();
    } catch (e: unknown) {
      setError((e as Error).message ?? "Erreur lors de la confirmation");
    } finally {
      setConfirming(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  if (step === "review" && createdEval) {
    return (
      <Dialog open={open} onOpenChange={(v) => { if (!v && !confirming) onClose(); }}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Brain className="w-5 h-5 text-violet-500" />
              Vérifier les questions générées par l'IA
            </DialogTitle>
          </DialogHeader>

          <p className="text-sm text-muted-foreground -mt-1">
            {questions.length} question{questions.length !== 1 ? "s" : ""} générée{questions.length !== 1 ? "s" : ""}.
            Modifiez, suppmisez ou ajoutez des questions, puis confirmez pour les rendre visibles aux étudiants.
          </p>

          <div className="flex-1 overflow-y-auto space-y-4 pr-1">
            {questions.map((q, qi) => (
              <div key={q.id} className="rounded-lg border bg-card p-4 space-y-3">
                <div className="flex items-start gap-2">
                  <span className="text-xs font-semibold text-muted-foreground mt-2 w-5 shrink-0">
                    {qi + 1}.
                  </span>
                  <div className="flex-1 space-y-3">
                    <Textarea
                      value={q.question}
                      onChange={(e) => updateQuestion(qi, { question: e.target.value })}
                      placeholder="Énoncé de la question"
                      rows={2}
                      className="resize-none text-sm"
                    />

                    <div className="flex items-center gap-2">
                      <Label className="text-xs shrink-0">Type :</Label>
                      <Select
                        value={q.type}
                        onValueChange={(v) => updateQuestion(qi, {
                          type: v as "mcq" | "open",
                          options: v === "open" ? [] : (q.options.length ? q.options : ["", "", "", ""]),
                        })}
                      >
                        <SelectTrigger className="h-7 text-xs w-36">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="mcq">QCM</SelectItem>
                          <SelectItem value="open">Réponse libre</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {q.type === "mcq" && (
                      <div className="space-y-2">
                        <Label className="text-xs">Options :</Label>
                        {q.options.map((opt, oi) => (
                          <div key={oi} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`correct-${q.id}`}
                              checked={q.correctAnswer === opt}
                              onChange={() => updateQuestion(qi, { correctAnswer: opt })}
                              title="Bonne réponse"
                              className="accent-green-600 shrink-0"
                            />
                            <Input
                              value={opt}
                              onChange={(e) => updateOption(qi, oi, e.target.value)}
                              placeholder={`Option ${oi + 1}`}
                              className="h-7 text-xs flex-1"
                            />
                            {q.options.length > 2 && (
                              <button
                                type="button"
                                onClick={() => removeOption(qi, oi)}
                                className="text-muted-foreground hover:text-destructive shrink-0"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => addOption(qi)}
                          className="text-xs text-primary hover:underline flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" /> Ajouter une option
                        </button>
                        {q.correctAnswer && (
                          <p className="text-xs text-green-600 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            Bonne réponse : {q.correctAnswer}
                          </p>
                        )}
                      </div>
                    )}

                    {q.type === "open" && (
                      <div className="space-y-1.5">
                        <Label className="text-xs">Éléments de réponse attendus :</Label>
                        <Textarea
                          value={q.correctAnswer}
                          onChange={(e) => updateQuestion(qi, { correctAnswer: e.target.value })}
                          placeholder="Décrivez les éléments attendus dans la réponse..."
                          rows={2}
                          className="resize-none text-xs"
                        />
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => deleteQuestion(qi)}
                    className="text-muted-foreground hover:text-destructive shrink-0 mt-1"
                    title="Supprimer cette question"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={addQuestion}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-lg border-2 border-dashed border-border hover:border-primary/50 text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              <Plus className="w-4 h-4" />
              Ajouter une question manuellement
            </button>
          </div>

          {error && (
            <div className="flex gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm shrink-0">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /><span>{error}</span>
            </div>
          )}

          <div className="flex gap-2 pt-2 shrink-0 border-t">
            <Button variant="outline" onClick={onClose} disabled={confirming} className="flex-1">
              Annuler
            </Button>
            <Button
              onClick={handleConfirm}
              disabled={confirming || questions.length === 0}
              className="flex-1 bg-violet-600 hover:bg-violet-700"
            >
              {confirming ? (
                <><Loader2 className="w-4 h-4 animate-spin mr-2" />Confirmation...</>
              ) : (
                <><CheckCircle2 className="w-4 h-4 mr-2" />Confirmer l'évaluation</>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v && !loading) onClose(); }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Créer une évaluation</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label htmlFor="e-titre">Titre *</Label>
            <Input id="e-titre" value={titre} onChange={(e) => setTitre(e.target.value)}
              placeholder="ex : Contrôle chapitre 3" disabled={loading} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={type} onValueChange={setType} disabled={loading}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {EVAL_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Durée (min)</Label>
              <Select value={String(timeLimitMinutes)}
                onValueChange={(v) => setTimeLimitMinutes(Number(v))} disabled={loading}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TIME_LIMITS.map((t) => <SelectItem key={t} value={String(t)}>{t} min</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="e-date">Date limite *</Label>
            <Input id="e-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} disabled={loading} />
          </div>

          {/* PDF upload + mode selector */}
          <div className="space-y-1.5">
            <Label>Sujet PDF (optionnel)</Label>
            <div
              className="border-2 border-dashed border-border rounded-lg p-4 text-center cursor-pointer hover:border-primary/50 transition-colors"
              onClick={() => fileRef.current?.click()}
            >
              {file ? (
                <div className="flex items-center justify-center gap-2 text-sm">
                  <FileText className="w-4 h-4 text-red-500" />
                  <span className="font-medium truncate max-w-xs">{file.name}</span>
                  <button type="button" onClick={(e) => { e.stopPropagation(); setFile(null); }}
                    className="text-muted-foreground hover:text-destructive">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="space-y-1">
                  <Upload className="w-6 h-6 mx-auto text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">Cliquez pour uploader le sujet PDF</p>
                  <p className="text-xs text-muted-foreground/70">PDF — max 50 Mo</p>
                </div>
              )}
            </div>
            <input ref={fileRef} type="file" accept=".pdf" className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)} />

            {/* Mode selector — only shown when a file is selected */}
            {file && (
              <div className="flex rounded-lg overflow-hidden border text-sm">
                <button
                  type="button"
                  onClick={() => setImportAsIs(false)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 font-medium transition-colors"
                  style={!importAsIs ? { background: "#7c3aed", color: "#fff" } : { background: "transparent" }}
                >
                  <Brain className="w-3.5 h-3.5" />
                  Générer avec l'IA
                </button>
                <button
                  type="button"
                  onClick={() => setImportAsIs(true)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 font-medium transition-colors"
                  style={importAsIs ? { background: "#1D9E75", color: "#fff" } : { background: "transparent" }}
                >
                  <Upload className="w-3.5 h-3.5" />
                  Importer tel quel
                </button>
              </div>
            )}

            {file && !importAsIs && (
              <p className="text-xs text-violet-600 flex items-center gap-1">
                <Brain className="w-3 h-3" />
                L'IA va extraire les questions de ce PDF automatiquement.
              </p>
            )}
            {file && importAsIs && (
              <p className="text-xs text-green-600 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                Le fichier sera importé tel quel, sans modification IA.
              </p>
            )}
          </div>

          {loading && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-muted text-sm text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" />
              {file ? "Upload et extraction IA des questions en cours..." : "Création en cours..."}
            </div>
          )}

          {error && (
            <div className="flex gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /><span>{error}</span>
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <Button variant="outline" onClick={onClose} disabled={loading} className="flex-1">Annuler</Button>
            <Button onClick={handleCreate} disabled={loading} className="flex-1">
              {loading ? "Création..." : "Créer"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface CoursCardProps {
  cours:        Cours;
  isTeacher:    boolean;
  onEdit:       (c: Cours) => void;
  onDelete:     (c: Cours) => void;
  onExplain:    (c: Cours) => void;
}

function CoursCard({ cours, isTeacher, onEdit, onDelete, onExplain }: CoursCardProps) {
  const dateStr = new Date(cours.creeLe).toLocaleDateString("fr-FR", {
    day: "2-digit", month: "short", year: "numeric",
  });

  const handleView = () => {
    if (cours.fichierUrl) window.open(cours.fichierUrl, "_blank");
  };

  const handleDownload = () => {
    if (!cours.fichierUrl) return;
    const a = document.createElement("a");
    a.href = cours.fichierUrl;
    a.download = cours.titre;
    a.click();
  };

  return (
    <Card className={`border ${fileTypeBg(cours.typeFichier)} shadow-sm hover:shadow transition-shadow`}>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-white/70 border border-inherit shrink-0">
            <FileIcon type={cours.typeFichier} />
          </div>

          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm truncate">{cours.titre}</p>
            {cours.chapitre && (
              <p className="text-xs text-muted-foreground mt-0.5 truncate">{cours.chapitre}</p>
            )}
            {cours.description && (
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{cours.description}</p>
            )}
          </div>

          {isTeacher && (
            <div className="flex gap-1 shrink-0">
              <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-foreground"
                onClick={() => onEdit(cours)}>
                <Pencil className="w-3.5 h-3.5" />
              </Button>
              <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-destructive"
                onClick={() => onDelete(cours)}>
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-inherit gap-2 flex-wrap">
          <span className="text-xs text-muted-foreground flex items-center gap-1 shrink-0">
            <Clock className="w-3 h-3" />
            {dateStr}
          </span>

          <div className="flex items-center gap-1">
            {!isTeacher && (
              <Button size="sm" variant="outline"
                className="h-7 text-xs gap-1 text-violet-600 border-violet-200 hover:bg-violet-50 hover:border-violet-300"
                onClick={() => onExplain(cours)}>
                <MessageCircle className="w-3 h-3" />
                Expliquer avec IA
              </Button>
            )}

            {cours.fichierUrl && (
              cours.typeFichier === "video" || cours.typeFichier === "image" ? (
                <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={handleView}>
                  <Eye className="w-3 h-3" />
                  Voir
                </Button>
              ) : (
                <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={handleDownload}>
                  <Download className="w-3 h-3" />
                  Télécharger
                </Button>
              )
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ââ€â‚¬ââ€â‚¬ââ€â‚¬ Extended evaluation types ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬

interface EvalQuestion {
  id:       string;
  question: string;
  type:     "mcq" | "open";
  options:  string[];
}

interface EvalSummary extends Evaluation {
  timeLimitMinutes?: number;
  fichierUrl?:       string | null;
  hasQuestions?:     boolean;
  mySubmission?:     { id: string; score: number | null; submittedAt: string } | null;
}

interface EvalWithQuestions extends EvalSummary {
  questions: EvalQuestion[];
}

// ââ€â‚¬ââ€â‚¬ââ€â‚¬ Evaluation card (teacher) ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬

interface TeacherEvalCardProps {
  evaluation:   EvalSummary;
  onDelete:     (e: EvalSummary) => void;
  onCorrection: (e: EvalSummary) => void;
}

function TeacherEvalCard({ evaluation, onDelete, onCorrection }: TeacherEvalCardProps) {
  const isPast = evaluation.date && new Date(evaluation.date) < new Date();
  const dateStr = evaluation.date
    ? new Date(evaluation.date).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" })
    : "-";

  return (
    <Card className="border-0 shadow-sm hover:shadow transition-shadow">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm truncate">{evaluation.titre}</p>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <Badge variant="outline" className="text-xs">{evaluation.type}</Badge>
              {evaluation.timeLimitMinutes && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Timer className="w-3 h-3" />{evaluation.timeLimitMinutes} min
                </span>
              )}
              {evaluation.hasQuestions && (
                <Badge variant="secondary" className="text-xs">
                  <Brain className="w-2.5 h-2.5 mr-1" />IA
                </Badge>
              )}
            </div>
          </div>
          <Button size="icon" variant="ghost"
            className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0"
            onClick={() => onDelete(evaluation)}>
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>

        <div className="flex items-center justify-between pt-1 border-t text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3 h-3" />
            <span>Date limite : {dateStr}</span>
            {isPast && <Badge variant="secondary" className="text-xs">Passé</Badge>}
          </div>
          <div className="flex items-center gap-2">
            {(evaluation.participants ?? 0) > 0 && (
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs gap-1 text-primary border-primary/30 hover:bg-primary/5"
                onClick={() => onCorrection(evaluation)}
              >
                <Eye className="w-3 h-3" />
                Voir les copies
              </Button>
            )}
            <div className="flex items-center gap-3">
              <span>{evaluation.participants ?? 0} soumission{(evaluation.participants ?? 0) !== 1 ? "s" : ""}</span>
              {evaluation.moyenneClasse != null && (
                <span className="font-medium text-foreground">Moy : {evaluation.moyenneClasse.toFixed(1)}/20</span>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ââ€â‚¬ââ€â‚¬ââ€â‚¬ Evaluation card (student) ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬


// ─── Teacher Correction Panel ─────────────────────────────────────────────────

interface SubmissionRecord {
  id:             string;
  studentId:      string;
  answers:        Record<string, string>;
  score:          number | null;
  teacherComment: string | null;
  tabSwitchCount: number;
  submittedAt:    string;
  student:        { id: string; name: string; email: string };
}

interface TeacherCorrectionPanelProps {
  evaluation: EvalSummary;
  onClose:    () => void;
  onGraded:   () => void;
}

function TeacherCorrectionPanel({ evaluation, onClose, onGraded }: TeacherCorrectionPanelProps) {
  const [submissions,  setSubmissions]  = useState<SubmissionRecord[]>([]);
  const [selected,     setSelected]     = useState<SubmissionRecord | null>(null);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState("");

  // Per-submission form state
  const [score,         setScore]         = useState("");
  const [comment,       setComment]       = useState("");
  const [saving,        setSaving]        = useState(false);
  const [saveError,     setSaveError]     = useState("");
  const [savedId,       setSavedId]       = useState<string | null>(null);

  // AI suggestion state
  const [aiLoading,     setAiLoading]     = useState(false);
  const [aiSuggestion,  setAiSuggestion]  = useState<{ suggestion: string; suggestedScore: number | null } | null>(null);
  const [aiError,       setAiError]       = useState("");

  const isFileEval = !evaluation.hasQuestions && !!evaluation.fichierUrl;

  useEffect(() => {
    api.get<SubmissionRecord[]>(`/evaluations/${evaluation.id}/submissions`)
      .then((data) => {
        setSubmissions(data);
        if (data.length > 0) selectSubmission(data[0]);
      })
      .catch((e: unknown) => setError((e as Error).message ?? "Erreur de chargement"))
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [evaluation.id]);

  function selectSubmission(sub: SubmissionRecord) {
    setSelected(sub);
    setScore(sub.score != null ? String(sub.score) : "");
    setComment(sub.teacherComment ?? "");
    setSaveError("");
    setSavedId(null);
    setAiSuggestion(null);
    setAiError("");
  }

  async function handleAiSuggestion() {
    if (!selected) return;
    setAiLoading(true); setAiError(""); setAiSuggestion(null);
    try {
      const result = await api.post<{ suggestion: string; suggestedScore: number | null }>(
        `/evaluations/${selected.id}/ai-grade-suggestion`, {}
      );
      setAiSuggestion(result);
    } catch (err: unknown) {
      setAiError((err as Error).message ?? "Erreur lors de la suggestion IA");
    } finally {
      setAiLoading(false);
    }
  }

  async function handleSave() {
    if (!selected) return;
    const numScore = parseFloat(score.replace(",", "."));
    if (isNaN(numScore) || numScore < 0 || numScore > 20) {
      setSaveError("La note doit être un nombre entre 0 et 20");
      return;
    }
    setSaving(true); setSaveError("");
    try {
      await api.patch(`/evaluations/${selected.id}/grade`, {
        score:          numScore,
        teacherComment: comment.trim() || null,
      });
      // Update local state
      const updated = { ...selected, score: numScore, teacherComment: comment.trim() || null };
      setSelected(updated);
      setSubmissions((prev) => prev.map((s) => s.id === selected.id ? updated : s));
      setSavedId(selected.id);
      onGraded();
    } catch (err: unknown) {
      setSaveError((err as Error).message ?? "Erreur lors de la sauvegarde");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 pt-5 pb-4 border-b shrink-0">
          <DialogTitle className="flex items-center gap-2 text-base">
            <ClipboardList className="w-5 h-5 text-primary" />
            Copies — {evaluation.titre}
          </DialogTitle>
        </DialogHeader>

        {loading && (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        )}

        {error && (
          <div className="flex gap-2 p-4 m-4 rounded-lg bg-destructive/10 text-destructive text-sm">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /><span>{error}</span>
          </div>
        )}

        {!loading && !error && submissions.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground text-sm px-4">
            <ClipboardList className="w-10 h-10 mb-3 opacity-30" />
            Aucune soumission pour cette évaluation.
          </div>
        )}

        {!loading && !error && submissions.length > 0 && (
          <div className="flex flex-1 overflow-hidden min-h-0">
            {/* Left: student list */}
            <div className="w-56 shrink-0 border-r overflow-y-auto bg-muted/20">
              {submissions.map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => selectSubmission(sub)}
                  className={[
                    "w-full text-left px-4 py-3 border-b text-sm transition-colors",
                    selected?.id === sub.id
                      ? "bg-primary/10 text-primary font-medium"
                      : "hover:bg-muted/50 text-foreground",
                  ].join(" ")}
                >
                  <p className="truncate font-medium">{sub.student.name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {sub.score != null
                      ? <span className={sub.score >= 11 ? "text-green-600 font-semibold" : "text-red-500 font-semibold"}>{sub.score}/20</span>
                      : <span className="text-amber-600">À corriger</span>
                    }
                  </p>
                </button>
              ))}
            </div>

            {/* Right: correction form */}
            {selected && (
              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {/* Student answer */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                      Réponse de {selected.student.name}
                    </p>
                    <span className="text-xs text-muted-foreground">
                      Soumis le {new Date(selected.submittedAt).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" })}
                      {selected.tabSwitchCount > 0 && (
                        <span className="ml-2 text-amber-600">⚠️ {selected.tabSwitchCount} changement{selected.tabSwitchCount > 1 ? "s" : ""} d'onglet</span>
                      )}
                    </span>
                  </div>
                  <div className="px-4 py-3 rounded-xl border bg-background text-sm text-foreground min-h-[80px] whitespace-pre-wrap">
                    {selected.answers["open_answer"]
                      ? selected.answers["open_answer"]
                      : <span className="italic text-muted-foreground">Aucune réponse saisie</span>
                    }
                  </div>
                </div>

                {/* AI suggestion button (file evals only) */}
                {isFileEval && (
                  <div className="space-y-3">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2 text-violet-700 border-violet-300 hover:bg-violet-50"
                      onClick={handleAiSuggestion}
                      disabled={aiLoading}
                    >
                      {aiLoading
                        ? <><Loader2 className="w-3.5 h-3.5 animate-spin" />Analyse en cours...</>
                        : <><Sparkles className="w-3.5 h-3.5" />Suggérer une note avec l'IA</>
                      }
                    </Button>

                    {aiError && (
                      <div className="flex gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /><span>{aiError}</span>
                      </div>
                    )}

                    {aiSuggestion && (
                      <div className="rounded-xl border-2 border-amber-200 bg-amber-50 p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <p className="font-semibold text-sm text-amber-800 flex items-center gap-1.5">
                            <Sparkles className="w-4 h-4 text-amber-600" />
                            Suggestion IA
                          </p>
                          {aiSuggestion.suggestedScore != null && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs gap-1 border-amber-400 text-amber-800 hover:bg-amber-100"
                              onClick={() => setScore(String(aiSuggestion.suggestedScore))}
                            >
                              <Check className="w-3 h-3" />
                              Accepter {aiSuggestion.suggestedScore}/20
                            </Button>
                          )}
                        </div>
                        <p className="text-sm text-amber-900 whitespace-pre-wrap leading-relaxed">
                          {aiSuggestion.suggestion}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Score + comment inputs */}
                <div className="space-y-4 pt-1 border-t">
                  <div className="flex items-center gap-4">
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">Note /20</Label>
                      <Input
                        type="number"
                        min={0}
                        max={20}
                        step={0.5}
                        value={score}
                        onChange={(e) => setScore(e.target.value)}
                        placeholder="ex: 14"
                        className="w-28 h-9 text-sm"
                      />
                    </div>
                    {savedId === selected.id && (
                      <div className="flex items-center gap-1.5 text-green-600 text-sm mt-5">
                        <CheckCircle2 className="w-4 h-4" /> Correction enregistrée
                      </div>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Commentaire (optionnel)</Label>
                    <Textarea
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Votre commentaire pour l'étudiant..."
                      rows={3}
                      className="resize-none text-sm"
                    />
                  </div>

                  {saveError && (
                    <div className="flex gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /><span>{saveError}</span>
                    </div>
                  )}

                  <Button
                    onClick={handleSave}
                    disabled={saving || !score}
                    className="gap-2"
                    style={{ background: "#1D9E75" }}
                  >
                    {saving
                      ? <><Loader2 className="w-4 h-4 animate-spin" />Enregistrement...</>
                      : <><CheckCircle2 className="w-4 h-4" />Valider la correction</>
                    }
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="border-t px-6 py-3 shrink-0 flex justify-end bg-card">
          <Button variant="outline" onClick={onClose}>Fermer</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface StudentEvalCardProps {
  evaluation:  EvalSummary;
  onCommencer: (e: EvalSummary) => void;
  onReview:    (e: EvalSummary) => void;
}

function StudentEvalCard({ evaluation, onCommencer, onReview }: StudentEvalCardProps) {
  const isPast = evaluation.date && new Date(evaluation.date) < new Date();
  const dateStr = evaluation.date
    ? new Date(evaluation.date).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" })
    : "-";

  const done = !!evaluation.mySubmission;
  const score = evaluation.mySubmission?.score;

  return (
    <Card className="border-0 shadow-sm hover:shadow transition-shadow">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm truncate">{evaluation.titre}</p>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <Badge variant="outline" className="text-xs">{evaluation.type}</Badge>
              {evaluation.timeLimitMinutes && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Timer className="w-3 h-3" />{evaluation.timeLimitMinutes} min
                </span>
              )}
            </div>
          </div>
          {done ? (
            <Badge className={`text-xs shrink-0 ${score != null && score >= 11 ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
              {score != null ? `${score}/20` : "Soumis"}
            </Badge>
          ) : (
            <Badge variant="secondary" className="text-xs shrink-0 text-orange-600">À faire</Badge>
          )}
        </div>

        <div className="flex items-center justify-between pt-1 border-t">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="w-3 h-3" />
            <span>Date limite : {dateStr}</span>
            {isPast && !done && <Badge variant="secondary" className="text-xs">Passé</Badge>}
          </div>

          {!done && (
            (evaluation.hasQuestions || evaluation.fichierUrl) ? (
              <Button size="sm" className="h-7 text-xs gap-1 bg-primary hover:bg-primary/90"
                onClick={() => onCommencer(evaluation)}>
                <ChevronRight className="w-3 h-3" />
                Commencer
              </Button>
            ) : null
          )}
          {done && (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 text-xs text-green-600 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {score != null ? `${score}/20` : "Soumis"}
              </div>
              {(evaluation.hasQuestions || evaluation.fichierUrl) && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs gap-1 text-primary border-primary/30 hover:bg-primary/5"
                  onClick={() => onReview(evaluation)}
                >
                  <Eye className="w-3 h-3" />
                  Correction
                </Button>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ââ€â‚¬ââ€â‚¬ââ€â‚¬ Exam mode overlay ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

interface ExamModeProps {
  evaluation:    EvalWithQuestions;
  onClose:       () => void;
  onSubmitted:   (result: { score: number | null; mcqCorrect: number; mcqTotal: number }) => void;
}

function ExamMode({ evaluation, onClose, onSubmitted }: ExamModeProps) {
  const [answers,         setAnswers]         = useState<Record<string, string>>({});
  const [timeLeft,        setTimeLeft]        = useState((evaluation.timeLimitMinutes ?? 60) * 60);
  const [tabSwitches,     setTabSwitches]     = useState(0);
  const [tabWarning,      setTabWarning]      = useState(false);
  const [submitting,      setSubmitting]      = useState(false);
  const [error,           setError]           = useState("");
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Page visibility API ââ‚¬â€ detect tab switches
  useEffect(() => {
    const handler = () => {
      if (document.hidden) {
        setTabSwitches((n) => n + 1);
        setTabWarning(true);
        setTimeout(() => setTabWarning(false), 3000);
      }
    };
    document.addEventListener("visibilitychange", handler);
    return () => document.removeEventListener("visibilitychange", handler);
  }, []);

  // Countdown timer
  useEffect(() => {
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current!);
          handleSubmit(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (autoSubmit = false) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setSubmitting(true); setError("");
    try {
      const result = await api.post<{ score: number | null; mcqCorrect: number; mcqTotal: number }>(
        `/evaluations/${evaluation.id}/submit`,
        { answers, tabSwitchCount: tabSwitches }
      );
      onSubmitted(result);
    } catch (err: unknown) {
      const msg = (err as Error).message ?? "Erreur lors de la soumission";
      setError(msg);
      setSubmitting(false);
    }
  };

  const allAnswered = evaluation.questions.every((q) => q.type === "open" || !!answers[q.id]);
  const isExpired   = timeLeft === 0;

  return (
    <div className="fixed inset-0 bg-background z-50 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b bg-card shadow-sm shrink-0">
        <div>
          <h2 className="font-bold text-base">{evaluation.titre}</h2>
          <p className="text-xs text-muted-foreground">{evaluation.type} ââ‚¬â€ {evaluation.matiere}</p>
        </div>
        <div className="flex items-center gap-4">
          {tabSwitches > 0 && (
            <div className="flex items-center gap-1.5 text-destructive text-xs font-medium">
              <ShieldAlert className="w-4 h-4" />
              {tabSwitches} changement{tabSwitches > 1 ? "s" : ""} d'onglet
            </div>
          )}
          <div className={`font-mono text-2xl font-bold tabular-nums ${timeLeft < 60 ? "text-destructive animate-pulse" : "text-foreground"}`}>
            {formatTime(timeLeft)}
          </div>
        </div>
      </div>

      {/* Tab-switch warning */}
      {tabWarning && (
        <div className="bg-destructive text-destructive-foreground text-sm px-6 py-2 flex items-center gap-2 shrink-0">
          <ShieldAlert className="w-4 h-4" />
          âÅ¡Â  Changement d'onglet détecté ! Restez sur cette page pendant l'évaluation.
        </div>
      )}

      {/* Questions */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
          {evaluation.questions.map((question, index) => (
            <Card key={question.id} className="border shadow-sm">
              <CardContent className="p-5 space-y-4">
                <p className="font-semibold text-sm leading-snug">
                  {index + 1}. {question.question}
                </p>

                {question.type === "mcq" ? (
                  <div className="space-y-2">
                    {question.options.map((option) => (
                      <label key={option} className={[
                        "flex items-start gap-2.5 px-3 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer",
                        answers[question.id] === option
                          ? "border-primary bg-primary/5"
                          : "border-border hover:bg-muted/40",
                      ].join(" ")}>
                        <input type="radio" name={question.id} value={option}
                          checked={answers[question.id] === option}
                          onChange={() => setAnswers((prev) => ({ ...prev, [question.id]: option }))}
                          className="mt-0.5 shrink-0 accent-primary" />
                        <span>{option}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <Textarea
                    value={answers[question.id] ?? ""}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [question.id]: e.target.value }))}
                    placeholder="Votre réponse..."
                    rows={4}
                    className="resize-none"
                  />
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="border-t px-6 py-4 bg-card flex items-center justify-between gap-4 shrink-0">
        {error && (
          <div className="flex items-center gap-2 text-destructive text-sm">
            <AlertCircle className="w-4 h-4" />{error}
          </div>
        )}
        <div className="ml-auto flex gap-3">
          {!isExpired && (
            <Button variant="outline" onClick={onClose} disabled={submitting}>
              Quitter sans soumettre
            </Button>
          )}
          <Button
            onClick={() => handleSubmit(false)}
            disabled={submitting || isExpired}
            className="gap-2"
          >
            {submitting ? <><Loader2 className="w-4 h-4 animate-spin" />Soumission...</> : "Soumettre"}
          </Button>
        </div>
      </div>
    </div>
  );
}


// ─── File Exam Mode (import-as-is evaluations) ───────────────────────────────

interface FileExamModeProps {
  evaluation:  EvalWithQuestions;
  onClose:     () => void;
  onSubmitted: (result: { score: number | null; mcqCorrect: number; mcqTotal: number }) => void;
}

function FileExamMode({ evaluation, onClose, onSubmitted }: FileExamModeProps) {
  const [answer,      setAnswer]      = useState("");
  const [timeLeft,    setTimeLeft]    = useState((evaluation.timeLimitMinutes ?? 60) * 60);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [tabWarning,  setTabWarning]  = useState(false);
  const [submitting,  setSubmitting]  = useState(false);
  const [error,       setError]       = useState("");
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const handler = () => {
      if (document.hidden) {
        setTabSwitches((n) => n + 1);
        setTabWarning(true);
        setTimeout(() => setTabWarning(false), 3000);
      }
    };
    document.addEventListener("visibilitychange", handler);
    return () => document.removeEventListener("visibilitychange", handler);
  }, []);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) { clearInterval(timerRef.current!); handleSubmit(true); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (_auto = false) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setSubmitting(true); setError("");
    try {
      const result = await api.post<{ score: number | null; mcqCorrect: number; mcqTotal: number }>(
        `/evaluations/${evaluation.id}/submit`,
        { answers: { open_answer: answer }, tabSwitchCount: tabSwitches }
      );
      onSubmitted(result);
    } catch (err: unknown) {
      setError((err as Error).message ?? "Erreur lors de la soumission");
      setSubmitting(false);
    }
  };

  const isExpired = timeLeft === 0;
  const fileUrl   = evaluation.fichierUrl ?? "";
  const isPdf     = fileUrl.toLowerCase().endsWith(".pdf");

  return (
    <div className="fixed inset-0 bg-background z-50 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b bg-card shadow-sm shrink-0">
        <div>
          <h2 className="font-bold text-base">{evaluation.titre}</h2>
          <p className="text-xs text-muted-foreground">{evaluation.type} · {evaluation.matiere}</p>
        </div>
        <div className="flex items-center gap-4">
          {tabSwitches > 0 && (
            <div className="flex items-center gap-1.5 text-destructive text-xs font-medium">
              <ShieldAlert className="w-4 h-4" />
              {tabSwitches} changement{tabSwitches > 1 ? "s" : ""} d'onglet
            </div>
          )}
          <div className={`font-mono text-2xl font-bold tabular-nums ${timeLeft < 60 ? "text-destructive animate-pulse" : "text-foreground"}`}>
            {formatTime(timeLeft)}
          </div>
        </div>
      </div>

      {tabWarning && (
        <div className="bg-destructive text-destructive-foreground text-sm px-6 py-2 flex items-center gap-2 shrink-0">
          <ShieldAlert className="w-4 h-4" />
          Changement d'onglet détecté ! Restez sur cette page pendant l'évaluation.
        </div>
      )}

      {/* Body: PDF viewer left, answer area right */}
      <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">
        {/* PDF viewer */}
        <div className="flex-1 overflow-hidden border-b lg:border-b-0 lg:border-r bg-muted/30">
          {fileUrl ? (
            isPdf ? (
              <iframe
                src={fileUrl}
                title="Sujet de l'évaluation"
                className="w-full h-full min-h-[40vh]"
                style={{ border: "none" }}
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-full gap-4 p-8">
                <FileText className="w-12 h-12 text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground text-center">
                  Ce fichier ne peut pas être prévisualisé directement.
                </p>
                <a
                  href={fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90"
                >
                  <FileText className="w-4 h-4" />
                  Télécharger le sujet
                </a>
              </div>
            )
          ) : (
            <div className="flex items-center justify-center h-full text-sm text-muted-foreground p-8 text-center">
              Aucun fichier joint à cette évaluation.
            </div>
          )}
        </div>

        {/* Answer area */}
        <div className="w-full lg:w-[380px] shrink-0 flex flex-col overflow-y-auto p-5 gap-4">
          <div>
            <p className="font-semibold text-sm mb-1">Votre réponse</p>
            <p className="text-xs text-muted-foreground mb-3">
              Lisez le sujet à gauche, puis rédigez votre réponse ci-dessous.
            </p>
            <Textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Rédigez votre réponse complète ici..."
              rows={16}
              className="resize-none text-sm"
              disabled={submitting || isExpired}
            />
          </div>
          {error && (
            <div className="flex gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /><span>{error}</span>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="border-t px-6 py-4 bg-card flex items-center justify-between gap-4 shrink-0">
        <p className="text-xs text-muted-foreground">
          {answer.trim().length > 0
            ? `${answer.trim().split(/\s+/).length} mot${answer.trim().split(/\s+/).length > 1 ? "s" : ""} rédigé${answer.trim().split(/\s+/).length > 1 ? "s" : ""}`
            : "Aucune réponse encore"}
        </p>
        <div className="flex gap-3">
          {!isExpired && (
            <Button variant="outline" onClick={onClose} disabled={submitting}>
              Quitter sans soumettre
            </Button>
          )}
          <Button
            onClick={() => handleSubmit(false)}
            disabled={submitting || isExpired}
            className="gap-2"
          >
            {submitting ? <><Loader2 className="w-4 h-4 animate-spin" />Soumission...</> : "Soumettre"}
          </Button>
        </div>
      </div>
    </div>
  );
}


// ─── Evaluation review panel (student, after submission) ─────────────────────

interface ReviewData {
  evaluation: {
    id:         string;
    titre:      string;
    type:       string;
    fichierUrl: string | null;
    questions: Array<{
      id:            string;
      question:      string;
      type:          "mcq" | "open";
      options:       string[];
      correctAnswer: string;
    }>;
  };
  submission: {
    answers:        Record<string, string>;
    score:          number | null;
    teacherComment: string | null;
    submittedAt:    string;
  };
}

interface EvalReviewPanelProps {
  evalId:  string;
  onClose: () => void;
}

function EvalReviewPanel({ evalId, onClose }: EvalReviewPanelProps) {
  const [data,    setData]    = useState<ReviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState("");

  useEffect(() => {
    api.get<ReviewData>(`/evaluations/${evalId}/my-review`)
      .then(setData)
      .catch((e: unknown) => setError((e as Error).message ?? "Erreur de chargement"))
      .finally(() => setLoading(false));
  }, [evalId]);

  const { evaluation, submission } = data ?? {};
  const mcqQuestions = evaluation?.questions.filter((q) => q.type === "mcq") ?? [];
  const correctCount = mcqQuestions.filter(
    (q) => submission?.answers[q.id] === q.correctAnswer
  ).length;

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Eye className="w-5 h-5 text-primary" />
            Correction — {evaluation?.titre ?? "Évaluation"}
          </DialogTitle>
        </DialogHeader>

        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        )}

        {error && (
          <div className="flex gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {data && evaluation && submission && (
          <>
            {/* Score summary */}
            <div className="flex items-center gap-4 p-4 rounded-xl border bg-muted/30 -mt-1 shrink-0">
              <div className={[
                "w-16 h-16 rounded-full flex flex-col items-center justify-center font-bold shrink-0",
                submission.score != null
                  ? submission.score >= 11
                    ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"
                    : "bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300"
                  : "bg-muted text-muted-foreground",
              ].join(" ")}>
                <span className="text-2xl leading-none">
                  {submission.score != null ? submission.score : "–"}
                </span>
                <span className="text-xs font-normal leading-none">/20</span>
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-sm">{evaluation.type}</p>
                {mcqQuestions.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {correctCount}/{mcqQuestions.length} QCM corrects
                  </p>
                )}
                {submission.score == null && (
                  <p className="text-xs text-amber-600 font-medium">En attente de correction</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Soumis le {new Date(submission.submittedAt).toLocaleDateString("fr-FR", {
                    day: "2-digit", month: "long", year: "numeric",
                  })}
                </p>
                {submission.teacherComment && (
                  <div className="mt-2 px-3 py-2 rounded-lg border border-primary/20 bg-primary/5 text-xs text-foreground">
                    <span className="font-medium text-primary">Commentaire du prof :</span> {submission.teacherComment}
                  </div>
                )}
              </div>
            </div>

            {/* File-based eval: show PDF + student's written answer */}
            {evaluation.questions.length === 0 && (
              <div className="flex-1 overflow-y-auto space-y-4 pr-1 py-1">
                {evaluation.fichierUrl && (
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Sujet</p>
                    {evaluation.fichierUrl.toLowerCase().endsWith(".pdf") ? (
                      <iframe
                        src={evaluation.fichierUrl}
                        title="Sujet"
                        className="w-full rounded-lg border"
                        style={{ height: "280px", border: "none" }}
                      />
                    ) : (
                      <a
                        href={evaluation.fichierUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 px-3 py-2 rounded-lg border text-sm text-primary hover:bg-primary/5"
                      >
                        <FileText className="w-4 h-4" /> Télécharger le sujet
                      </a>
                    )}
                  </div>
                )}
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Votre réponse soumise</p>
                  <div className="px-4 py-3 rounded-xl border bg-background text-sm text-foreground min-h-[80px] whitespace-pre-wrap">
                    {submission.answers["open_answer"]
                      ? submission.answers["open_answer"]
                      : <span className="italic text-muted-foreground">Aucune réponse saisie</span>
                    }
                  </div>
                </div>
              </div>
            )}

            {/* Questions-based eval */}
            {evaluation.questions.length > 0 && (
            <div className="flex-1 overflow-y-auto space-y-4 pr-1 py-1">
              {evaluation.questions.map((q, i) => {
                const studentAnswer = submission.answers[q.id] ?? "";
                const isCorrect     = q.type === "mcq" && !!studentAnswer && studentAnswer === q.correctAnswer;
                const isWrong       = q.type === "mcq" && !!studentAnswer && studentAnswer !== q.correctAnswer;
                const notAnswered   = q.type === "mcq" && !studentAnswer;

                return (
                  <div key={q.id} className={[
                    "rounded-xl border p-4 space-y-3",
                    isCorrect    ? "border-green-200 bg-green-50/50 dark:border-green-800 dark:bg-green-950/20" :
                    isWrong      ? "border-red-200 bg-red-50/50 dark:border-red-800 dark:bg-red-950/20" :
                    notAnswered  ? "border-amber-200 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/20" :
                    "bg-card",
                  ].join(" ")}>
                    {/* Question header */}
                    <div className="flex items-start gap-2">
                      {q.type === "mcq" && (
                        isCorrect   ? <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0 mt-0.5" /> :
                        isWrong     ? <AlertCircle  className="w-4 h-4 text-red-500  shrink-0 mt-0.5" /> :
                                      <AlertCircle  className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      )}
                      {q.type === "open" && (
                        <MessageCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      )}
                      <p className="font-semibold text-sm leading-snug">
                        {i + 1}. {q.question}
                      </p>
                    </div>

                    {/* MCQ options */}
                    {q.type === "mcq" && (
                      <div className="space-y-1.5 pl-6">
                        {q.options.map((opt) => {
                          const isStudentChoice  = opt === studentAnswer;
                          const isCorrectChoice  = opt === q.correctAnswer;
                          return (
                            <div key={opt} className={[
                              "flex items-center gap-2 px-3 py-2 rounded-lg border text-sm",
                              isCorrectChoice
                                ? "border-green-400 bg-green-50 text-green-800 font-medium dark:bg-green-950/40 dark:text-green-200 dark:border-green-700"
                                : isStudentChoice
                                ? "border-red-400 bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300 dark:border-red-700"
                                : "border-border bg-background text-muted-foreground",
                            ].join(" ")}>
                              <span className="shrink-0 text-base">
                                {isCorrectChoice ? "✅" : isStudentChoice ? "❌" : "○"}
                              </span>
                              <span className="flex-1">{opt}</span>
                              {isCorrectChoice && (
                                <span className="text-xs text-green-600 dark:text-green-400 shrink-0">
                                  Bonne réponse
                                </span>
                              )}
                              {isStudentChoice && !isCorrectChoice && (
                                <span className="text-xs text-red-500 shrink-0">Votre réponse</span>
                              )}
                            </div>
                          );
                        })}
                        {notAnswered && (
                          <p className="text-xs text-amber-600 italic pl-1 pt-1">
                            ⚠️ Question non répondue
                          </p>
                        )}
                      </div>
                    )}

                    {/* Open question */}
                    {q.type === "open" && (
                      <div className="space-y-3 pl-6">
                        <div className="space-y-1">
                          <p className="text-xs font-medium text-muted-foreground">Votre réponse :</p>
                          <div className="px-3 py-2.5 rounded-lg border bg-background text-sm text-foreground min-h-[44px]">
                            {studentAnswer
                              ? studentAnswer
                              : <span className="italic text-muted-foreground">Aucune réponse saisie</span>
                            }
                          </div>
                        </div>
                        {q.correctAnswer && (
                          <div className="space-y-1">
                            <p className="text-xs font-medium text-green-700 dark:text-green-400">
                              Éléments de réponse attendus :
                            </p>
                            <div className="px-3 py-2.5 rounded-lg border border-green-200 bg-green-50 text-sm text-green-800 dark:bg-green-950/30 dark:text-green-200 dark:border-green-800">
                              {q.correctAnswer}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            )}

            <div className="shrink-0 pt-2 border-t">
              <Button variant="outline" onClick={onClose} className="w-full">Fermer</Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ─── AI Chat Panel ─────────────────────────────────────────────────────────────

interface ChatMessage {
  role:    "user" | "assistant";
  content: string;
}

// ─── AiExplainPanel ─────────────────────────────────────────────────────────
// Slide-in chat panel. The AI auto-explains the selected course on open,
// then the student can ask follow-up questions in the same conversation.

interface AiExplainPanelProps {
  initialCours: Cours | null;
  allCours:     Cours[];
  groupeId:     string;
  onClose:      () => void;
}

function AiExplainPanel({ initialCours, allCours, groupeId, onClose }: AiExplainPanelProps) {
  const GREEN = "#1D9E75";

  const [selectedId, setSelectedId] = useState(initialCours?.id ?? allCours[0]?.id ?? "");
  const [messages, setMessages]     = useState<ChatMessage[]>([]);
  const [input, setInput]           = useState("");
  const [loading, setLoading]       = useState(false);
  // Cache explanations for every course so switching is instant
  const [messagesCache, setMessagesCache] = useState<Record<string, ChatMessage[]>>({});
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll on new messages
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  // When opened in "all courses" mode (initialCours is null), pre-explain every course
  // using for...of so each await is actually awaited (forEach would skip them)
  useEffect(() => {
    if (initialCours !== null || allCours.length === 0) return;
    let cancelled = false;

    async function preloadAll() {
      for (const cours of allCours) {
        if (cancelled) break;
        try {
          const { explanation } = await api.post<{ explanation: string }>(`/cours/${cours.id}/explain-auto`, {});
          if (!cancelled) {
            setMessagesCache((prev) => ({
              ...prev,
              [cours.id]: [{ role: "assistant", content: explanation }],
            }));
          }
        } catch (err) {
          if (!cancelled) {
            setMessagesCache((prev) => ({
              ...prev,
              [cours.id]: [{ role: "assistant", content: `Désolé, impossible de charger l'explication de **${cours.titre}**.` }],
            }));
          }
          console.error("[AiExplainPanel preloadAll]", err);
        }
      }
    }

    preloadAll();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When course changes: use cache if available, otherwise fetch
  useEffect(() => {
    if (!selectedId) return;
    const cours = allCours.find((c) => c.id === selectedId);
    if (!cours) return;

    // Already cached — show immediately
    if (messagesCache[selectedId]) {
      setMessages(messagesCache[selectedId]);
      setInput("");
      return;
    }

    setMessages([]);
    setInput("");
    setLoading(true);

    api.post<{ explanation: string }>(`/cours/${selectedId}/explain-auto`, {})
      .then(({ explanation }) => {
        const msgs: ChatMessage[] = [{ role: "assistant", content: explanation }];
        setMessages(msgs);
        setMessagesCache((prev) => ({ ...prev, [selectedId]: msgs }));
      })
      .catch((err: unknown) => {
        setMessages([{
          role: "assistant",
          content: `Désolé, je n'ai pas pu charger l'explication de **${cours.titre}**. Posez-moi directement une question !`,
        }]);
        console.error("[AiExplainPanel]", err);
      })
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, messagesCache]);

  const handleSend = async () => {
    const msg = input.trim();
    if (!msg || loading) return;
    setInput("");
    const userMsg: ChatMessage = { role: "user", content: msg };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);
    try {
      const history = messages.slice(-8);
      const { reply } = await api.post<{ reply: string }>(
        `/cours/${selectedId}/explain`,
        { message: msg, history }
      );
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch (err: unknown) {
      setMessages((prev) => [...prev, {
        role: "assistant",
        content: `Désolé, une erreur s'est produite : ${(err as Error).message ?? "Erreur inconnue"}`,
      }]);
    } finally {
      setLoading(false);
    }
  };

  const selectedCours = allCours.find((c) => c.id === selectedId);

  return (
    <div className="fixed right-0 top-0 h-full w-[420px] bg-background border-l border-border shadow-2xl flex flex-col z-40">

      {/* Header */}
      <div className="px-4 py-3 border-b shrink-0 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <Brain className="w-4 h-4 shrink-0" style={{ color: GREEN }} />
            <p className="font-semibold text-sm">Tuteur IA</p>
          </div>
          <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Course selector */}
        <Select value={selectedId} onValueChange={setSelectedId}>
          <SelectTrigger className="text-xs h-8">
            <SelectValue placeholder="Choisir un cours" />
          </SelectTrigger>
          <SelectContent>
            {allCours.map((c) => (
              <SelectItem key={c.id} value={c.id} className="text-xs">{c.titre}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {selectedCours && (
          <p className="text-xs text-muted-foreground truncate">
            {selectedCours.chapitre ? `📖 ${selectedCours.chapitre}` : `📚 ${selectedCours.titre}`}
          </p>
        )}
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && !loading && (
          <div className="flex flex-col items-center justify-center h-full text-center gap-3 text-muted-foreground">
            <Brain className="w-10 h-10 opacity-20" />
            <p className="text-sm">Chargement de l'explication...</p>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            {msg.role === "user" ? (
              <div
                className="max-w-[85%] px-3 py-2 rounded-2xl rounded-br-sm text-sm leading-relaxed text-white"
                style={{ background: GREEN }}
              >
                {msg.content}
              </div>
            ) : (
              <div className="max-w-[90%] px-4 py-3 rounded-2xl rounded-bl-sm bg-muted text-foreground
                prose prose-sm dark:prose-invert max-w-none
                [&>*:first-child]:mt-0 [&>*:last-child]:mb-0
                prose-p:my-1 prose-ul:my-1 prose-ol:my-1 prose-li:my-0.5
                prose-headings:my-2 prose-strong:text-foreground
                prose-code:text-[#1D9E75] prose-code:bg-emerald-50 prose-code:px-1 prose-code:rounded prose-code:text-xs
                dark:prose-code:bg-emerald-950/30 dark:prose-code:text-emerald-300">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="px-3 py-2 rounded-2xl rounded-bl-sm bg-muted text-sm text-muted-foreground flex items-center gap-2">
              <span className="flex gap-1">
                <span className="w-1.5 h-1.5 rounded-full animate-bounce [animation-delay:0ms]"   style={{ background: GREEN }} />
                <span className="w-1.5 h-1.5 rounded-full animate-bounce [animation-delay:150ms]" style={{ background: GREEN }} />
                <span className="w-1.5 h-1.5 rounded-full animate-bounce [animation-delay:300ms]" style={{ background: GREEN }} />
              </span>
              <span>En train de réfléchir...</span>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-3 border-t flex gap-2 shrink-0">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
          placeholder="Posez votre question sur ce cours..."
          disabled={loading}
          className="text-sm"
        />
        <Button
          size="icon"
          onClick={handleSend}
          disabled={loading || !input.trim()}
          style={{ background: GREEN }}
        >
          <Send className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

interface AiChatPanelProps {
  cours:     Cours;
  onClose:   () => void;
}

function AiChatPanel({ cours, onClose }: AiChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: `Bonjour ! Je suis votre tuteur pour le cours "${cours.titre}". Posez-moi vos questions !` },
  ]);
  const [input,   setInput]   = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    const msg = input.trim();
    if (!msg || loading) return;
    setInput("");
    const userMsg: ChatMessage = { role: "user", content: msg };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);
    try {
      const history = messages.slice(-8);
      const { reply } = await api.post<{ reply: string }>(
        `/cours/${cours.id}/explain`,
        { message: msg, history }
      );
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch (err: unknown) {
      console.error("[AI Tutor]", err);
      const msg = (err as Error).message ?? "Erreur inconnue";
      setMessages((prev) => [...prev, { role: "assistant", content: `Désolé, une erreur s'est produite : ${msg}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed right-0 top-0 h-full w-96 bg-background border-l border-border shadow-2xl flex flex-col z-40">
      {/* Header */}
      <div className="px-4 py-3 border-b flex items-center justify-between shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Brain className="w-4 h-4 text-violet-500 shrink-0" />
            <p className="font-semibold text-sm truncate">Tuteur IA</p>
          </div>
          <p className="text-xs text-muted-foreground truncate">{cours.titre}</p>
        </div>
        <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" onClick={onClose}>
          <X className="w-4 h-4" />
        </Button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            {msg.role === "user" ? (
              <div className="max-w-[85%] px-3 py-2 rounded-2xl rounded-br-sm text-sm leading-relaxed bg-violet-600 text-white">
                {msg.content}
              </div>
            ) : (
              <div className="max-w-[85%] px-4 py-3 rounded-2xl rounded-bl-sm bg-muted text-foreground prose prose-sm dark:prose-invert max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 prose-p:my-1 prose-ul:my-1 prose-ol:my-1 prose-li:my-0.5 prose-headings:my-2 prose-strong:text-foreground prose-code:text-violet-600 prose-code:bg-violet-50 prose-code:px-1 prose-code:rounded prose-code:text-xs dark:prose-code:bg-violet-950/40 dark:prose-code:text-violet-300">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="px-3 py-2 rounded-2xl rounded-bl-sm bg-muted text-sm text-muted-foreground flex items-center gap-2">
              <span className="flex gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-bounce [animation-delay:0ms]" />
                <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-bounce [animation-delay:150ms]" />
                <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-bounce [animation-delay:300ms]" />
              </span>
              <span>En train de réfléchir...</span>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-3 border-t flex gap-2 shrink-0">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
          placeholder="Posez votre question..."
          disabled={loading}
          className="text-sm"
        />
        <Button size="icon" onClick={handleSend} disabled={loading || !input.trim()}>
          <Send className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

// ââ€â‚¬ââ€â‚¬ââ€â‚¬ Main page ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬

export default function GroupClassroomPage() {
  const { groupeId } = useParams<{ groupeId: string }>();
  const navigate     = useNavigate();
  const user         = useAuthStore((s) => s.user);
  const isTeacher    = user?.role === "teacher";

  // Core data
  const [group,       setGroup]       = useState<Group | null>(null);
  const [cours,       setCours]       = useState<Cours[]>([]);
  const [evaluations, setEvaluations] = useState<EvalSummary[]>([]);
  const [groupQuiz,   setGroupQuiz]   = useState<GroupQuizRecord | null>(null);
  const [activeTab,   setActiveTab]   = useState<Tab>("cours");
  const [loading,     setLoading]     = useState(true);

  // Quiz state
  const [quizLoading,    setQuizLoading]    = useState(false);
  const [quizSubmitting, setQuizSubmitting] = useState(false);
  const [quizError,      setQuizError]      = useState("");
  const [quizAnswers,    setQuizAnswers]    = useState<Record<string, string>>({});
  const [quizResult,     setQuizResult]     = useState<QuizResult | null>(null);
  const [selectedCoursId, setSelectedCoursId] = useState("");

  // Modals
  const [uploadOpen,   setUploadOpen]   = useState(false);
  const [editingCours, setEditingCours] = useState<Cours | null>(null);
  const [evalOpen,     setEvalOpen]     = useState(false);

  // Delete confirms
  const [deleteCours, setDeleteCours]         = useState<Cours | null>(null);
  const [deleteEval,  setDeleteEval]          = useState<EvalSummary | null>(null);

  // AI Chat
  const [chatOpen,  setChatOpen]  = useState(false);
  const [chatCours, setChatCours] = useState<Cours | null>(null);

  // AI Explain panel
  const [explainOpen,  setExplainOpen]  = useState(false);
  const [explainCours, setExplainCours] = useState<Cours | null>(null);

  // Quiz scope
  const [quizScope, setQuizScope] = useState<"one" | "all">("one");

  // Exam mode
  const [examEval,      setExamEval]      = useState<EvalWithQuestions | null>(null);
  const [examResult,    setExamResult]    = useState<{ score: number | null; mcqCorrect: number; mcqTotal: number } | null>(null);
  const [examResultMsg, setExamResultMsg] = useState(false);

  // Eval review (student)
  const [reviewEvalId,    setReviewEvalId]    = useState<string | null>(null);
  // Teacher correction panel
  const [correctionEval,  setCorrectionEval]  = useState<EvalSummary | null>(null);

  // ── Chat state ───────────────────────────────────────────────────────────
  interface GroupMessage {
    id:      string;
    groupeId: string;
    senderId: string;
    content: string;
    sentAt:  string;
    sender:  { id: string; name: string; role: string; avatar: string | null };
  }
  const [chatMessages, setChatMessages] = useState<GroupMessage[]>([]);
  const [chatInput,    setChatInput]    = useState("");
  const [chatLoading,  setChatLoading]  = useState(false);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const socketRef     = useRef<Socket | null>(null);

  // ââ€â‚¬ââ€â‚¬ Load data ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬

  const loadAll = useCallback(async () => {
    if (!groupeId) return;
    setLoading(true);
    try {
      const [g, c, e] = await Promise.all([
        api.get<Group>(`/groups/${groupeId}`),
        coursService.getByGroupe(groupeId),
        api.get<EvalSummary[]>(`/evaluations?groupeId=${groupeId}`),
      ]);

      setGroup(g);
      setCours(c);

      // Attach mySubmission for each eval (student only)
      let evalsWithStatus = e;
      if (!isTeacher && user?.id) {
        evalsWithStatus = await Promise.all(
          e.map(async (ev) => {
            try {
              const detail = await api.get<{ mySubmission?: EvalSummary["mySubmission"] }>(
                `/evaluations/${ev.id}`
              );
              return { ...ev, mySubmission: detail.mySubmission };
            } catch {
              return ev;
            }
          })
        );
      }

      setEvaluations(evalsWithStatus);

      // Optional: latest quiz should never block classroom page rendering.
      const latestQuiz = await api
        .get<GroupQuizRecord>(`/quizzes/group/${groupeId}/latest`)
        .catch(() => null);

      setGroupQuiz(latestQuiz);
      setSelectedCoursId((prev) => prev || c[0]?.id || "");
      setQuizAnswers({});
      setQuizResult(null);
      setQuizError("");
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [groupeId, isTeacher, user?.id]);

  useEffect(() => { loadAll(); }, [loadAll]);

  useEffect(() => {
    if (!cours.length) { setSelectedCoursId(""); return; }
    if (!cours.some((item) => item.id === selectedCoursId)) setSelectedCoursId(cours[0].id);
  }, [cours, selectedCoursId]);

  // ── Socket.io: connect when chat tab is active ───────────────────────────
  useEffect(() => {
    if (activeTab !== "chat" || !groupeId || !user?.id) return;

    // Load history
    const apiBase = (import.meta.env.VITE_API_URL ?? "http://localhost:3001/api").replace(/\/+$/, "");
    const socketOrigin = apiBase.replace(/\/api$/, "");
    setChatLoading(true);
    fetch(`${apiBase}/messages/${groupeId}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    })
      .then((r) => r.json())
      .then((data: GroupMessage[]) => { if (Array.isArray(data)) setChatMessages(data); })
      .catch(console.error)
      .finally(() => setChatLoading(false));

    // Socket connection — must connect to server origin, NOT the /api namespace
    const socket = io(socketOrigin, {
      auth: { token: localStorage.getItem("token") },
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("join_room", { groupeId });
    });

    socket.on("new_message", (msg: GroupMessage) => {
      setChatMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev;
        // Replace optimistic temp message from same sender with same content
        const withoutTemp = prev.filter(
          (m) => !(m.id.startsWith("tmp-") && m.senderId === msg.senderId && m.content === msg.content)
        );
        return [...withoutTemp, msg];
      });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, groupeId, user?.id]);

  // Auto-scroll chat
  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [chatMessages]);

  // ââ€â‚¬ââ€â‚¬ Handlers: cours ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬

  const handleCoursSaved = (saved: Cours) => {
    setCours((prev) => {
      const idx = prev.findIndex((c) => c.id === saved.id);
      return idx >= 0 ? prev.map((c) => (c.id === saved.id ? saved : c)) : [saved, ...prev];
    });
  };

  const handleCoursDelete = async (c: Cours) => {
    try { await coursService.remove(c.id); setCours((prev) => prev.filter((x) => x.id !== c.id)); }
    catch (err) { console.error(err); }
    setDeleteCours(null);
  };

  // ââ€â‚¬ââ€â‚¬ Handlers: evaluations ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬

  const handleEvalSaved = (e: Evaluation) => {
    setEvaluations((prev) => [e as EvalSummary, ...prev]);
  };

  const handleEvalDelete = async (e: EvalSummary) => {
    try { await api.del(`/evaluations/${e.id}`); setEvaluations((prev) => prev.filter((x) => x.id !== e.id)); }
    catch (err) { console.error(err); }
    setDeleteEval(null);
  };

  // ââ€â‚¬ââ€â‚¬ Handler: start exam ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬

  const handleCommencer = async (e: EvalSummary) => {
    try {
      const detail = await api.get<EvalWithQuestions>(`/evaluations/${e.id}`);
      setExamEval(detail);
    } catch (err) {
      console.error(err);
    }
  };

  const handleExamSubmitted = (result: { score: number | null; mcqCorrect: number; mcqTotal: number }) => {
    setExamResult(result);
    setExamEval(null);
    setExamResultMsg(true);
    // Refresh evaluations to update status
    loadAll();
  };

  // ââ€â‚¬ââ€â‚¬ Handlers: quiz ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬

  const handleGenerateQuiz = async () => {
    if (!groupeId || !selectedCoursId) return;
    setQuizLoading(true); setQuizError("");
    try {
      const generated = await api.post<{ quizId: string; titre: string; questions: QuizQuestion[] }>(
        `/quizzes/group/${groupeId}/generate-from-cours`,
        { coursId: selectedCoursId }
      );
      setGroupQuiz({ id: generated.quizId, title: generated.titre, questions: generated.questions });
      setQuizAnswers({}); setQuizResult(null);
      setActiveTab("quiz");
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : "Erreur lors de la génération du quiz");
    } finally {
      setQuizLoading(false);
    }
  };

  const handleQuizSubmit = async () => {
    if (!groupQuiz) return;
    setQuizSubmitting(true);
    try {
      const result = await api.post<QuizResult>(`/quizzes/${groupQuiz.id}/evaluate`, { answers: quizAnswers });
      setQuizResult(result);
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : "Erreur lors de la correction");
    } finally { setQuizSubmitting(false); }
  };

  const handleQuizReset = () => { setQuizAnswers({}); setQuizResult(null); setQuizError(""); };

  const handleGenerateAllCoursesQuiz = async () => {
    if (!groupeId) return;
    setQuizLoading(true); setQuizError("");
    try {
      const generated = await api.post<{ quizId: string; titre: string; questions: QuizQuestion[] }>(
        `/quizzes/group/${groupeId}/generate-from-all-courses`, {}
      );
      setGroupQuiz({ id: generated.quizId, title: generated.titre, questions: generated.questions });
      setQuizAnswers({}); setQuizResult(null);
      setActiveTab("quiz");
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : "Erreur lors de la generation du quiz global");
    } finally {
      setQuizLoading(false);
    }
  };

  // ── Handler: chat send ────────────────────────────────────────────────────
  const handleChatSend = () => {
    const content = chatInput.trim();
    if (!content || !socketRef.current || !groupeId || !user?.id) return;
    socketRef.current.emit("send_message", { groupeId, senderId: user.id, content });
    // Optimistic update: show message immediately for sender
    setChatMessages((prev) => [
      ...prev,
      {
        id: `tmp-${Date.now()}`,
        groupeId,
        senderId: user.id,
        content,
        sentAt: new Date().toISOString(),
        sender: { id: user.id, name: user.name ?? "", role: user.role ?? "", avatar: (user as any).avatar ?? null },
      } as GroupMessage,
    ]);
    setChatInput("");
  };

  // ââ€â‚¬ââ€â‚¬ Navigation ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬

  const goBack = () => navigate(isTeacher ? "/teacher/groups" : "/student/groups");

  const TABS = isTeacher ? TEACHER_TABS : STUDENT_TABS;

  // ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-pulse text-muted-foreground text-sm">Chargementââ‚¬Â¦</div>
      </div>
    );
  }

  if (!group) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <p className="text-muted-foreground">Groupe introuvable.</p>
        <Button variant="outline" onClick={goBack}>Retour</Button>
      </div>
    );
  }

  const students = group.students ?? [];

  return (
    <>
    {/* Exam overlay (fullscreen) */}
    {examEval && (
      examEval.questions && examEval.questions.length > 0 ? (
        <ExamMode
          evaluation={examEval}
          onClose={() => setExamEval(null)}
          onSubmitted={handleExamSubmitted}
        />
      ) : (
        <FileExamMode
          evaluation={examEval}
          onClose={() => setExamEval(null)}
          onSubmitted={handleExamSubmitted}
        />
      )
    )}

    {/* AI Explain panel (slide-in from right) */}
    {explainOpen && (
      <AiExplainPanel
        initialCours={explainCours}
        allCours={cours}
        groupeId={groupeId ?? ""}
        onClose={() => { setExplainOpen(false); setExplainCours(null); }}
      />
    )}

    {/* AI Chat panel (slide-in from right) */}
    {chatOpen && chatCours && (
      <AiChatPanel cours={chatCours} onClose={() => { setChatOpen(false); setChatCours(null); }} />
    )}

    {/* Eval review modal (student) */}
    {reviewEvalId && (
      <EvalReviewPanel evalId={reviewEvalId} onClose={() => setReviewEvalId(null)} />
    )}

    {/* Teacher correction panel */}
    {correctionEval && (
      <TeacherCorrectionPanel
        evaluation={correctionEval}
        onClose={() => setCorrectionEval(null)}
        onGraded={() => loadAll()}
      />
    )}

    <div className="max-w-4xl mx-auto space-y-6 pb-12">

      {/* ââ€â‚¬ââ€â‚¬ Header ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ */}
      <div className="space-y-4">
        <Button
          variant="ghost"
          size="sm"
          className="gap-2 text-muted-foreground -ml-2"
          onClick={goBack}
        >
          <ArrowLeft className="w-4 h-4" />
          Retour aux groupes
        </Button>

        <div className="rounded-xl bg-gradient-to-r from-primary/10 to-primary/5 border border-primary/20 p-5 space-y-3">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="space-y-1">
              <h1 className="text-xl font-bold text-foreground">{group.name}</h1>
              <p className="text-sm text-muted-foreground">{group.teacherName}</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge className="text-sm px-3 py-1">{group.matiere}</Badge>
              {group.niveau && (
                <Badge variant="outline" className="text-xs">{group.niveau}</Badge>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4 flex-wrap text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Users className="w-4 h-4" />
              {students.length} élève{students.length !== 1 ? "s" : ""}
            </span>
            {isTeacher && group.code && (
              <div className="flex items-center gap-2">
                <span>Code :</span>
                <CopyCodeChip code={group.code} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ââ€â‚¬ââ€â‚¬ Tab bar ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ */}
      <div className="flex gap-1 border-b pb-0">
        {TABS.map(({ key, label, icon: Icon, emoji }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={[
              "flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors",
              activeTab === key
                ? "bg-background border border-b-background text-primary -mb-px z-10"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
            ].join(" ")}
          >
            {emoji ? <span>{emoji}</span> : <Icon className="w-4 h-4" />}
            {label}
          </button>
        ))}
      </div>

      {/* ââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Â */}
      {/* Tab 1: Cours                                                   */}
      {/* ââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Â */}
      {activeTab === "cours" && (
        <div className="space-y-4">
          {isTeacher && (
            <div className="flex justify-end">
              <Button
                onClick={() => { setEditingCours(null); setUploadOpen(true); }}
                className="gap-2"
              >
                <Plus className="w-4 h-4" />
                Ajouter un cours
              </Button>
            </div>
          )}

          {cours.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <BookOpen className="w-12 h-12 text-muted-foreground/40 mb-3" />
              <p className="text-muted-foreground text-sm">
                {isTeacher
                  ? "Aucun cours publie. Cliquez sur \"Ajouter un cours\" pour commencer."
                  : "Aucun cours disponible pour ce groupe."}
              </p>
            </div>
          ) : (
            <>
              {/* Green "Explain all courses" banner — students only */}
              {!isTeacher && (
                <div
                  className="flex items-center justify-between gap-4 rounded-xl p-4 text-white"
                  style={{ background: "linear-gradient(135deg, #1D9E75 0%, #15795a 100%)" }}
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm">Tuteur IA — tous les cours</p>
                    <p className="text-xs opacity-85 mt-0.5 truncate">
                      Obtenez une explication + chat pour chaque cours du groupe
                    </p>
                  </div>
                  <button
                    onClick={() => { setExplainCours(null); setExplainOpen(true); }}
                    className="shrink-0 flex items-center gap-2 px-4 py-2 rounded-lg bg-white/20 hover:bg-white/30 transition-colors text-sm font-semibold"
                  >
                    <Brain className="w-4 h-4" />
                    Expliquer les cours
                  </button>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                {cours.map((c) => (
                  <CoursCard
                    key={c.id}
                    cours={c}
                    isTeacher={isTeacher}
                    onEdit={(c) => { setEditingCours(c); setUploadOpen(true); }}
                    onDelete={(c) => setDeleteCours(c)}
                    onExplain={!isTeacher ? (c) => { setExplainCours(c); setExplainOpen(true); } : undefined}
                  />
                ))}
              </div>
            </>
          )}
          {/* Quiz banners — students only */}
          {cours.length > 0 && !isTeacher && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-0.5">Quiz IA</p>

              {/* Card 1: quiz on ONE course */}
              <div className="rounded-xl border bg-card p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Brain className="w-4 h-4" style={{ color: "#1D9E75" }} />
                  <p className="font-semibold text-sm">Quiz sur un cours</p>
                </div>
                <Select value={selectedCoursId} onValueChange={setSelectedCoursId}>
                  <SelectTrigger className="text-sm">
                    <SelectValue placeholder="Choisir un cours" />
                  </SelectTrigger>
                  <SelectContent>
                    {cours.map((item) => (
                      <SelectItem key={item.id} value={item.id}>{item.titre}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="flex justify-end">
                  <Button
                    onClick={handleGenerateQuiz}
                    disabled={quizLoading || !selectedCoursId}
                    className="gap-2 text-sm"
                    style={{ background: "#1D9E75" }}
                  >
                    <Brain className="w-4 h-4" />
                    {quizLoading ? "Génération..." : "Générer le quiz"}
                  </Button>
                </div>
              </div>

              {/* Card 2: quiz on ALL courses */}
              <div
                className="rounded-xl p-4 text-white flex items-center justify-between gap-4"
                style={{ background: "linear-gradient(135deg, #185FA5 0%, #0f3f70 100%)" }}
              >
                <div className="min-w-0">
                  <p className="font-semibold text-sm">Quiz sur tous les cours</p>
                  <p className="text-xs opacity-85 mt-0.5">
                    {cours.length} cours · questions et réponses mélangées · ordre aléatoire
                  </p>
                </div>
                <button
                  onClick={handleGenerateAllCoursesQuiz}
                  disabled={quizLoading}
                  className="shrink-0 flex items-center gap-2 px-4 py-2 rounded-lg bg-white/20 hover:bg-white/30 transition-colors text-sm font-semibold disabled:opacity-50"
                >
                  <Brain className="w-4 h-4" />
                  {quizLoading ? "Génération..." : "Lancer"}
                </button>
              </div>

              {quizError && activeTab === "cours" && (
                <div className="flex gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{quizError}</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Â */}
      {/* Tab 2: Évaluations                                            */}
      {/* ââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Â */}
      {activeTab === "evaluations" && (
        <div className="space-y-4">
          {/* Exam result notification */}
          {examResultMsg && examResult && (
            <div className="flex items-center justify-between p-4 rounded-xl border bg-card">
              <div className="space-y-0.5">
                <p className="font-medium text-sm">Examen soumis !</p>
                <p className="text-sm text-muted-foreground">
                  Score: {examResult.score !== null ? `${examResult.score}/20` : "En attente"}
                  {examResult.mcqTotal > 0 && ` ÂÂ· ${examResult.mcqCorrect}/${examResult.mcqTotal} QCM corrects`}
                </p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setExamResultMsg(false)}>âÅ“â€¢</Button>
            </div>
          )}

          {isTeacher && (
            <div className="flex justify-end">
              <Button onClick={() => setEvalOpen(true)} className="gap-2">
                <Plus className="w-4 h-4" />
                Créer une évaluation
              </Button>
            </div>
          )}

          {evaluations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <ClipboardList className="w-12 h-12 text-muted-foreground/40 mb-3" />
              <p className="text-muted-foreground text-sm">
                {isTeacher
                  ? "Aucune évaluation créée pour ce groupe."
                  : "Aucune évaluation disponible."}
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {isTeacher
                ? evaluations.map((e) => (
                    <TeacherEvalCard
                      key={e.id}
                      evaluation={e}
                      onDelete={() => setDeleteEval(e)}
                      onCorrection={() => setCorrectionEval(e)}
                    />
                  ))
                : evaluations.map((e) => (
                    <StudentEvalCard
                      key={e.id}
                      evaluation={e}
                      onCommencer={() => handleCommencer(e)}
                      onReview={() => setReviewEvalId(e.id)}
                    />
                  ))
              }
            </div>
          )}
        </div>
      )}

      {/* ââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Â */}
      {/* Tab 3: Quiz (student only)                                     */}
      {/* ââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Â */}
      {activeTab === "quiz" && (
        <div className="space-y-4">
          {quizError && (
            <div className="flex gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{quizError}</span>
            </div>
          )}

          <GroupQuizPanel
            quiz={groupQuiz}
            isTeacher={isTeacher}
            answers={quizAnswers}
            result={quizResult}
            quizSubmitting={quizSubmitting}
            onAnswerChange={(questionId, answer) => {
              setQuizAnswers((prev) => ({ ...prev, [questionId]: answer }));
            }}
            onSubmit={handleQuizSubmit}
            onReset={handleQuizReset}
          />
        </div>
      )}

      {/* ââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Â */}
      {/* Tab 4: Membres                                                 */}
      {/* ââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Âââ€¢Â */}
      {activeTab === "chat" && (
        <div className="flex flex-col rounded-xl border bg-card overflow-hidden" style={{ height: "540px" }}>
          {/* Chat header */}
          <div className="px-4 py-3 border-b bg-gradient-to-r from-primary/10 to-primary/5 flex items-center gap-2 shrink-0">
            <MessageCircle className="w-4 h-4 text-primary" />
            <span className="font-semibold text-sm">Chat du groupe</span>
            <span className="text-xs text-muted-foreground ml-auto">
              {group.name}
            </span>
          </div>

          {/* Messages area */}
          <div ref={chatScrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
            {chatLoading && (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            )}

            {!chatLoading && chatMessages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full gap-3 text-center text-muted-foreground">
                <MessageCircle className="w-10 h-10 opacity-20" />
                <p className="text-sm">Aucun message pour l&apos;instant. Soyez le premier !</p>
              </div>
            )}

            {chatMessages.map((msg) => {
              const isMe      = msg.sender.id === user?.id;
              const isProf    = msg.sender.role === "teacher";
              const initials  = msg.sender.name
                .split(" ")
                .map((n: string) => n[0] ?? "")
                .join("")
                .toUpperCase()
                .slice(0, 2);
              const timeStr   = new Date(msg.sentAt).toLocaleTimeString("fr-FR", {
                hour: "2-digit", minute: "2-digit",
              });

              if (isMe) {
                return (
                  <div key={msg.id} className="flex justify-end gap-2">
                    <div className="max-w-[70%] space-y-1">
                      <p className="text-xs text-muted-foreground text-right">{timeStr}</p>
                      <div
                        className="px-3 py-2 rounded-2xl rounded-br-sm text-sm text-white leading-relaxed"
                        style={{ background: "#3B4BC8" }}
                      >
                        {msg.content}
                      </div>
                    </div>
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 self-end"
                      style={{ background: "#3B4BC8" }}
                    >
                      {initials}
                    </div>
                  </div>
                );
              }

              return (
                <div key={msg.id} className="flex gap-2">
                  <div
                    className={[
                      "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 self-end",
                      isProf
                        ? "text-white"
                        : "bg-muted text-muted-foreground",
                    ].join(" ")}
                    style={isProf ? { background: "#3B4BC8" } : {}}
                  >
                    {initials}
                  </div>
                  <div className="max-w-[70%] space-y-1">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-medium text-foreground">
                        {msg.sender.name}
                      </p>
                      {isProf && (
                        <span className="text-xs" aria-label="professeur">{"👑"}</span>
                      )}
                      <p className="text-xs text-muted-foreground">{timeStr}</p>
                    </div>
                    <div
                      className={[
                        "px-3 py-2 rounded-2xl rounded-bl-sm text-sm leading-relaxed",
                        isProf
                          ? "text-white"
                          : "bg-muted text-foreground",
                      ].join(" ")}
                      style={isProf ? { background: "#3B4BC8" } : {}}
                    >
                      {msg.content}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Input area */}
          <div className="p-3 border-t flex gap-2 shrink-0">
            <Input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleChatSend();
                }
              }}
              placeholder="Ecrivez un message..."
              className="text-sm"
            />
            <Button
              size="icon"
              onClick={handleChatSend}
              disabled={!chatInput.trim()}
              style={{ background: "#3B4BC8" }}
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* ââ€â‚¬ââ€â‚¬ââ€â‚¬ Upload modal ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ */}
      <UploadModal
        open={uploadOpen}
        groupeId={groupeId!}
        editingCours={editingCours}
        onClose={() => { setUploadOpen(false); setEditingCours(null); }}
        onSaved={handleCoursSaved}
      />

      {/* ââ€â‚¬ââ€â‚¬ââ€â‚¬ Eval create modal ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ */}
      {isTeacher && group && user && (
        <EvalModal
          open={evalOpen}
          group={group}
          teacherId={user.id}
          onClose={() => setEvalOpen(false)}
          onSaved={handleEvalSaved}
        />
      )}

      {/* ââ€â‚¬ââ€â‚¬ââ€â‚¬ Delete cours confirm ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ */}
      <AlertDialog
        open={!!deleteCours}
        onOpenChange={(v) => { if (!v) setDeleteCours(null); }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce cours ?</AlertDialogTitle>
            <AlertDialogDescription>
              « {deleteCours?.titre} » sera supprimé définitivement, y compris le fichier associé.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={() => deleteCours && handleCoursDelete(deleteCours)}
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ââ€â‚¬ââ€â‚¬ââ€â‚¬ Delete eval confirm ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ââ€â‚¬ */}
      <AlertDialog
        open={!!deleteEval}
        onOpenChange={(v) => { if (!v) setDeleteEval(null); }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer cette évaluation ?</AlertDialogTitle>
            <AlertDialogDescription>
              « {deleteEval?.titre} » sera supprimée définitivement.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={() => deleteEval && handleEvalDelete(deleteEval)}
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
    </>
  );
}




