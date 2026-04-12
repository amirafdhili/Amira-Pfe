import { Card, CardContent } from "@/components/ui/card";
import { Users, BookOpen, Award } from "lucide-react";
import { motion } from "framer-motion";
import AnimatedSection from "./AnimatedSection";

const items = [
  { title: "Enseignement personnalisé", desc: "Des cours adaptés au niveau et aux besoins de chaque élève, en petits groupes ou en individuel.", icon: Users, color: "bg-primary/10 text-primary" },
  { title: "Suivi continu", desc: "Évaluations régulières et rapports de progression pour les enseignants et les élèves.", icon: BookOpen, color: "bg-accent/10 text-accent" },
  { title: "Résultats prouvés", desc: "95% de nos élèves améliorent leurs notes en moins de 3 mois de suivi.", icon: Award, color: "bg-warning/10 text-warning" },
];

const AboutSection = () => (
  <section id="about" className="py-20 bg-background">
    <div className="max-w-7xl mx-auto px-4">
      <AnimatedSection className="text-center mb-14">
        <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
          À propos de nous
        </h2>
        <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
          Depuis plus de 10 ans, nous offrons un accompagnement éducatif de qualité pour aider chaque élève à atteindre son plein potentiel.
        </p>
      </AnimatedSection>
      <div className="grid md:grid-cols-3 gap-8">
        {items.map((item, i) => (
          <AnimatedSection key={item.title} delay={i * 0.15}>
            <motion.div whileHover={{ y: -8 }} transition={{ type: "spring", stiffness: 300 }}>
              <Card className="border-border hover:shadow-xl hover:border-primary/20 transition-all duration-300 h-full group cursor-default">
                <CardContent className="p-8 text-center">
                  <motion.div
                    className={`mx-auto w-16 h-16 rounded-2xl ${item.color} flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300`}
                    whileHover={{ rotate: [0, -5, 5, 0] }}
                    transition={{ duration: 0.4 }}
                  >
                    <item.icon className="h-8 w-8" />
                  </motion.div>
                  <h3 className="text-xl font-semibold text-foreground mb-3 group-hover:text-primary transition-colors">{item.title}</h3>
                  <p className="text-muted-foreground">{item.desc}</p>
                </CardContent>
              </Card>
            </motion.div>
          </AnimatedSection>
        ))}
      </div>
    </div>
  </section>
);

export default AboutSection;
