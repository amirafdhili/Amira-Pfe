import { motion } from "framer-motion";
import { Users, GraduationCap, BookOpen, Award } from "lucide-react";

const stats = [
  { icon: Users, label: "Élèves inscrits", value: "500+" },
  { icon: GraduationCap, label: "Enseignants", value: "30+" },
  { icon: BookOpen, label: "Matières", value: "15+" },
  { icon: Award, label: "Taux de réussite", value: "95%" },
];

const StatsSection = () => (
  <section className="py-16 bg-primary text-primary-foreground relative overflow-hidden">
    {/* Background pattern */}
    <div className="absolute inset-0 opacity-10">
      {[...Array(6)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full border border-primary-foreground/30"
          style={{
            width: `${100 + i * 60}px`,
            height: `${100 + i * 60}px`,
            left: `${10 + i * 15}%`,
            top: `${-20 + i * 10}%`,
          }}
          animate={{ rotate: 360 }}
          transition={{ duration: 20 + i * 5, repeat: Infinity, ease: "linear" }}
        />
      ))}
    </div>

    <div className="max-w-7xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-8 text-center relative z-10">
      {stats.map((stat, i) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: i * 0.12 }}
          whileHover={{ scale: 1.08, y: -4 }}
          className="flex flex-col items-center gap-3 p-6 rounded-2xl bg-primary-foreground/5 backdrop-blur-sm border border-primary-foreground/10 cursor-default transition-colors hover:bg-primary-foreground/10"
        >
          <motion.div
            initial={{ scale: 0 }}
            whileInView={{ scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.2 + i * 0.12, type: "spring", stiffness: 300 }}
            className="w-14 h-14 rounded-full bg-primary-foreground/15 flex items-center justify-center"
          >
            <stat.icon className="h-7 w-7" />
          </motion.div>
          <span className="text-3xl font-bold">{stat.value}</span>
          <span className="text-sm opacity-80">{stat.label}</span>
        </motion.div>
      ))}
    </div>
  </section>
);

export default StatsSection;
