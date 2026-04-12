import { Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext } from "@/components/ui/carousel";
import { motion } from "framer-motion";
import photoLibrary from "@/assets/photo-library.jpg";
import photoClassroom from "@/assets/photo-classroom.jpg";
import photoSuccess from "@/assets/photo-success.jpg";
import AnimatedSection from "./AnimatedSection";

const photos = [
  { src: photoLibrary, alt: "Bibliothèque", label: "Espace bibliothèque" },
  { src: photoClassroom, alt: "Salle de cours", label: "Cours en groupe" },
  { src: photoSuccess, alt: "Réussite des élèves", label: "Nos diplômés" },
];

const GallerySection = () => (
  <section id="gallery" className="py-20 bg-muted">
    <div className="max-w-7xl mx-auto px-4">
      <AnimatedSection className="text-center mb-14">
        <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
          Notre galerie
        </h2>
        <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
          Découvrez notre environnement d'apprentissage et nos activités.
        </p>
      </AnimatedSection>
      <AnimatedSection>
        <div className="max-w-4xl mx-auto px-12">
          <Carousel opts={{ loop: true }} className="w-full">
            <CarouselContent>
              {photos.map((photo) => (
                <CarouselItem key={photo.alt}>
                  <motion.div
                    className="relative rounded-xl overflow-hidden shadow-lg group cursor-grab active:cursor-grabbing"
                    whileHover={{ scale: 1.02 }}
                    transition={{ duration: 0.3 }}
                  >
                    <img src={photo.src} alt={photo.alt} className="w-full h-72 md:h-96 object-cover transition-transform duration-700 group-hover:scale-110" loading="lazy" />
                    <div className="absolute inset-0 bg-gradient-to-t from-foreground/70 via-foreground/10 to-transparent flex items-end p-6">
                      <motion.span
                        className="text-white font-semibold text-xl"
                        initial={{ x: -10, opacity: 0 }}
                        whileInView={{ x: 0, opacity: 1 }}
                        transition={{ delay: 0.2 }}
                      >
                        {photo.label}
                      </motion.span>
                    </div>
                  </motion.div>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious />
            <CarouselNext />
          </Carousel>
        </div>
      </AnimatedSection>
    </div>
  </section>
);

export default GallerySection;
