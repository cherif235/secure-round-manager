import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Shield, MapPin, Camera, FileText, TrendingUp, Clock } from 'lucide-react';
import logoKgs from '@/assets/logo-kgs.jpg';
import screenshotDashboard from '@/assets/screenshot-dashboard.png';
import screenshotCheckpoints from '@/assets/screenshot-checkpoints.png';
import screenshotValidation from '@/assets/screenshot-validation.png';

const Home = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: MapPin,
      title: 'Validation GPS',
      description: 'Localisation précise des rondes avec validation GPS automatique'
    },
    {
      icon: Camera,
      title: 'Photos horodatées',
      description: 'Capture photo obligatoire à chaque checkpoint avec métadonnées'
    },
    {
      icon: FileText,
      title: 'Rapports complets',
      description: 'Génération automatique de rapports PDF professionnels'
    },
    {
      icon: Shield,
      title: 'Traçabilité totale',
      description: 'Historique complet des rondes et incidents pour vos clients'
    },
    {
      icon: TrendingUp,
      title: 'Dashboard manager',
      description: 'Suivi en temps réel des équipes et statistiques détaillées'
    },
    {
      icon: Clock,
      title: 'Mode hors-ligne',
      description: 'Fonctionne sans connexion, synchronisation automatique'
    }
  ];

  const screenshots = [
    { src: screenshotDashboard, alt: 'Dashboard agent', title: 'Interface agent' },
    { src: screenshotCheckpoints, alt: 'Liste checkpoints', title: 'Checkpoints' },
    { src: screenshotValidation, alt: 'Validation checkpoint', title: 'Validation' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background/95 to-primary/5">
      {/* Hero Section */}
      <header className="container mx-auto px-4 py-6 sm:py-8">
        <div className="flex flex-col items-center text-center space-y-6 sm:space-y-8 animate-fade-in">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden shadow-xl ring-4 ring-primary/20 bg-card p-2 animate-float hover:ring-primary/40 transition-all duration-500">
            <img 
              src={logoKgs} 
              alt="KGS Logo" 
              className="w-full h-full object-contain"
              loading="eager"
            />
          </div>
          
          <div className="space-y-3 sm:space-y-4 max-w-3xl">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-display font-bold gradient-text leading-tight">
              Solution de gestion des rondes de sécurité
            </h1>
            <p className="text-base sm:text-lg md:text-xl text-muted-foreground px-4">
              Simplifiez les rondes de vos agents et garantissez une traçabilité complète pour vos clients PNUD, PAM, UNICEF
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 w-full sm:w-auto px-4 animate-fade-in" style={{ animationDelay: '0.2s' }}>
            <Button 
              onClick={() => navigate('/login')} 
              size="lg"
              className="btn-premium shadow-glow-primary text-base sm:text-lg h-12 sm:h-14 px-6 sm:px-8 w-full sm:w-auto group"
            >
              <Shield className="w-5 h-5 mr-2 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-12" />
              Accéder à l'application
            </Button>
            <Button 
              onClick={() => navigate('/documentation')} 
              variant="outline"
              size="lg"
              className="text-base sm:text-lg h-12 sm:h-14 px-6 sm:px-8 border-primary/30 hover:bg-primary/5 hover:border-primary/50 w-full sm:w-auto transition-all duration-300 group"
            >
              <FileText className="w-5 h-5 mr-2 transition-transform duration-300 group-hover:scale-110" />
              Documentation
            </Button>
          </div>
        </div>
      </header>

      {/* Features Grid */}
      <section className="container mx-auto px-4 py-8 sm:py-12 md:py-16 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-primary/5 to-transparent pointer-events-none"></div>
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-display font-bold text-center mb-8 sm:mb-12 md:mb-16 animate-fade-in relative">
          <span className="gradient-text">Fonctionnalités clés</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 md:gap-8 relative">
          {features.map((feature, index) => (
            <Card 
              key={index} 
              className="glass-effect-strong border-2 border-primary/20 hover:border-primary/50 transition-all duration-500 hover-lift animate-scale-in group cursor-pointer overflow-hidden relative"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-primary/0 via-primary/0 to-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <CardContent className="p-5 sm:p-6 md:p-8 relative z-10">
                <div className="flex items-start justify-between mb-4 sm:mb-6">
                  <div className="p-3 sm:p-4 bg-gradient-to-br from-primary-light to-primary-light/30 rounded-2xl shadow-lg transition-all duration-500 group-hover:scale-110 group-hover:rotate-6 group-hover:shadow-glow-primary">
                    <feature.icon className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 text-primary transition-all duration-500 group-hover:text-accent" />
                  </div>
                </div>
                <h3 className="text-lg sm:text-xl md:text-2xl font-bold mb-2 sm:mb-3 transition-colors duration-300 group-hover:text-primary leading-tight">
                  {feature.title}
                </h3>
                <p className="text-sm sm:text-base text-muted-foreground transition-colors duration-300 group-hover:text-foreground leading-relaxed">
                  {feature.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Screenshots Section */}
      <section className="container mx-auto px-4 py-8 sm:py-12 md:py-16">
        <h2 className="text-2xl sm:text-3xl font-display font-bold text-center mb-6 sm:mb-8 md:mb-12 animate-fade-in">
          Interface intuitive
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 md:gap-8">
          {screenshots.map((screenshot, index) => (
            <Card 
              key={index} 
              className="glass-effect border-primary/20 overflow-hidden hover-lift animate-scale-in group"
              style={{ animationDelay: `${index * 0.15}s` }}
            >
              <CardContent className="p-0">
                <div className="overflow-hidden">
                  <img 
                    src={screenshot.src} 
                    alt={screenshot.alt}
                    className="w-full h-auto object-cover transition-transform duration-700 group-hover:scale-105"
                    loading="lazy"
                  />
                </div>
                <div className="p-3 sm:p-4 bg-card/50 backdrop-blur-sm transition-colors duration-300 group-hover:bg-primary/10">
                  <p className="text-sm sm:text-base font-medium text-center transition-colors duration-300 group-hover:text-primary">{screenshot.title}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Benefits Section */}
      <section className="container mx-auto px-4 py-8 sm:py-12 md:py-16">
        <Card className="glass-effect-strong border-primary/30 max-w-4xl mx-auto hover-lift transition-all duration-500">
          <CardContent className="p-6 sm:p-8 md:p-10">
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-center mb-6 sm:mb-8 gradient-text">
              Avantages pour KGS
            </h2>
            <div className="space-y-4 sm:space-y-6">
              <div className="flex gap-3 sm:gap-4 animate-fade-in group" style={{ animationDelay: '0.1s' }}>
                <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0 transition-all duration-300 group-hover:scale-150 group-hover:bg-accent"></div>
                <div>
                  <h3 className="font-semibold text-base sm:text-lg mb-1 sm:mb-2 transition-colors duration-300 group-hover:text-primary">Gain de temps considérable</h3>
                  <p className="text-sm sm:text-base text-muted-foreground transition-colors duration-300 group-hover:text-foreground">Élimination des rapports papier et saisie manuelle. Génération automatique des comptes-rendus.</p>
                </div>
              </div>
              <div className="flex gap-3 sm:gap-4 animate-fade-in group" style={{ animationDelay: '0.2s' }}>
                <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0 transition-all duration-300 group-hover:scale-150 group-hover:bg-accent"></div>
                <div>
                  <h3 className="font-semibold text-base sm:text-lg mb-1 sm:mb-2 transition-colors duration-300 group-hover:text-primary">Confiance client renforcée</h3>
                  <p className="text-sm sm:text-base text-muted-foreground transition-colors duration-300 group-hover:text-foreground">Preuves GPS et photos horodatées pour vos clients PNUD, PAM, UNICEF. Traçabilité complète et incontestable.</p>
                </div>
              </div>
              <div className="flex gap-3 sm:gap-4 animate-fade-in group" style={{ animationDelay: '0.3s' }}>
                <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0 transition-all duration-300 group-hover:scale-150 group-hover:bg-accent"></div>
                <div>
                  <h3 className="font-semibold text-base sm:text-lg mb-1 sm:mb-2 transition-colors duration-300 group-hover:text-primary">Supervision simplifiée</h3>
                  <p className="text-sm sm:text-base text-muted-foreground transition-colors duration-300 group-hover:text-foreground">Dashboard manager pour suivre en temps réel toutes les équipes et identifier rapidement les anomalies.</p>
                </div>
              </div>
              <div className="flex gap-3 sm:gap-4 animate-fade-in group" style={{ animationDelay: '0.4s' }}>
                <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0 transition-all duration-300 group-hover:scale-150 group-hover:bg-accent"></div>
                <div>
                  <h3 className="font-semibold text-base sm:text-lg mb-1 sm:mb-2 transition-colors duration-300 group-hover:text-primary">Fiabilité terrain</h3>
                  <p className="text-sm sm:text-base text-muted-foreground transition-colors duration-300 group-hover:text-foreground">Mode hors-ligne pour fonctionner même sans réseau. Données sécurisées et synchronisées automatiquement.</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-12 sm:py-16 md:py-20 text-center">
        <div className="max-w-2xl mx-auto space-y-6 sm:space-y-8 animate-fade-in">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-display font-bold gradient-text">
            Prêt à moderniser vos rondes de sécurité ?
          </h2>
          <Button 
            onClick={() => navigate('/login')} 
            size="lg"
            className="btn-premium shadow-glow-primary text-base sm:text-lg h-12 sm:h-14 px-8 sm:px-12 w-full sm:w-auto group animate-pulse-glow"
          >
            <Shield className="w-5 h-5 mr-2 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-12" />
            Tester l'application
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/40 py-6 sm:py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>© 2024 KGS - Solution proposée par DELTARIA</p>
        </div>
      </footer>
    </div>
  );
};

export default Home;