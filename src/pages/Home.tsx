import { useNavigate } from 'react-router-dom';
import { memo, useState, useCallback, useEffect } from 'react';
import { ChevronUp, Shield } from 'lucide-react';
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
      className={`min-h-screen bg-gradient-to-br from-[#0a1628] via-[#0d2137] to-[#0a1628] flex flex-col items-center justify-center relative overflow-hidden cursor-pointer select-none transition-all duration-500 ${isTransitioning ? 'opacity-0 scale-110' : 'opacity-100'}`}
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
        {/* Radial gradient glow */}
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gradient-radial from-primary/20 via-primary/5 to-transparent rounded-full blur-3xl animate-pulse" style={{ animationDuration: '4s' }}></div>
        
        {/* Floating particles */}
        <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-primary/30 rounded-full animate-float" style={{ animationDelay: '0s' }}></div>
        <div className="absolute top-1/3 right-1/4 w-3 h-3 bg-accent/30 rounded-full animate-float" style={{ animationDelay: '1s' }}></div>
        <div className="absolute bottom-1/3 left-1/3 w-2 h-2 bg-primary/20 rounded-full animate-float" style={{ animationDelay: '2s' }}></div>
        <div className="absolute bottom-1/4 right-1/3 w-4 h-4 bg-accent/20 rounded-full animate-float" style={{ animationDelay: '0.5s' }}></div>
        
        {/* Grid pattern */}
        <div className="absolute inset-0 opacity-[0.02]" style={{ 
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
          backgroundSize: '50px 50px'
        }}></div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 space-y-8">
        {/* Logo with glow effect */}
        <div className="relative group">
          <div className="absolute inset-0 bg-gradient-to-br from-primary to-accent rounded-3xl blur-2xl opacity-40 group-hover:opacity-60 transition-opacity duration-700 scale-110"></div>
          <div className="relative w-32 h-32 sm:w-40 sm:h-40 md:w-48 md:h-48 rounded-3xl overflow-hidden shadow-2xl ring-4 ring-white/10 bg-gradient-to-br from-card to-card/80 p-3 backdrop-blur-sm animate-float hover:ring-primary/50 transition-all duration-500">
            <img 
              src={logoKgs} 
              alt="KGS Logo" 
              className="w-full h-full object-contain drop-shadow-lg"
              loading="eager"
            />
          </div>
        </div>

        {/* Brand Text */}
        <div className="space-y-4">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Shield className="w-5 h-5 text-primary animate-pulse" />
            <span className="text-xs sm:text-sm font-medium tracking-[0.3em] text-primary/80 uppercase">
              KGS Security
            </span>
            <Shield className="w-5 h-5 text-primary animate-pulse" />
          </div>
          
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-display font-bold tracking-tight">
            <span className="bg-gradient-to-r from-white via-white/95 to-white/80 bg-clip-text text-transparent">
              Secure
            </span>
            <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
              Rounds
            </span>
          </h1>
          
          <p className="text-lg sm:text-xl md:text-2xl text-white/60 font-light max-w-md leading-relaxed">
            Gestion intelligente des rondes de sécurité
          </p>
        </div>

        {/* Swipe Indicator */}
        <div className="pt-8 sm:pt-12 flex flex-col items-center gap-3 animate-bounce" style={{ animationDuration: '2s' }}>
          <div className="flex flex-col items-center gap-1">
            <ChevronUp className="w-6 h-6 text-white/40" />
            <ChevronUp className="w-6 h-6 text-white/60 -mt-3" />
            <ChevronUp className="w-6 h-6 text-white/80 -mt-3" />
          </div>
          <p className="text-sm sm:text-base text-white/50 font-light tracking-wide">
            Glisser vers le haut ou toucher pour continuer
          </p>
        </div>
      </div>

      {/* Bottom Gradient */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[#0a1628] to-transparent pointer-events-none"></div>

      {/* Version Badge */}
      <div className="absolute bottom-6 text-center">
        <p className="text-xs text-white/30 font-light tracking-wider">
          v2.0 • Karda Globale Sécurité
        </p>
      </div>
    </div>
  );
});

Home.displayName = 'Home';

export default Home;
