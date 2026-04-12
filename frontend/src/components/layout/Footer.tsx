import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { GraduationCap, Phone, Mail, MapPin, Facebook, Instagram } from "lucide-react";

interface FooterProps {
  onScrollTo: (id: string) => void;
}

const Footer = ({ onScrollTo }: FooterProps) => {
  const navigate = useNavigate();

  return (
    <footer id="contact" className="bg-foreground text-background py-16 relative overflow-hidden">
      {/* Subtle gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent" />

      <div className="max-w-7xl mx-auto px-4 relative z-10">
        <div className="grid md:grid-cols-3 gap-12 mb-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <div className="flex items-center gap-2 mb-4">
              <GraduationCap className="h-7 w-7" />
              <span className="text-xl font-bold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>EduCentre</span>
            </div>
            <p className="text-background/70 leading-relaxed">
              Votre partenaire pour la réussite scolaire. Nous accompagnons les élèves de tous niveaux avec passion et dévouement.
            </p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <h3 className="text-lg font-semibold mb-4">Contact</h3>
            <div className="space-y-3 text-background/70">
              {[
                { icon: Phone, text: "+216 71 000 000" },
                { icon: Mail, text: "contact@educentre.tn" },
                { icon: MapPin, text: "Rue de l'Éducation, Tunis, Tunisie" },
              ].map((item) => (
                <motion.div
                  key={item.text}
                  className="flex items-center gap-3 hover:text-background transition-colors cursor-default"
                  whileHover={{ x: 4 }}
                  transition={{ type: "spring", stiffness: 300 }}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  <span>{item.text}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <h3 className="text-lg font-semibold mb-4">Liens rapides</h3>
            <div className="space-y-2 text-background/70">
              {[
                { label: "Accueil", action: () => onScrollTo("hero") },
                { label: "À propos", action: () => onScrollTo("about") },
                { label: "Galerie", action: () => onScrollTo("gallery") },
                { label: "Se connecter", action: () => navigate("/login") },
              ].map((link) => (
                <motion.button
                  key={link.label}
                  onClick={link.action}
                  className="block hover:text-background transition-colors"
                  whileHover={{ x: 4 }}
                  transition={{ type: "spring", stiffness: 300 }}
                >
                  {link.label}
                </motion.button>
              ))}
            </div>
          </motion.div>
        </div>
        <div className="border-t border-background/20 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-background/50 text-sm">© 2026 EduCentre. Tous droits réservés.</p>
          <div className="flex gap-4">
            {[Facebook, Instagram].map((Icon, i) => (
              <motion.a
                key={i}
                href="#"
                className="text-background/50 hover:text-background transition-colors"
                whileHover={{ scale: 1.2, y: -2 }}
                whileTap={{ scale: 0.9 }}
              >
                <Icon className="h-5 w-5" />
              </motion.a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
