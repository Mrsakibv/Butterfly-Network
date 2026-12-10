import React, { useEffect, useRef } from 'react';

export const ParticleBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Particle definition
    interface Particle {
      x: number;
      y: number;
      size: number;
      speedX: number;
      speedY: number;
      opacity: number;
      maxOpacity: number;
      color: string;
      pulseSpeed: number;
      pulseAngle: number;
    }

    const colors = [
      'rgba(168, 85, 247, ',  // purple
      'rgba(139, 92, 246, ',  // violet
      'rgba(56, 189, 248, ',  // sky
      'rgba(192, 132, 252, ', // light purple
      'rgba(129, 140, 248, ', // indigo
    ];

    const particleCount = Math.min(Math.floor(window.innerWidth / 28), 50);
    const particles: Particle[] = [];

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 2 + 1,
        speedX: (Math.random() - 0.5) * 0.4,
        speedY: (Math.random() - 0.5) * 0.4 - 0.15, // slight upward drift
        opacity: Math.random() * 0.6,
        maxOpacity: Math.random() * 0.5 + 0.2,
        color: colors[Math.floor(Math.random() * colors.length)],
        pulseSpeed: Math.random() * 0.02 + 0.005,
        pulseAngle: Math.random() * Math.PI * 2,
      });
    }

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      particles.forEach((p) => {
        p.x += p.speedX;
        p.y += p.speedY;
        p.pulseAngle += p.pulseSpeed;

        // Wrap around boundaries
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        const currentOpacity = (Math.sin(p.pulseAngle) * 0.5 + 0.5) * p.maxOpacity;

        // Soft glow particle
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `${p.color}${currentOpacity})`;
        ctx.shadowBlur = p.size * 3;
        ctx.shadowColor = `${p.color}0.8)`;
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const sideWidth = 'calc((100vw - 1280px) / 2)';

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 opacity-40 mix-blend-screen"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-0 left-0 top-0 z-0 hidden overflow-hidden 2xl:block"
        style={{ width: sideWidth }}
      >
        <div className="absolute left-1/2 top-[18%] h-64 w-64 -translate-x-1/2 rounded-full bg-purple-500/[0.07] blur-[90px]" />
        <svg
          viewBox="0 0 180 900"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
          fill="none"
        >
          <path d="M-20 80 C80 130, 45 220, 155 280 S95 420, 175 510 S55 650, 160 760" stroke="rgba(168,85,247,0.16)" strokeWidth="1.5" />
          <path d="M35 0 C20 150, 95 260, 55 390 S130 520, 75 680 S105 820, 40 900" stroke="rgba(56,189,248,0.12)" strokeWidth="1" />
          <path d="M-10 620 C70 560, 110 620, 180 540" stroke="rgba(139,92,246,0.12)" strokeWidth="1" />
          <circle cx="55" cy="390" r="3" fill="rgba(168,85,247,0.35)" />
          <circle cx="155" cy="510" r="2" fill="rgba(56,189,248,0.30)" />
          <circle cx="75" cy="680" r="3" fill="rgba(139,92,246,0.30)" />
        </svg>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-0 right-0 top-0 z-0 hidden overflow-hidden 2xl:block"
        style={{ width: sideWidth }}
      >
        <div className="absolute left-1/2 top-[36%] h-72 w-72 -translate-x-1/2 rounded-full bg-sky-500/[0.06] blur-[100px]" />
        <svg
          viewBox="0 0 180 900"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
          fill="none"
        >
          <path d="M200 70 C95 120, 135 230, 25 290 S110 430, 10 520 S125 660, 20 770" stroke="rgba(56,189,248,0.16)" strokeWidth="1.5" />
          <path d="M145 0 C155 150, 82 250, 125 390 S55 530, 105 680 S72 820, 140 900" stroke="rgba(168,85,247,0.12)" strokeWidth="1" />
          <path d="M190 630 C120 570, 75 620, 0 550" stroke="rgba(139,92,246,0.12)" strokeWidth="1" />
          <circle cx="125" cy="390" r="3" fill="rgba(56,189,248,0.35)" />
          <circle cx="10" cy="520" r="2" fill="rgba(168,85,247,0.30)" />
          <circle cx="105" cy="680" r="3" fill="rgba(139,92,246,0.30)" />
        </svg>
      </div>
    </>
  );
};
