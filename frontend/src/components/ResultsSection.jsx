'use client';

import { useEffect, useRef, useState } from 'react';

export default function ResultsSection() {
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

    const metrics = [
        { label: "USER RETENTION INCREASE", value: "+85%", detail: "Optimized performance and UX architecture" },
        { label: "STACK EFFICIENCY", value: "60%", detail: "Reduction in infrastructure costs through architecture" },
        { label: "CONVERSION LIFT", value: "3.2X", detail: "Return on Ad Spend (ROAS) improvement via Tech/Copy" }
    ];

    return (
        <section
            id="results-section"
            ref={sectionRef}
            className="relative  w-full bg-black text-white px-6 md:px-12 lg:px-16 py-16 md:py-32 border-t border-white/5"
        >
            <div className="max-w-[1800px] mx-auto w-full">
                <div className={`flex flex-col md:flex-row justify-between items-start md:items-center mb-16 md:mb-24 gap-8 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
                    }`}>
                    <div>
                        <p className="text-[9px] md:text-[10px] font-bold tracking-[0.5em] text-white/40 uppercase mb-4">
              // THE IMPACT
                        </p>
                        <h2 className="text-[clamp(2rem,7vw,6rem)] font-black tracking-tighter leading-[0.8] uppercase">
                            TECHNICAL <br />
                            <span className="text-white/20">RESULTS</span>
                        </h2>
                    </div>
                    <p className="max-w-xs text-[9px] md:text-[11px] leading-relaxed text-white/30 tracking-[0.3em] uppercase font-bold text-left">
                        High-performance code that translates directly into
                        measurable growth and business stability.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-16 ">
                    {metrics.map((metric, i) => (
                        <div
                            key={i}
                            className={`space-y-4 md:space-y-6 mx-auto group transition-all duration-1000 delay-${i * 150} ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 md:translate-y-20'
                                }`}
                        >
                            <p className="text-[9px] md:text-[10px] font-black tracking-[0.4em] text-white/40 uppercase group-hover:text-white/60 transition-colors">
                                {metric.label}
                            </p>
                            <div className="text-[clamp(2.5rem,6vw,5rem)] font-black tracking-tighter leading-none">
                                {metric.value}
                            </div>
                            <p className="text-[9px] md:text-[10px] text-white/20 uppercase tracking-widest leading-relaxed max-w-[200px]">
                                {metric.detail}
                            </p>
                        </div>
                    ))}
                </div>

                {/* Client Quote */}
                <div className={`mt-20 md:mt-32 pt-12 md:pt-16 border-t border-white/5 max-w-4xl transition-all duration-1000 delay-500 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 md:translate-y-20'
                    }`}>
                    <p className="text-lg md:text-3xl font-medium italic text-white/80 leading-snug mb-8 uppercase tracking-tight text-left">
                        "He didn't just rebuild our platform; he re-engineered our future.
                        The technical stability and speed improvements were incredible,
                        but the strategic foresight is what set him apart."
                    </p>
                    <div className="flex items-center gap-4">
                        <div className="w-6 md:w-8 h-px bg-white/40" />
                        <p className="text-[9px] md:text-[10px] font-black tracking-[0.5em] uppercase">
                            CTO / TECHNOVA SOLUTIONS
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
}
