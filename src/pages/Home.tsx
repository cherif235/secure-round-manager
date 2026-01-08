import { useNavigate } from 'react-router-dom';
import { memo, useState, useCallback, useEffect } from 'react';
import { ChevronUp } from 'lucide-react';
import logoKgs from '@/assets/logo-kgs.jpg';

const Home = memo(() => {
  const navigate = useNavigate();
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [translateY, setTranslateY] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    setTouchStart(e.touches[0].clientY);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (touchStart === null) return;
    const diff = touchStart - e.touches[0].clientY;
    if (diff > 0) {
      setTranslateY(Math.min(diff * 0.5, 150));
    }
  }, [touchStart]);

  const handleTouchEnd = useCallback(() => {
    if (translateY > 80) {
      setIsTransitioning(true);
      setTimeout(() => navigate('/login'), 400);
    } else {
      setTranslateY(0);
    }
    setTouchStart(null);
  }, [translateY, navigate]);

  const handleClick = useCallback(() => {
    setIsTransitioning(true);
    setTimeout(() => navigate('/login'), 400);
  }, [navigate]);

  // Keyboard support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        handleClick();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleClick]);

  return (
    <div 
      className={`min-h-screen bg-[#080f1a] flex flex-col items-center justify-center relative overflow-hidden cursor-pointer select-none transition-all duration-500 ${isTransitioning ? 'opacity-0 scale-105' : 'opacity-100'}`}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onClick={handleClick}
      style={{ transform: `translateY(-${translateY}px)` }}
      role="button"
      tabIndex={0}
      aria-label="Toucher pour se connecter"
    >
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Main gradient orb */}
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full blur-[120px] opacity-40"
          style={{ background: 'radial-gradient(circle, hsl(215 85% 45% / 0.6) 0%, hsl(186 85% 46% / 0.3) 50%, transparent 70%)' }}
        />
        
        {/* Secondary accent orb */}
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 w-[500px] h-[300px] rounded-full blur-[100px] opacity-30"
          style={{ background: 'radial-gradient(ellipse, hsl(186 85% 50% / 0.5) 0%, transparent 70%)' }}
        />
        
        {/* Subtle grid pattern */}
        <div className="absolute inset-0 opacity-[0.03]" style={{ 
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.15) 1px, transparent 1px)',
          backgroundSize: '48px 48px'
        }} />
        
        {/* Floating particles */}
        <div className="absolute top-1/4 left-1/4 w-1.5 h-1.5 bg-primary/40 rounded-full animate-float" style={{ animationDelay: '0s' }} />
        <div className="absolute top-1/3 right-1/4 w-2 h-2 bg-accent/30 rounded-full animate-float" style={{ animationDelay: '1s' }} />
        <div className="absolute bottom-1/3 left-1/3 w-1.5 h-1.5 bg-primary/30 rounded-full animate-float" style={{ animationDelay: '2s' }} />
        <div className="absolute bottom-1/4 right-1/3 w-2.5 h-2.5 bg-accent/25 rounded-full animate-float" style={{ animationDelay: '0.5s' }} />
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 space-y-10">
        {/* Logo with elegant glow */}
        <div className="relative group">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/50 to-accent/40 rounded-[2rem] blur-2xl opacity-50 group-hover:opacity-70 transition-opacity duration-700 scale-125" />
          <div className="relative w-32 h-32 sm:w-36 sm:h-36 md:w-44 md:h-44 rounded-[2rem] overflow-hidden shadow-2xl ring-1 ring-white/10 bg-gradient-to-br from-[#0f1a2d] to-[#0a1220] p-4 backdrop-blur-sm animate-float hover:ring-primary/40 transition-all duration-500">
            <img 
              src={logoKgs} 
              alt="KGS Logo" 
              className="w-full h-full object-contain drop-shadow-lg"
              loading="eager"
            />
          </div>
        </div>

        {/* Brand Text */}
        <div className="space-y-5">
          <div className="flex items-center justify-center gap-2 mb-3">
            <span className="text-xs sm:text-sm font-medium tracking-[0.35em] text-white/50 uppercase font-display">
              KGS Security
            </span>
          </div>
          
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-display font-bold tracking-tight leading-none">
            <span className="bg-gradient-to-b from-white via-white/95 to-white/70 bg-clip-text text-transparent">
              Secure
            </span>
            <span className="bg-gradient-to-r from-primary via-accent to-primary bg-[length:200%_100%] bg-clip-text text-transparent animate-gradient-shift">
              Rounds
            </span>
          </h1>
          
          <p className="text-lg sm:text-xl md:text-2xl text-white/45 font-light max-w-md leading-relaxed tracking-wide">
            Gestion intelligente des rondes de sécurité
          </p>
        </div>

        {/* Swipe Indicator */}
        <div className="pt-10 sm:pt-14 flex flex-col items-center gap-4">
          <div className="flex flex-col items-center gap-0.5 animate-bounce" style={{ animationDuration: '2.5s' }}>
            <ChevronUp className="w-5 h-5 text-white/30" />
            <ChevronUp className="w-5 h-5 text-white/50 -mt-2.5" />
            <ChevronUp className="w-5 h-5 text-white/70 -mt-2.5" />
          </div>
          <p className="text-sm sm:text-base text-white/40 font-light tracking-wider">
            Glisser ou toucher pour continuer
          </p>
        </div>
      </div>

      {/* Bottom fade */}
      <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-[#080f1a] via-[#080f1a]/50 to-transparent pointer-events-none" />

      {/* Version Badge */}
      <div className="absolute bottom-8 text-center">
        <p className="text-xs text-white/25 font-light tracking-widest uppercase">
          v2.0 • Karda Globale Sécurité
        </p>
      </div>
    </div>
  );
});

Home.displayName = 'Home';

export default Home;
