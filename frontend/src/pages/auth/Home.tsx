import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  GraduationCap, Users, BookOpen, Brain, Award, Star, MessageCircle,
  ChevronDown, ArrowRight, Sparkles, Trophy, Target, Heart, Zap,
  CheckCircle, Phone, Mail, MapPin, Facebook, Instagram,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

import heroImg from "@/assets/hero-education.jpg";
import photoClassroom from "@/assets/photo-classroom.jpg";
import photoLibrary from "@/assets/photo-library.jpg";
import photoSuccess from "@/assets/photo-success.jpg";
import illusTeacher from "@/assets/illus-teacher.png";

import illusStudent from "@/assets/illus-student.png";

/* ── Helpers ────────────────────────────────────────────── */
const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 40 } as const,
  whileInView: { opacity: 1, y: 0 } as const,
  viewport: { once: true, margin: "-60px" } as const,
  transition: { duration: 0.7, delay, ease: "easeOut" } as const,
});

const CurvedDivider = ({ className = "text-white dark:text-slate-900", flip = false }: { className?: string; flip?: boolean }) => (
  <div className={`w-full overflow-hidden leading-[0] ${flip ? "rotate-180" : ""} ${className}`}>
    <svg viewBox="0 0 1440 100" preserveAspectRatio="none" className="w-full h-16 md:h-24">
      <path d="M0,60 C360,120 1080,0 1440,60 L1440,100 L0,100Z" fill="currentColor" />
    </svg>
  </div>
);

/* ══════════════════════════════════════════════════════════
   SECTION 1 — HERO
   ══════════════════════════════════════════════════════════ */
function HeroSection({ onScrollTo }: { onScrollTo: (id: string) => void }) {
  const nav = useNavigate();
  const photos = [
    { src: photoClassroom, alt: "Salle de classe", rotate: -6, top: "8%", left: "2%" },
    { src: photoLibrary,   alt: "Bibliothèque",   rotate: 5,  top: "4%", left: "34%" },
    { src: photoSuccess,   alt: "Diplômés",        rotate: -4, top: "12%", left: "66%" },
  ];

  return (
    <section id="hero" className="relative overflow-hidden bg-gradient-to-b from-violet-50 via-white to-white dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 pt-8 pb-0">
      {/* Decorative blobs */}
      <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-violet-200/40 dark:bg-violet-800/20 blur-3xl" />
      <div className="absolute -bottom-20 -left-20 w-80 h-80 rounded-full bg-pink-200/30 dark:bg-pink-800/15 blur-3xl" />
      <div className="absolute top-1/3 right-1/4 w-64 h-64 rounded-full bg-amber-200/25 dark:bg-amber-800/15 blur-3xl" />

      <div className="max-w-7xl mx-auto px-4 md:px-8">
        {/* Badge */}
        <motion.div {...fadeUp()} className="flex justify-center mb-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-violet-100 dark:bg-violet-900/50 px-5 py-2 text-sm font-semibold text-violet-700 dark:text-violet-300 shadow-sm">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            Plus de 500 familles nous font confiance
          </span>
        </motion.div>

        {/* Headline */}
        <motion.h1
          {...fadeUp(0.1)}
          className="text-center text-4xl sm:text-5xl md:text-7xl font-black leading-[1.1] text-slate-900 dark:text-white mb-6"
          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
        >
          Connecter les{" "}
          <span className="text-violet-600 dark:text-violet-400">enseignants</span>,{" "}
          les <span className="text-emerald-500 dark:text-emerald-400">familles</span>{" "}
          et les <span className="text-amber-500 dark:text-amber-400">élèves</span>
        </motion.h1>

        <motion.p {...fadeUp(0.2)} className="text-center text-lg md:text-xl text-slate-600 dark:text-slate-300 max-w-3xl mx-auto mb-10 leading-relaxed">
          EduCentre accompagne chaque élève vers la réussite grâce à un suivi personnalisé par l'IA,
          des enseignants passionnés et une communication fluide entre toute la communauté éducative.
        </motion.p>

        {/* CTA */}
        <motion.div {...fadeUp(0.3)} className="flex flex-wrap justify-center gap-4 mb-14">
          <Button size="lg" className="rounded-full px-8 gap-2 bg-violet-600 hover:bg-violet-700 shadow-lg shadow-violet-300/40 dark:shadow-violet-900/40 text-base text-white"
            onClick={() => nav("/signup")}>
            Commencer gratuitement <ArrowRight className="h-4 w-4" />
          </Button>
          <Button size="lg" variant="outline" className="rounded-full px-8 text-base border-slate-300 dark:border-slate-600 dark:text-slate-200" onClick={() => onScrollTo("features")}>
            Découvrir
          </Button>
        </motion.div>

        {/* Floating photo cards */}
        <div className="relative h-56 sm:h-72 md:h-96 max-w-5xl mx-auto">
          {photos.map((p, i) => (
            <motion.div
              key={p.alt}
              className="absolute w-[30%] rounded-[1.5rem] overflow-hidden shadow-2xl ring-4 ring-white dark:ring-slate-700"
              style={{ top: p.top, left: p.left, rotate: `${p.rotate}deg` }}
              initial={{ opacity: 0, y: 60, scale: 0.85 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.4 + i * 0.15, ease: "easeOut" }}
              whileHover={{ y: -12, rotate: 0, scale: 1.04 }}
            >
              <img src={p.src} alt={p.alt} className="w-full h-full object-cover aspect-[4/3]" loading="lazy" />
            </motion.div>
          ))}
          {/* Big center image behind */}
          <motion.div
            className="absolute w-[50%] left-[25%] top-[15%] rounded-[2rem] overflow-hidden shadow-xl ring-4 ring-white dark:ring-slate-700 -z-10 opacity-80"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 0.8, scale: 1 }}
            transition={{ duration: 1, delay: 0.3 }}
          >
            <img src={heroImg} alt="Éducation" className="w-full object-cover aspect-video" loading="lazy" />
          </motion.div>
        </div>
      </div>

      <CurvedDivider className="text-[#f3f0ff] dark:text-slate-800" />
    </section>
  );
}

/* ══════════════════════════════════════════════════════════
   SECTION 2 — STATS RAINBOW BAR
   ══════════════════════════════════════════════════════════ */
const statItems = [
  { icon: Users,         label: "Élèves inscrits",  value: "500+",  bg: "bg-violet-100 text-violet-600 dark:bg-violet-900/40 dark:text-violet-400" },
  { icon: GraduationCap, label: "Enseignants",       value: "30+",   bg: "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400" },
  { icon: BookOpen,      label: "Matières",          value: "15+",   bg: "bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-400" },
  { icon: Award,         label: "Taux de réussite",  value: "95%",   bg: "bg-pink-100 text-pink-600 dark:bg-pink-900/40 dark:text-pink-400" },
];

function StatsBar() {
  return (
    <section className="bg-[#f3f0ff] dark:bg-slate-800 py-14">
      <div className="max-w-6xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-6">
        {statItems.map((s, i) => (
          <motion.div
            key={s.label}
            {...fadeUp(i * 0.1)}
            className="flex flex-col items-center gap-3 bg-white dark:bg-slate-900/80 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow"
            whileHover={{ y: -6 }}
          >
            <div className={`w-14 h-14 rounded-2xl ${s.bg} flex items-center justify-center`}>
              <s.icon className="h-7 w-7" />
            </div>
            <span className="text-3xl font-black text-slate-900 dark:text-white">{s.value}</span>
            <span className="text-sm text-slate-500 dark:text-slate-400 font-medium">{s.label}</span>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════════════════════
   SECTION 3 — STORYTELLING FEATURES
   ══════════════════════════════════════════════════════════ */
const features = [
  {
    id: "teachers",
    icon: BookOpen,
    iconBg: "bg-rose-500",
    badge: "Pour les enseignants",
    title: "Des cours plus fluides, plus vivants",
    text: "Tout est prêt pour enseigner vite et bien.",
    tags: ["Présence rapide", "Quiz IA", "Suivi clair"],
    statLabel: "Temps gagné",
    statValue: "8h / semaine",
    img: illusTeacher,
    bg: "bg-rose-50 dark:bg-rose-950/30",
    glow: "from-rose-400/35 to-orange-300/20",
    quick: "Vue enseignant moderne et simple",
  },

  {
    id: "students",
    icon: Zap,
    iconBg: "bg-violet-500",
    badge: "Pour les élèves",
    title: "Apprendre devient motivant",
    text: "Des objectifs courts et des progrès visibles.",
    tags: ["Objectifs simples", "Progression live", "Défis fun"],
    statLabel: "Engagement",
    statValue: "+35%",
    img: illusStudent,
    bg: "bg-violet-50 dark:bg-violet-950/30",
    glow: "from-violet-400/35 to-fuchsia-300/20",
    quick: "Une expérience élève plus fun",
  },
];

function StorytellingFeatures() {
  return (
    <section id="features" className="relative overflow-hidden bg-white dark:bg-slate-900 py-16 md:py-24">
      <div className="absolute inset-0 pointer-events-none">
        <motion.div
          className="absolute -top-20 left-[10%] w-72 h-72 rounded-full bg-rose-200/30 dark:bg-rose-700/10 blur-3xl"
          animate={{ y: [0, -18, 0], x: [0, 10, 0] }}
          transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute top-[26%] right-[8%] w-80 h-80 rounded-full bg-emerald-200/25 dark:bg-emerald-700/10 blur-3xl"
          animate={{ y: [0, 20, 0], x: [0, -10, 0] }}
          transition={{ duration: 13, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute bottom-0 left-[40%] w-72 h-72 rounded-full bg-violet-200/25 dark:bg-violet-700/10 blur-3xl"
          animate={{ y: [0, -16, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 space-y-12 md:space-y-20">
        <motion.div {...fadeUp()} className="text-center">
          <h2 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white mb-4" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            Une expérience pensée pour <span className="text-violet-600 dark:text-violet-400">chaque profil</span>
          </h2>
          <p className="text-lg text-slate-600 dark:text-slate-300 max-w-3xl mx-auto leading-relaxed">
            Plus qu'une liste de fonctionnalités: un environnement vivant, visuel et utile pour enseigner, suivre et progresser avec plaisir.
          </p>
        </motion.div>

        {features.map((f, idx) => {
          const Icon = f.icon;
          const reverse = idx % 2 !== 0;
          return (
            <motion.article
              key={f.id}
              initial={{ opacity: 0, y: 45 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.75, delay: idx * 0.08 }}
              whileHover={{ y: -4 }}
              className={`relative rounded-[2.5rem] ${f.bg} overflow-hidden p-8 md:p-14 shadow-[0_20px_70px_-38px_rgba(15,23,42,0.4)]`}
            >
              <div className="absolute -top-16 -left-16 w-56 h-56 rounded-full bg-white/40 dark:bg-white/5 blur-2xl" />
              <div className="absolute -bottom-10 -right-10 w-44 h-44 rounded-full bg-white/30 dark:bg-white/5 blur-2xl" />
              <div className={`absolute inset-x-8 md:inset-x-14 top-0 h-28 bg-gradient-to-r ${f.glow} blur-2xl opacity-80`} />

              <div className="relative z-10 grid md:grid-cols-2 gap-10 items-center">
                <div className={reverse ? "md:order-2" : ""}>
                  <div className={`inline-flex items-center justify-center w-14 h-14 rounded-2xl ${f.iconBg} text-white mb-5 shadow-lg`}>
                    <Icon className="h-7 w-7" />
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2 block">{f.badge}</span>
                  <h3 className="text-2xl md:text-4xl font-black text-slate-900 dark:text-white leading-tight mb-4" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                    {f.title}
                  </h3>
                  <p className="text-base md:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-md mb-5">{f.text}</p>

                  <div className="flex flex-wrap gap-2 mb-7">
                    {f.tags.map((tag) => (
                      <span key={tag} className="px-3 py-1.5 rounded-full text-sm font-semibold bg-white/85 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 border border-white/80 dark:border-white/10">
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="inline-flex items-center gap-3 rounded-2xl bg-white/80 dark:bg-slate-900/70 px-4 py-3 border border-white/80 dark:border-white/10 shadow-sm">
                    <Trophy className="h-5 w-5 text-amber-500" />
                    <span className="text-sm text-slate-500 dark:text-slate-400">{f.statLabel}</span>
                    <span className="text-lg font-extrabold text-slate-900 dark:text-white">{f.statValue}</span>
                  </div>
                </div>
                <div className={reverse ? "md:order-1" : ""}>
                  <motion.div
                    whileHover={{ scale: 1.03, rotate: reverse ? -1 : 1 }}
                    transition={{ duration: 0.3 }}
                    className="relative rounded-[2rem] overflow-hidden shadow-xl ring-4 ring-white dark:ring-slate-700"
                  >
                    <img src={f.img} alt={f.title} className="w-full h-64 md:h-80 object-cover" loading="lazy" />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-transparent" />
                    <motion.div
                      className="absolute bottom-4 left-4 right-4 rounded-xl bg-white/90 dark:bg-slate-900/80 backdrop-blur px-4 py-3 border border-white/80 dark:border-white/10"
                      initial={{ y: 12, opacity: 0 }}
                      whileInView={{ y: 0, opacity: 1 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.2 + idx * 0.1 }}
                    >
                      <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Nouveau design</p>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{f.quick}</p>
                    </motion.div>
                  </motion.div>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════════════════════
   SECTION 4 — AI LEARNING PATH
   ══════════════════════════════════════════════════════════ */
function AISection() {
  const items = [
    { icon: Brain,          color: "bg-violet-500", title: "Diagnostic intelligent",  text: "L'IA analyse les forces et faiblesses de chaque élève automatiquement." },
    { icon: Target,         color: "bg-emerald-500", title: "Parcours personnalisé",  text: "Des recommandations sur mesure adaptées au rythme de chaque apprenant." },
    { icon: Sparkles,       color: "bg-amber-500",  title: "Quiz adaptatifs",         text: "Des évaluations qui s'ajustent en temps réel au niveau de l'élève." },
    { icon: MessageCircle,  color: "bg-pink-500",   title: "Alertes proactives",      text: "Les enseignants sont alertés dès qu'un élève décroche." },
  ];

  return (
    <section className="relative overflow-hidden">
      <CurvedDivider className="text-[#ede9fe] dark:text-slate-800" flip />
      <div className="bg-[#ede9fe] dark:bg-slate-800 py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <motion.div {...fadeUp()} className="text-center mb-14">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-violet-600 text-white mb-4 mx-auto">
              <Brain className="h-8 w-8" />
            </div>
            <h2 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white mb-4" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              L'intelligence artificielle au service de l'éducation
            </h2>
            <p className="text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
              Notre IA analyse, recommande et adapte le parcours de chaque élève pour une progression optimale.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {items.map((item, i) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  {...fadeUp(i * 0.1)}
                  whileHover={{ y: -8 }}
                  className="bg-white dark:bg-slate-900/80 rounded-3xl p-7 shadow-sm hover:shadow-lg transition-all"
                >
                  <div className={`w-12 h-12 rounded-xl ${item.color} text-white flex items-center justify-center mb-4`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-lg mb-2">{item.title}</h4>
                  <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">{item.text}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
      <CurvedDivider className="text-white dark:text-slate-900" />
    </section>
  );
}

/* ══════════════════════════════════════════════════════════
   SECTION 5 — GAMIFICATION / REWARDS
   ══════════════════════════════════════════════════════════ */
function RewardsSection() {
  const badges = [
    { emoji: "🏆", label: "Champion du quiz",    color: "bg-amber-100 border-amber-300 dark:bg-amber-900/30 dark:border-amber-700" },
    { emoji: "🌟", label: "Étoile de la semaine", color: "bg-violet-100 border-violet-300 dark:bg-violet-900/30 dark:border-violet-700" },
    { emoji: "📚", label: "Lecteur assidu",       color: "bg-emerald-100 border-emerald-300 dark:bg-emerald-900/30 dark:border-emerald-700" },
    { emoji: "🎯", label: "Objectif atteint",     color: "bg-rose-100 border-rose-300 dark:bg-rose-900/30 dark:border-rose-700" },
    { emoji: "🔥", label: "Série parfaite",       color: "bg-orange-100 border-orange-300 dark:bg-orange-900/30 dark:border-orange-700" },
    { emoji: "💎", label: "Excellence",            color: "bg-sky-100 border-sky-300 dark:bg-sky-900/30 dark:border-sky-700" },
  ];

  return (
    <section className="bg-white dark:bg-slate-900 py-16 md:py-24">
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <motion.div {...fadeUp()}>
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-500 text-white mb-5">
              <Trophy className="h-7 w-7" />
            </div>
            <h2 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white leading-tight mb-5" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Récompenses et motivation
            </h2>
            <p className="text-lg text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
              Les élèves gagnent des points, débloquent des badges et suivent leur progression.
              Le système de gamification rend l'apprentissage amusant et motivant !
            </p>
            <div className="space-y-2">
              {["Points d'expérience pour chaque quiz réussi", "Badges collectionnables par matière", "Classement hebdomadaire motivant"].map((t) => (
                <div key={t} className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
                  <CheckCircle className="h-5 w-5 text-emerald-500 shrink-0" />
                  <span>{t}</span>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div {...fadeUp(0.2)} className="grid grid-cols-3 gap-4">
            {badges.map((b, i) => (
              <motion.div
                key={b.label}
                whileHover={{ y: -8, scale: 1.05 }}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                className={`${b.color} border-2 rounded-3xl p-5 text-center cursor-default`}
              >
                <span className="text-4xl block mb-2">{b.emoji}</span>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{b.label}</span>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════════════════════
   SECTION 6 — TESTIMONIALS
   ══════════════════════════════════════════════════════════ */
const testimonials = [
  { name: "Sana B.",    role: "Directrice", text: "Grâce à EduCentre, le suivi des élèves est simplifié. Les alertes nous aident à réagir vite !", avatar: "🧕" },
  { name: "Mohamed K.", role: "Enseignant",     text: "La plateforme me fait gagner un temps fou ! Les quiz IA et le suivi des présences sont fantastiques.", avatar: "👨‍🏫" },
  { name: "Yasmine T.", role: "Élève — 9ème",   text: "J'adore les badges et les quiz ! Ça me motive à travailler plus. Ma moyenne a augmenté de 4 points.", avatar: "👩‍🎓" },
];

function TestimonialsSection() {
  return (
    <section className="relative overflow-hidden">
      <CurvedDivider className="text-[#fdf4ff] dark:text-slate-800" flip />
      <div className="bg-[#fdf4ff] dark:bg-slate-800 py-16 md:py-24">
        <div className="max-w-6xl mx-auto px-4">
          <motion.div {...fadeUp()} className="text-center mb-14">
            <h2 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white mb-4" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Ce que disent nos <span className="text-pink-500 dark:text-pink-400">utilisateurs</span>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {testimonials.map((t, i) => (
              <motion.div
                key={t.name}
                {...fadeUp(i * 0.12)}
                whileHover={{ y: -6 }}
                className="bg-white dark:bg-slate-900/80 rounded-3xl p-8 shadow-sm hover:shadow-md transition-all border border-pink-100 dark:border-pink-900/40"
              >
                <div className="flex items-center gap-1 mb-4">
                  {[0, 1, 2, 3, 4].map((s) => (
                    <Star key={s} className="h-4 w-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed mb-6 italic">&quot;{t.text}&quot;</p>
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{t.avatar}</span>
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white text-sm">{t.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{t.role}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
      <CurvedDivider className="text-white dark:text-slate-900" />
    </section>
  );
}

/* ══════════════════════════════════════════════════════════
   SECTION 7 — FAQ
   ══════════════════════════════════════════════════════════ */
const faqItems = [
  { q: "Comment fonctionne le suivi par IA ?", a: "Notre intelligence artificielle analyse les résultats des quiz et évaluations pour créer un parcours personnalisé. Elle identifie les lacunes et recommande des exercices ciblés." },

  { q: "Comment les enseignants gagnent-ils du temps ?", a: "Grâce à la génération automatique de quiz, le suivi des présences en un clic, et les rapports de progression générés par l'IA." },
  { q: "Les données sont-elles sécurisées ?", a: "Absolument. Toutes les données sont chiffrées et hébergées de manière sécurisée. Nous respectons les normes de protection des données." },
  { q: "Quels niveaux sont couverts ?", a: "EduCentre couvre tous les niveaux du primaire au lycée, avec plus de 15 matières disponibles." },
];

function FAQSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  return (
    <section id="faq" className="bg-white dark:bg-slate-900 py-16 md:py-24">
      <div className="max-w-3xl mx-auto px-4">
        <motion.div {...fadeUp()} className="text-center mb-14">
          <h2 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white mb-4" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            Questions fréquentes
          </h2>
        </motion.div>

        <div className="space-y-4">
          {faqItems.map((item, i) => (
            <motion.div
              key={i}
              {...fadeUp(i * 0.06)}
              className="rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-50/50 dark:bg-slate-800/50"
            >
              <button
                onClick={() => setOpenIdx(openIdx === i ? null : i)}
                className="w-full flex items-center justify-between p-5 text-left font-semibold text-slate-900 dark:text-white hover:bg-slate-100/60 dark:hover:bg-slate-700/40 transition-colors"
              >
                <span>{item.q}</span>
                <motion.div animate={{ rotate: openIdx === i ? 180 : 0 }} transition={{ duration: 0.25 }}>
                  <ChevronDown className="h-5 w-5 text-slate-400 shrink-0" />
                </motion.div>
              </button>
              <motion.div
                initial={false}
                animate={{ height: openIdx === i ? "auto" : 0, opacity: openIdx === i ? 1 : 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <p className="px-5 pb-5 text-slate-600 dark:text-slate-300 leading-relaxed">{item.a}</p>
              </motion.div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════════════════════
   SECTION 8 — CTA BANNER
   ══════════════════════════════════════════════════════════ */
function CTABanner() {
  const nav = useNavigate();
  return (
    <section className="relative overflow-hidden">
      <CurvedDivider className="text-violet-600" flip />
      <div className="bg-violet-600 py-16 md:py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <motion.h2
            {...fadeUp()}
            className="text-3xl md:text-5xl font-black text-white mb-5"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Prêt à transformer l'expérience éducative ?
          </motion.h2>
          <motion.p {...fadeUp(0.1)} className="text-violet-200 text-lg mb-8 max-w-2xl mx-auto">
            Rejoignez les centaines de familles et enseignants qui utilisent EduCentre chaque jour.
          </motion.p>
          <motion.div {...fadeUp(0.2)} className="flex flex-wrap justify-center gap-4">
            <Button size="lg" className="rounded-full px-10 bg-white text-violet-700 hover:bg-violet-50 font-bold shadow-lg text-base" onClick={() => nav("/signup")}>
              Créer un compte <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
            <Button size="lg" variant="outline" className="rounded-full px-10 border-white/40 text-white hover:bg-white/10 text-base" onClick={() => nav("/login")}>
              Se connecter
            </Button>
          </motion.div>
        </div>
      </div>
      <CurvedDivider className="text-slate-800" />
    </section>
  );
}

/* ══════════════════════════════════════════════════════════
   FOOTER
   ══════════════════════════════════════════════════════════ */
function FooterSection({ onScrollTo }: { onScrollTo: (id: string) => void }) {
  const nav = useNavigate();
  return (
    <footer className="bg-slate-800 text-white py-16">
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <div className="grid md:grid-cols-4 gap-10 mb-12">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-xl bg-violet-600 flex items-center justify-center">
                <GraduationCap className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-bold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>EduCentre</span>
            </div>
            <p className="text-slate-400 text-sm leading-relaxed">
              Votre partenaire pour la réussite scolaire. Accompagnement personnalisé pour chaque élève.
            </p>
          </div>
          <div>
            <h4 className="font-bold mb-4 text-sm uppercase tracking-wider text-slate-300">Navigation</h4>
            <div className="space-y-2 text-sm text-slate-400">
              {[
                { label: "Accueil", action: () => onScrollTo("hero") },
                { label: "Fonctionnalités", action: () => onScrollTo("features") },
                { label: "FAQ", action: () => onScrollTo("faq") },
              ].map((l) => (
                <button key={l.label} onClick={l.action} className="block hover:text-white transition-colors">{l.label}</button>
              ))}
            </div>
          </div>
          <div>
            <h4 className="font-bold mb-4 text-sm uppercase tracking-wider text-slate-300">Compte</h4>
            <div className="space-y-2 text-sm text-slate-400">
              <button onClick={() => nav("/login")} className="block hover:text-white transition-colors">Se connecter</button>
              <button onClick={() => nav("/signup")} className="block hover:text-white transition-colors">S'inscrire</button>
            </div>
          </div>
          <div>
            <h4 className="font-bold mb-4 text-sm uppercase tracking-wider text-slate-300">Contact</h4>
            <div className="space-y-3 text-sm text-slate-400">
              <div className="flex items-center gap-2"><Phone className="h-4 w-4" /> +216 71 000 000</div>
              <div className="flex items-center gap-2"><Mail className="h-4 w-4" /> contact@educentre.tn</div>
              <div className="flex items-center gap-2"><MapPin className="h-4 w-4" /> Tunis, Tunisie</div>
            </div>
          </div>
        </div>
        <div className="border-t border-slate-700 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-slate-500 text-sm">© 2026 EduCentre. Tous droits réservés.</p>
          <div className="flex gap-4">
            {[Facebook, Instagram].map((Icon, i) => (
              <a key={i} href="#" className="text-slate-500 hover:text-white transition-colors"><Icon className="h-5 w-5" /></a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ══════════════════════════════════════════════════════════
   HOME PAGE
   ══════════════════════════════════════════════════════════ */
const Home = () => {
  const navigate = useNavigate();

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-white dark:bg-slate-900 text-slate-900 dark:text-white overflow-x-hidden">
      {/* Sticky Navbar */}
      <motion.nav
        initial={{ y: -80 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="sticky top-0 z-50 backdrop-blur-xl bg-white/80 dark:bg-slate-900/80 border-b border-slate-100 dark:border-slate-800 shadow-sm"
      >
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between">
          <motion.div className="flex items-center gap-2" whileHover={{ scale: 1.03 }}>
            <div className="w-9 h-9 rounded-xl bg-violet-600 flex items-center justify-center">
              <GraduationCap className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-black text-slate-900 dark:text-white" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>EduCentre</span>
          </motion.div>

          <div className="hidden md:flex items-center gap-8">
            {[
              { label: "Accueil", id: "hero" },
              { label: "Fonctionnalités", id: "features" },
              { label: "FAQ", id: "faq" },
            ].map((link) => (
              <button
                key={link.id}
                onClick={() => scrollTo(link.id)}
                className="text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
              >
                {link.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle className="rounded-full" />
            <Button variant="ghost" className="rounded-full text-sm font-semibold" onClick={() => navigate("/login")}>
              Connexion
            </Button>
            <Button className="rounded-full bg-violet-600 hover:bg-violet-700 text-sm font-semibold px-6 text-white" onClick={() => navigate("/signup")}>
              S'inscrire
            </Button>
          </div>
        </div>
      </motion.nav>

      <HeroSection onScrollTo={scrollTo} />
      <StatsBar />
      <StorytellingFeatures />
      <AISection />
      <RewardsSection />
      <TestimonialsSection />
      <FAQSection />
      <CTABanner />
      <FooterSection onScrollTo={scrollTo} />
    </div>
  );
};

export default Home;
