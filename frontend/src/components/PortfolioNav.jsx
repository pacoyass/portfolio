'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';

export default function PortfolioNav() {
    const [isOpen, setIsOpen] = useState(false);

    const navLinks = [
        { href: '/', label: 'HOME', number: '01' },
        { href: '#problem-section', label: 'STRATEGY', number: '02' },
        { href: '#services-section', label: 'SERVICES', number: '03' },
        { href: '#results-section', label: 'RESULTS', number: '04' },
        { href: '#contact-section', label: 'WORK WITH ME', number: '05' },
    ];

    return (
        <nav className="fixed top-0 left-0 right-0 z-50 bg-transparent">
            <div className="max-w-[1800px] mx-auto px-8 md:px-16 py-8">
                <div className="flex items-center justify-between">
                    <Link
                        href="/"
                        className="text-sm font-black tracking-widest hover:text-white/70 transition-colors uppercase"
                    >
                        OSAMI.IO
                    </Link>

                    {/* Desktop Navigation */}
                    <div className="hidden lg:flex items-center gap-8">
                        {navLinks.map((link) => (
                            <Link
                                key={link.href}
                                href={link.href}
                                className="group flex items-center gap-1.5"
                                onClick={(e) => {
                                    if (link.href.startsWith('#')) {
                                        e.preventDefault();
                                        document.querySelector(link.href)?.scrollIntoView({ behavior: 'smooth' });
                                    }
                                }}
                            >
                                <span className="text-[10px] font-bold text-white/30 transition-colors group-hover:text-white/60">
                                    {link.number}/
                                </span>
                                <span className="text-[10px] font-black tracking-[0.2em] text-white/50 transition-colors group-hover:text-white uppercase">
                                    {link.label}
                                </span>
                            </Link>
                        ))}
                    </div>

                    {/* Mobile Menu Button */}
                    <button
                        type="button"
                        onClick={() => setIsOpen(!isOpen)}
                        className="lg:hidden p-2 hover:bg-white/5 rounded-md transition-colors text-white"
                        aria-label="Toggle menu"
                    >
                        {isOpen ? <X size={20} /> : <Menu size={20} />}
                    </button>
                </div>

                {/* Mobile Navigation */}
                {isOpen && (
                    <div className="lg:hidden mt-4 pb-8 space-y-4 animate-in fade-in slide-in-from-top-4 duration-300 bg-black/95 backdrop-blur-xl p-6 rounded-2xl border border-white/5">
                        {navLinks.map((link) => (
                            <Link
                                key={link.href}
                                href={link.href}
                                onClick={(e) => {
                                    setIsOpen(false);
                                    if (link.href.startsWith('#')) {
                                        e.preventDefault();
                                        document.querySelector(link.href)?.scrollIntoView({ behavior: 'smooth' });
                                    }
                                }}
                                className="flex items-center group"
                            >
                                <span className="text-[10px] font-bold text-white/30 mr-3">
                                    {link.number}/
                                </span>
                                <span className="text-xs font-black tracking-widest text-white/70 group-hover:text-white transition-colors">
                                    {link.label}
                                </span>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </nav>
    );
}
