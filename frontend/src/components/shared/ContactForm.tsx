import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Send, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import AnimatedSection from "./AnimatedSection";

const ContactForm = () => {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      toast.error("Veuillez remplir tous les champs.");
      return;
    }
    setLoading(true);
    setTimeout(() => {
      toast.success("Message envoyé avec succès !");
      setForm({ name: "", email: "", message: "" });
      setLoading(false);
      setSent(true);
      setTimeout(() => setSent(false), 3000);
    }, 1000);
  };

  return (
    <section id="contact-form" className="py-20 bg-background">
      <div className="max-w-2xl mx-auto px-4">
        <AnimatedSection className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            Contactez-nous
          </h2>
          <p className="text-muted-foreground text-lg">
            Une question ? Envoyez-nous un message et nous vous répondrons rapidement.
          </p>
        </AnimatedSection>
        <AnimatedSection delay={0.15}>
          <motion.form
            onSubmit={handleSubmit}
            className="space-y-5 bg-card border border-border rounded-2xl p-8 shadow-sm hover:shadow-md transition-shadow duration-300"
            whileHover={{ borderColor: "hsl(var(--primary) / 0.2)" }}
          >
            {[
              { id: "name", label: "Nom complet", type: "text", placeholder: "Votre nom", value: form.name, key: "name" as const },
              { id: "email", label: "Email", type: "email", placeholder: "votre@email.com", value: form.email, key: "email" as const },
            ].map((field, i) => (
              <motion.div
                key={field.id}
                className="space-y-2"
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 + i * 0.1 }}
              >
                <Label htmlFor={field.id}>{field.label}</Label>
                <Input
                  id={field.id}
                  type={field.type}
                  placeholder={field.placeholder}
                  value={field.value}
                  onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                  maxLength={field.type === "email" ? 255 : 100}
                  className="transition-all duration-200 focus:shadow-md focus:shadow-primary/10"
                />
              </motion.div>
            ))}
            <motion.div
              className="space-y-2"
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
            >
              <Label htmlFor="message">Message</Label>
              <Textarea
                id="message"
                placeholder="Votre message..."
                rows={5}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                maxLength={1000}
                className="transition-all duration-200 focus:shadow-md focus:shadow-primary/10"
              />
            </motion.div>
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button type="submit" className="w-full gap-2 shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 transition-shadow" disabled={loading}>
                {sent ? (
                  <><CheckCircle className="h-4 w-4" /> Envoyé !</>
                ) : loading ? (
                  <><motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} className="h-4 w-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full" /> Envoi...</>
                ) : (
                  <><Send className="h-4 w-4" /> Envoyer le message</>
                )}
              </Button>
            </motion.div>
          </motion.form>
        </AnimatedSection>
      </div>
    </section>
  );
};

export default ContactForm;
