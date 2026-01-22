'use client';

import { useEffect, useRef, useState } from 'react';

export default function ServicesOffer() {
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

    const services = [
        {
            title: "FULL-STACK ENGINEERING",
            subtitle: "Scalable Core Architecture",
            description: "Building high-performance, secure, and infinitely scalable systems using modern stacks. Expert in React, Node.js, and complex cloud integrations.",
            number: "01"
        },
        {
            title: "CONVERSION UI/UX",
            subtitle: "Psychological Design",
            description: "Frontend development that prioritizes user psychology. We don't just build interfaces; we build conversion paths that drive action.",
            number: "02"
        },
        {
            title: "MARKETING TECHNOLOGY",
            subtitle: "Data-Driven Engineering",
            description: "Integrating advanced analytics, automation, and performance marketing hooks directly into the code for maximum ROI.",
            number: "03"
        }
    ];

    return (
        <section
            id="services-section"
            ref={sectionRef}
            className="relative min-h-screen w-full bg-black text-white px-6 md:px-12 lg:px-16 py-16 md:py-24 flex flex-col justify-center border-t border-white/5"
        >
            <div className="max-w-[1800px] mx-auto w-full">
                <div className={`flex flex-col md:flex-row justify-between items-start md:items-end mb-12 md:mb-24 gap-8 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
                    }`}>
                    <div className="space-y-4">
                        <p className="text-[9px] md:text-[10px] font-bold tracking-[0.5em] text-white/40 uppercase">
              // THE CORE SERVICES
                        </p>
                        <h2 className="text-[clamp(2.5rem,7vw,6rem)] font-black tracking-tighter leading-[0.8] uppercase">
                            TECHNICAL <br />
                            <span className="text-white/20">DOMINANCE</span>
                        </h2>
                    </div>
                    <p className="max-w-md text-[9px] md:text-[11px] leading-relaxed text-white/30 tracking-[0.3em] uppercase font-bold text-left md:text-right">
                        Fusing elite engineering with strategic marketing to deliver
                        unmatched digital products.
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-px bg-white/5 border border-white/5">
                    {services.map((service, i) => (
                        <div
                            key={service.number}
                            className={`bg-black p-8 md:p-16 space-y-8 md:space-y-12 transition-all duration-1000 hover:bg-white/[0.01] group relative overflow-hidden ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 md:translate-y-20'
                                }`}
                            style={{ transitionDelay: `${i * 100}ms` }}
                        >
                            <span className="absolute top-6 right-6 md:top-8 md:right-8 text-3xl md:text-4xl font-black text-white/[0.03] group-hover:text-white/[0.05] transition-colors tracking-tighter">
                                {service.number}
                            </span>

                            <div className="space-y-3 md:space-y-4">
                                <h3 className="text-lg md:text-2xl font-black tracking-tighter uppercase leading-none">
                                    {service.title}
                                </h3>
                                <p className="text-[9px] md:text-[10px] font-black tracking-[0.3em] text-white/40 uppercase">
                                    {service.subtitle}
                                </p>
                            </div>

                            <p className="text-[9px] md:text-[11px] leading-relaxed text-white/40 tracking-widest uppercase font-medium md:h-32 text-justify md:text-left">
                                {service.description}
                            </p>

                            <div className="pt-6 md:pt-8 border-t border-white/5">
                                <button className="text-[9px] md:text-[10px] font-black tracking-[0.4em] uppercase text-white/60 hover:text-white transition-colors flex items-center gap-2 group/btn">
                                    VIEW CAPABILITIES <span className="transition-transform group-hover/btn:translate-x-1">→</span>
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
