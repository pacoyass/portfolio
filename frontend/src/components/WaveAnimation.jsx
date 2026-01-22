'use client';

import { useEffect, useRef } from 'react';

export default function WaveAnimation() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId;
    let particles = [];
    let mouse = { x: null, y: null };
    let time = 0;
    let isInitialized = false;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;

      // Only initialize particles if we have valid dimensions
      if (canvas.width > 0 && canvas.height > 0) {
        initParticles();
        isInitialized = true;
      }
    };

    const initParticles = () => {
      particles = [];
      const spacing = 40;
      const cols = Math.floor(canvas.width / spacing);
      const rows = Math.floor(canvas.height / spacing);

      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          particles.push({
            x: i * spacing + spacing / 2,
            y: j * spacing + spacing / 2,
            baseX: i * spacing + spacing / 2,
            baseY: j * spacing + spacing / 2,
            size: 1.5,
            vx: 0,
            vy: 0,
            density: Math.random() * 20 + 10,
          });
        }
      }
    };

    const handleMouseMove = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };

    const handleMouseLeave = () => {
      mouse.x = null;
      mouse.y = null;
    };

    const animate = () => {
      // Skip animation if not initialized
      if (!isInitialized || !canvas.width || !canvas.height) {
        animationFrameId = requestAnimationFrame(animate);
        return;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      time += 0.008;

      particles.forEach((particle, index) => {
        // Calculate wave effect
        const waveX = Math.sin(particle.baseY * 0.008 + time) * 15;
        const waveY = Math.cos(particle.baseX * 0.008 + time) * 15;

        const targetX = particle.baseX + waveX;
        const targetY = particle.baseY + waveY;

        // Mouse interaction
        if (mouse.x !== null && mouse.y !== null) {
          const dx = mouse.x - particle.x;
          const dy = mouse.y - particle.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          const maxDistance = 120;

          if (distance < maxDistance && distance > 0) {
            const force = (maxDistance - distance) / maxDistance;
            const dirX = -dx / distance;
            const dirY = -dy / distance;

            particle.vx += dirX * force * 2;
            particle.vy += dirY * force * 2;
          }
        }

        // Apply velocity
        particle.vx += (targetX - particle.x) * 0.03;
        particle.vy += (targetY - particle.y) * 0.03;

        // Damping
        particle.vx *= 0.9;
        particle.vy *= 0.9;

        // Update position
        particle.x += particle.vx;
        particle.y += particle.vy;

        // Ensure values are finite before drawing
        if (!Number.isFinite(particle.x) || !Number.isFinite(particle.y)) {
          particle.x = particle.baseX;
          particle.y = particle.baseY;
          particle.vx = 0;
          particle.vy = 0;
        }

        // Draw particle
        const opacity = 0.6;
        ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();

        // Draw connections to nearby particles
        particles.forEach((other, otherIndex) => {
          if (otherIndex <= index) return; // Avoid duplicate lines

          const dx = particle.x - other.x;
          const dy = particle.y - other.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          const maxConnectionDistance = 80;

          if (distance < maxConnectionDistance && distance > 0) {
            const lineOpacity = (1 - distance / maxConnectionDistance) * 0.2;
            ctx.strokeStyle = `rgba(255, 255, 255, ${lineOpacity})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(particle.x, particle.y);
            ctx.lineTo(other.x, other.y);
            ctx.stroke();
          }
        });
      });

      animationFrameId = requestAnimationFrame(animate);
    };

    // Initialize
    resize();

    // Start animation only after initialization
    if (isInitialized) {
      animate();
    }

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseleave', handleMouseLeave);

    // Ensure animation starts even if resize didn't trigger it
    setTimeout(() => {
      if (isInitialized && !animationFrameId) {
        animate();
      }
    }, 100);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 z-0"
      style={{ background: 'transparent', pointerEvents: 'none' }}
    />
  );
}
