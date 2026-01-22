'use client';

import { useEffect, useRef, useState } from 'react';

export default function ProblemAgitation() {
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

    return (
        <section
            id="problem-section"
            ref={sectionRef}
            className="relative min-h-screen w-full bg-black text-white px-6 md:px-12 lg:px-16 py-16 md:py-24 flex flex-col justify-center overflow-hidden"
        >
            <div className="max-w-[1800px] mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-12 relative">
                {/* Huge background text - hidden or reduced on mobile */}
                <div className={`absolute top-1/2 left-0 -translate-y-1/2 text-[clamp(5rem,25vw,30rem)] font-black text-white/[0.02] tracking-tighter select-none pointer-events-none transition-all duration-1000 ${isVisible ? 'opacity-100 blur-none' : 'opacity-0 blur-xl'
                    }`}>
                    STAGNANT
                </div>

                <div className={`lg:col-span-8 flex flex-col justify-center z-10 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 md:translate-y-20'
                    }`}>
                    <p className="text-[9px] md:text-[10px] font-bold tracking-[0.5em] text-white/40 uppercase mb-6 md:mb-8">
            // THE BRUTAL REALITY
                    </p>
                    <h2 className="text-[clamp(2rem,7vw,5rem)] font-black tracking-tighter leading-[0.9] uppercase mb-8 md:mb-12">
                        YOUR STACK IS <span className="text-white/20">SILENTLY</span> <br />
                        KILLING YOUR <span className="text-white/20">GROWTH</span>
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
                        <div className="space-y-3 md:space-y-4">
                            <h3 className="text-[10px] md:text-xs font-black tracking-widest text-white/80 uppercase">
                                The Architect Gap
                            </h3>
                            <p className="text-[9px] md:text-[11px] leading-relaxed text-white/40 tracking-widest uppercase font-medium text-justify">
                                Code without purpose is just overhead. Most developers
                                focus on syntax while the customer journey fails.
                                I build full-stack architectures where every line
                                of code serves a business objective.
                            </p>
                        </div>
                        <div className="space-y-3 md:space-y-4">
                            <h3 className="text-[10px] md:text-xs font-black tracking-widest text-white/80 uppercase">
                                The Conversion Leaks
                            </h3>
                            <p className="text-[9px] md:text-[11px] leading-relaxed text-white/40 tracking-widest uppercase font-medium text-justify">
                                Slow performance and friction-heavy UI kill revenue.
                                Applying deep marketing psychology to technical
                                engineering ensures your stack doesn't just work—it
                                converts.
                            </p>
                        </div>
                    </div>
                </div>

                <div className={`lg:col-span-4 flex items-start md:items-end justify-start md:justify-end md:pb-12 z-10 transition-all duration-1000 delay-300 ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-10 md:translate-x-20'
                    }`}>
                    <div className="w-[1px] h-32 md:h-64 bg-white/10 hidden lg:block mr-12" />
                    <div className="space-y-4 md:space-y-6 max-w-xs text-left md:text-right">
                        <p className="text-[11px] md:text-xs font-black tracking-[0.3em] uppercase leading-tight">
                            Tech is the engine. <br />
                            Strategy is the fuel.
                        </p>
                        <p className="text-[9px] md:text-[10px] text-white/30 uppercase tracking-widest leading-relaxed">
                            I unite both to build scalable systems that outperform
                            the competition and dominate the market.
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
}
