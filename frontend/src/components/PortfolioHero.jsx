'use client';

import { useEffect, useState } from 'react';

export default function PortfolioHero() {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        setIsVisible(true);
    }, []);

    return (
        <div className="relative min-h-[100svh] w-full text-white px-6 md:px-12 lg:px-16 py-8 md:py-12 flex flex-col justify-between select-none overflow-hidden">
            {/* Spacer for Nav */}
            <div className="h-24 md:h-32" />

            {/* Main Center Content */}
            <div className="flex-1 flex flex-col justify-center relative">
                <div className="space-y-5 -mt-10 md:-mt-20">
                    <h1
                        className={`text-[clamp(2.5rem,15vw,14rem)] font-black tracking-tighter leading-[0.8] mb-1 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-10'
                            }`}
                    >
                        FULL-STACK
                    </h1>

                    <div className="flex items-center mb-10">
                        {/* The vertical white line - refined for fluid scaling */}
                        <div
                            className={`w-[2px] md:w-[3px] h-[clamp(40px,8vw,130px)] md:h-[clamp(40px,10vw,150px)] xl:h-[clamp(40px,16vw,150px)] ml-4 md:ml-6 lg:ml-8  bg-white transition-all duration-1000 delay-300 flex-shrink-0 ${isVisible ? 'scale-y-100 opacity-100 translate-y-0 mt-2 md:mt-4 xl:mt-6' : 'scale-y-0 opacity-0 translate-y-10 translate-x-10'
                                } origin-top`}
                        />

                        <h1
                            className={`text-[clamp(2.5rem,15vw,14rem)] font-black tracking-tighter leading-[0.8] text-white/10 transition-all duration-1000 delay-150 ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-10'
                                }`}
                        >
                            DEVELOPER
                        </h1>
                    </div>
                </div>

                {/* Name details - refined for better mobile placement */}
                <div className={`mb-3 md:absolute md:right-0 md:bottom-0  transition-all duration-1000 delay-500 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
                    }`}>
                    <p className="text-[9px] md:text-[13px]  text-start  font-black tracking-[0.34em] uppercase opacity-60">
                        Senior Full-Stack Developer / Architect
                    </p>
                </div>
            </div>

            {/* Bottom Section - Proper Grid Quadrants */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-end w-full pb-4 md:pb-8">
                {/* Bottom Right Area - Displayed first on mobile */}
                <div className={`order-1 md:order-2 flex justify-start md:justify-end transition-all duration-1000 delay-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
                    }`}>
                    <p className="max-w-md text-[9px] md:text-[11px] leading-relaxed text-white/30 tracking-[0.3em] text-left uppercase font-bold">
                        Merging deep technical engineering with ruthless marketing strategy.
                        I don't just ship features; I architect digital assets that
                        dominate markets and maximize revenue through scalable code
                        and persuasive user journeys.
                    </p>
                </div>

                {/* Bottom Left Area - Displayed second on mobile */}
                <div className={`order-2 md:order-1 space-y-6 md:space-y-8 transition-all duration-1000 delay-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
                    }`}>
                    <p className="text-[9px] md:text-xs font-mono tracking-[0.24em] text-white/40 uppercase">
            // SCALABLE FULL-STACK ECOSYSTEMS.
                    </p>
                    <div className="pt-2">
                        <button
                            onClick={() => {
                                document.getElementById('problem-section')?.scrollIntoView({ behavior: 'smooth' });
                            }}
                            className="group relative flex items-center gap-3 text-[9px] md:text-xs font-black tracking-[0.3em] uppercase hover:text-white transition-all duration-300 text-white/60"
                        >
                            WITNESS THE STRATEGY
                            <span className="text-lg leading-none transition-transform duration-300 group-hover:translate-y-1">↓</span>
                            <span className="absolute -bottom-2 left-0 w-0 h-px bg-white/20 group-hover:w-full transition-all duration-500" />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
