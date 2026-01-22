'use client';

import { useEffect, useRef, useState } from 'react';

export default function MethodologySection() {
    const [isVisible, setIsVisible] = useState(false);
    const sectionRef = useRef(null);

    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsVisible(true);
                    observer.unobserve(entry.target);
                }
            },
            { threshold: 0.1 }
        );

        if (sectionRef.current) {
            observer.observe(sectionRef.current);
        }

        return () => observer.disconnect();
    }, []);

    const phases = [
        {
            title: "TECHNICAL AUDIT",
            desc: "Deep dive into your codebase, infrastructure, and user journey to identify performance bottlenecks and UX friction points.",
            sub: "DISCOVERY & ANALYSIS"
        },
        {
            title: "STRATEGIC STACK",
            desc: "Defining the optimum architecture. Choosing the right tools to ensure maximum speed, security, and developer velocity.",
            sub: "ARCHITECTURE"
        },
        {
            title: "HIGH-FIDELITY BUILD",
            desc: "Clean, robust, and tested code. Implementing features with a focus on polished UI, smooth interactions, and solid backend stability.",
            sub: "ENGINEERING"
        },
        {
            title: "OPTIMIZE & SCALE",
            desc: "Deployment and monitoring. Constant refinement based on data to ensure your product leads the market under any load.",
            sub: "SCALING"
        }
    ];

    return (
        <section
            ref={sectionRef}
            className="relative w-full bg-black text-white px-6 md:px-12 lg:px-16 py-16 md:py-32 border-t border-white/5 overflow-hidden"
        >
            <div className="max-w-[1800px] mx-auto w-full">
                <div className={`mb-16 md:mb-24 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
                    }`}>
                    <p className="text-[9px] md:text-[10px] font-bold tracking-[0.5em] text-white/40 uppercase mb-4">
            // THE METHODOLOGY
                    </p>
                    <h2 className="text-[clamp(2rem,7vw,6rem)] font-black tracking-tighter leading-[0.8] uppercase">
                        SIGNATURE <br />
                        <span className="text-white/20">PROCESS</span>
                    </h2>
                </div>

                <div className="relative">
                    {/* Vertical line connecting steps */}
                    <div className={`absolute left-[11px] top-0 bottom-0 w-px bg-white/10 transition-all duration-1000 delay-500 origin-top ${isVisible ? 'scale-y-100 opacity-100' : 'scale-y-0 opacity-0'
                        }`} />

                    <div className="space-y-16 md:space-y-24">
                        {phases.map((phase, i) => (
                            <div
                                key={i}
                                className={`relative pl-10 md:pl-12 group transition-all duration-1000 ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-10 md:translate-x-20'
                                    }`}
                                style={{ transitionDelay: `${i * 150 + 300}ms` }}
                            >
                                <div className="absolute left-0 top-1 w-6 h-6 rounded-full bg-black border-2 border-white/20 group-hover:border-white transition-colors flex items-center justify-center text-[10px] font-bold">
                                    {i + 1}
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8 items-start">
                                    <div className="space-y-1 md:space-y-2">
                                        <p className="text-[9px] md:text-[10px] font-black tracking-[0.4em] text-white/30 uppercase">
                                            {phase.sub}
                                        </p>
                                        <h3 className="text-xl md:text-3xl font-black tracking-tighter uppercase group-hover:text-primary transition-colors">
                                            {phase.title}
                                        </h3>
                                    </div>
                                    <div>
                                        <p className="text-[9px] md:text-xs leading-relaxed text-white/40 tracking-widest uppercase font-medium max-w-md text-justify md:text-left">
                                            {phase.desc}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}
