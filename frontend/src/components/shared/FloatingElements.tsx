import { motion } from "framer-motion";

/* ── SVG school element paths ───────────────────────────── */
const Pencil = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className}>
    <rect x="18" y="4" width="12" height="48" rx="2" fill="#FFD166" stroke="#E8B84E" strokeWidth="1.5" />
    <polygon points="24,52 18,62 30,62" fill="#FFD166" stroke="#E8B84E" strokeWidth="1.5" />
    <polygon points="24,62 21,68 27,68" fill="#FFA0A0" />
    <rect x="18" y="4" width="12" height="6" rx="1" fill="#E07A5F" />
  </svg>
);

const Book = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className}>
    <rect x="8" y="8" width="48" height="48" rx="4" fill="#81B29A" opacity="0.9" />
    <rect x="12" y="12" width="40" height="40" rx="3" fill="white" opacity="0.85" />
    <line x1="32" y1="12" x2="32" y2="52" stroke="#81B29A" strokeWidth="2" />
    <line x1="16" y1="22" x2="28" y2="22" stroke="#D4D4D8" strokeWidth="1.5" />
    <line x1="16" y1="28" x2="26" y2="28" stroke="#D4D4D8" strokeWidth="1.5" />
    <line x1="36" y1="22" x2="48" y2="22" stroke="#D4D4D8" strokeWidth="1.5" />
    <line x1="36" y1="28" x2="46" y2="28" stroke="#D4D4D8" strokeWidth="1.5" />
  </svg>
);

const GradCap = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className}>
    <polygon points="32,8 4,24 32,40 60,24" fill="#6366F1" opacity="0.85" />
    <rect x="30" y="24" width="4" height="20" fill="#6366F1" opacity="0.7" />
    <ellipse cx="32" cy="44" rx="16" ry="6" fill="#6366F1" opacity="0.5" />
    <circle cx="52" cy="24" r="3" fill="#FFD166" />
    <line x1="52" y1="27" x2="52" y2="40" stroke="#FFD166" strokeWidth="1.5" />
    <circle cx="52" cy="42" r="3" fill="#FFD166" />
  </svg>
);

const StarShape = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className}>
    <polygon
      points="32,4 38,24 60,24 42,36 48,56 32,44 16,56 22,36 4,24 26,24"
      fill="#FBBF24"
      opacity="0.8"
    />
  </svg>
);

const Heart = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className}>
    <path
      d="M32 56 C16 42 4 30 4 18 A14 14 0 0 1 32 14 A14 14 0 0 1 60 18 C60 30 48 42 32 56Z"
      fill="#F472B6"
      opacity="0.7"
    />
  </svg>
);

const Ruler = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className}>
    <rect x="6" y="24" width="52" height="16" rx="3" fill="#60A5FA" opacity="0.8" />
    {[14, 22, 30, 38, 46].map((x) => (
      <line key={x} x1={x} y1="24" x2={x} y2="32" stroke="white" strokeWidth="1.5" />
    ))}
  </svg>
);

/* ── Floating elements config ───────────────────────────── */
const elements = [
  { Icon: Pencil,   size: 40, x: "8%",  y: "12%", delay: 0,   dur: 7,  rot: 15  },
  { Icon: Book,     size: 48, x: "85%", y: "18%", delay: 1,   dur: 8,  rot: -10 },
  { Icon: GradCap,  size: 44, x: "75%", y: "75%", delay: 0.5, dur: 9,  rot: 12  },
  { Icon: StarShape,size: 32, x: "15%", y: "70%", delay: 1.5, dur: 6,  rot: 20  },
  { Icon: Heart,    size: 28, x: "50%", y: "8%",  delay: 2,   dur: 7,  rot: -8  },
  { Icon: Pencil,   size: 32, x: "92%", y: "50%", delay: 0.8, dur: 8,  rot: -15 },
  { Icon: Ruler,    size: 36, x: "25%", y: "88%", delay: 1.2, dur: 7,  rot: 10  },
  { Icon: StarShape,size: 24, x: "65%", y: "5%",  delay: 2.5, dur: 6,  rot: 25  },
  { Icon: Book,     size: 36, x: "5%",  y: "45%", delay: 0.3, dur: 9,  rot: -12 },
  { Icon: Heart,    size: 24, x: "40%", y: "82%", delay: 1.8, dur: 7,  rot: 15  },
  { Icon: GradCap,  size: 36, x: "30%", y: "25%", delay: 2.2, dur: 8,  rot: -18 },
  { Icon: Ruler,    size: 28, x: "70%", y: "42%", delay: 0.6, dur: 7,  rot: 8   },
];

/* ── Glowing blurred circles ────────────────────────────── */
const glows = [
  { color: "#818CF8", size: 200, x: "10%", y: "20%", delay: 0 },
  { color: "#F472B6", size: 180, x: "80%", y: "15%", delay: 1 },
  { color: "#34D399", size: 160, x: "70%", y: "70%", delay: 2 },
  { color: "#FBBF24", size: 140, x: "20%", y: "75%", delay: 0.5 },
  { color: "#60A5FA", size: 120, x: "50%", y: "50%", delay: 1.5 },
];

export default function FloatingElements() {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0" aria-hidden="true">
      {/* Blurred glowing circles */}
      {glows.map((g, i) => (
        <motion.div
          key={`glow-${i}`}
          className="absolute rounded-full"
          style={{
            width: g.size,
            height: g.size,
            left: g.x,
            top: g.y,
            background: g.color,
            filter: "blur(80px)",
            opacity: 0.15,
          }}
          animate={{
            x: [0, 30, -20, 0],
            y: [0, -25, 15, 0],
            scale: [1, 1.15, 0.9, 1],
          }}
          transition={{
            duration: 12 + i * 2,
            repeat: Infinity,
            ease: "easeInOut",
            delay: g.delay,
          }}
        />
      ))}

      {/* Floating school elements */}
      {elements.map((el, i) => (
        <motion.div
          key={`el-${i}`}
          className="absolute"
          style={{ left: el.x, top: el.y, width: el.size, height: el.size }}
          animate={{
            y: [0, -18, 8, -12, 0],
            x: [0, 6, -4, 8, 0],
            rotate: [0, el.rot, -el.rot / 2, el.rot / 3, 0],
            opacity: [0.35, 0.55, 0.4, 0.5, 0.35],
          }}
          transition={{
            duration: el.dur,
            repeat: Infinity,
            ease: "easeInOut",
            delay: el.delay,
          }}
        >
          <el.Icon className="w-full h-full drop-shadow-sm" />
        </motion.div>
      ))}
    </div>
  );
}
