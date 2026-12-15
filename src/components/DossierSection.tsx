import { Mail, Layers, Box, Compass } from 'lucide-react';

interface DossierSectionProps {
  onOpenAdmin: () => void;
}

export function DossierSection({ onOpenAdmin }: DossierSectionProps) {
  const disciplines = [
    {
      index: '01.',
      title: 'Interactive 3D Web Experiences',
      icon: Compass,
      detail:
        'Browser-native Three.js and WebGL spatial prototypes engineered for smooth 60fps camera choreography, custom GLSL shaders, and responsive viewport controls.',
      stack: 'Three.js · React · TypeScript · GLSL',
    },
    {
      index: '02.',
      title: 'Atmospheric Game Environments',
      icon: Layers,
      detail:
        'Mood-driven urban noir levels, modular architectural kits, real-time wet surface shaders, and cinematic lighting built for Unreal Engine 5 and Unity.',
      stack: 'Unreal Engine 5 · Unity · Volumetric Lighting',
    },
    {
      index: '03.',
      title: 'Hard-Surface & Architectural Modeling',
      icon: Box,
      detail:
        'Clean sub-D and game-ready topology, PBR material authoring, mechanical assemblies, and photoreal architectural concepts baked from Blender to Marmoset.',
      stack: 'Blender · Substance 3D Painter · Marmoset',
    },
  ];

  return (
    <>
      <section
        id="dossier"
        className="py-12 sm:py-16 border-t border-[rgba(165,195,225,0.15)] bg-[#0e121a]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-mono text-[#5c8ab8]">Operative Dossier</p>
            <h2
              className="mt-1.5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#e6edf5]"
              style={{ textWrap: 'balance' }}
            >
              Pipeline &amp; Technical Disciplines
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#8fa3b8] leading-relaxed">
              Every asset and scene is authored with production topology,
              physically grounded shaders, and low-latency web delivery.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5">
            {disciplines.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.index}
                  className="p-5 bg-[#151b26] border border-[rgba(165,195,225,0.15)] flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs font-mono text-[#8fa3b8]">
                      <span>{item.index}</span>
                      <Icon className="w-4 h-4 text-[#5c8ab8]" />
                    </div>
                    <h3 className="mt-3 font-display text-xl font-bold text-[#e6edf5]">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-[#8fa3b8] leading-relaxed">
                      {item.detail}
                    </p>
                  </div>

                  <p className="mt-5 pt-3.5 border-t border-[rgba(165,195,225,0.12)] text-xs text-[#8fa3b8]">
                    {item.stack}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="py-7 border-t border-[rgba(165,195,225,0.15)] bg-[#07090d]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#8fa3b8]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-[#e6edf5] font-medium">Aayan JF</span>
            <span aria-hidden="true">·</span>
            <span>3D Designer, Modeler &amp; Interactive Web Developer</span>
            <span aria-hidden="true">·</span>
            <span>© {new Date().getFullYear()}</span>
          </div>

          <div className="flex items-center gap-5">
            <a
              href="mailto:aayanjaleelfarooqyi@gmail.com"
              className="inline-flex items-center gap-1.5 text-[#8fa3b8] hover:text-[#e6edf5] transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Contact</span>
            </a>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="text-[#8fa3b8] hover:text-[#5c8ab8] transition-colors cursor-pointer"
            >
              Studio Admin
            </button>
          </div>
        </div>
      </footer>
    </>
  );
}
