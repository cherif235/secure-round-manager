import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Shield, MapPin, Camera, FileText, TrendingUp, Clock, QrCode, CheckCircle, Download } from 'lucide-react';
import { memo } from 'react';
import logoKgs from '@/assets/logo-kgs.jpg';
import screenshotDashboard from '@/assets/screenshot-dashboard.png';
import screenshotCheckpoints from '@/assets/screenshot-checkpoints.png';
import screenshotValidation from '@/assets/screenshot-validation.png';
import screenshotDashboardManager from '@/assets/screenshot-dashboard-manager.png';

const Home = memo(() => {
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
    { src: screenshotDashboardManager, alt: 'Dashboard manager avec statistiques', title: 'Dashboard Manager' },
    { src: screenshotCheckpoints, alt: 'Liste checkpoints avec progression', title: 'Gestion des rondes' },
    { src: screenshotValidation, alt: 'Validation checkpoint avec photo GPS', title: 'Validation terrain' }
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
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-display font-bold gradient-text leading-tight">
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
            <Button 
              onClick={() => navigate('/devis')} 
              variant="outline"
              size="lg"
              className="text-base sm:text-lg h-12 sm:h-14 px-6 sm:px-8 border-green-600/30 hover:bg-green-600/5 hover:border-green-600/50 w-full sm:w-auto transition-all duration-300 group"
            >
              <Download className="w-5 h-5 mr-2 transition-transform duration-300 group-hover:scale-110" />
              Télécharger le devis
            </Button>
          </div>
        </div>
      </header>

      {/* QR Code Anti-Fraude Hero Section */}
      <section className="container mx-auto px-4 py-8 sm:py-12 md:py-16">
        <Card className="glass-effect-strong border-2 border-accent/40 max-w-5xl mx-auto overflow-hidden hover-lift animate-scale-in relative group" style={{ animationDelay: '0.3s' }}>
          <div className="absolute inset-0 bg-gradient-to-br from-accent/5 via-primary/5 to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-accent via-primary to-accent"></div>
          <CardContent className="p-6 sm:p-8 md:p-12 relative z-10">
            <div className="flex flex-col lg:flex-row items-center gap-6 sm:gap-8 md:gap-12">
              <div className="flex-shrink-0">
                <div className="w-24 h-24 sm:w-32 sm:h-32 md:w-40 md:h-40 bg-gradient-to-br from-accent to-primary rounded-3xl shadow-2xl flex items-center justify-center animate-float group-hover:shadow-glow-accent transition-all duration-500 group-hover:scale-110">
                  <QrCode className="w-12 h-12 sm:w-16 sm:h-16 md:w-20 md:h-20 text-white" strokeWidth={2.5} />
                </div>
              </div>
              <div className="flex-1 space-y-4 sm:space-y-6 text-center lg:text-left">
                <div className="space-y-2 sm:space-y-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-accent/10 rounded-full border border-accent/30 text-xs sm:text-sm font-semibold text-accent">
                    <CheckCircle className="w-3 h-3 sm:w-4 sm:h-4" />
                    Système révolutionnaire
                  </div>
                  <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-display font-bold gradient-text leading-tight">
                    QR Code Anti-Fraude
                  </h2>
                  <p className="text-sm sm:text-base md:text-lg text-muted-foreground leading-relaxed">
                    La technologie la plus avancée pour garantir l'authenticité des rondes et éliminer toute tentative de fraude
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div className="flex items-start gap-2 sm:gap-3 text-left group/item">
                    <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-accent mt-1.5 sm:mt-2 flex-shrink-0 transition-all duration-300 group-hover/item:scale-150"></div>
                    <div>
                      <p className="font-semibold text-sm sm:text-base transition-colors duration-300 group-hover/item:text-accent">Preuve irréfutable</p>
                      <p className="text-xs sm:text-sm text-muted-foreground">QR unique + GPS + Photo horodatée</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 sm:gap-3 text-left group/item">
                    <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-accent mt-1.5 sm:mt-2 flex-shrink-0 transition-all duration-300 group-hover/item:scale-150"></div>
                    <div>
                      <p className="font-semibold text-sm sm:text-base transition-colors duration-300 group-hover/item:text-accent">Scan instantané</p>
                      <p className="text-xs sm:text-sm text-muted-foreground">Validation en moins de 2 secondes</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 sm:gap-3 text-left group/item">
                    <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-accent mt-1.5 sm:mt-2 flex-shrink-0 transition-all duration-300 group-hover/item:scale-150"></div>
                    <div>
                      <p className="font-semibold text-sm sm:text-base transition-colors duration-300 group-hover/item:text-accent">Traçabilité totale</p>
                      <p className="text-xs sm:text-sm text-muted-foreground">Historique inaltérable de chaque ronde</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 sm:gap-3 text-left group/item">
                    <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-accent mt-1.5 sm:mt-2 flex-shrink-0 transition-all duration-300 group-hover/item:scale-150"></div>
                    <div>
                      <p className="font-semibold text-sm sm:text-base transition-colors duration-300 group-hover/item:text-accent">Conformité clients</p>
                      <p className="text-xs sm:text-sm text-muted-foreground">Standards PNUD, PAM, UNICEF</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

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
      <section className="container mx-auto px-4 py-8 sm:py-12 md:py-16 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-accent/5 pointer-events-none"></div>
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-display font-bold text-center mb-8 sm:mb-12 md:mb-16 animate-fade-in relative">
          <span className="gradient-text">Interface intuitive</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 md:gap-8 relative">
          {screenshots.map((screenshot, index) => (
            <Card 
              key={index} 
              className="glass-effect-strong border-2 border-primary/20 hover:border-accent/50 overflow-hidden hover-lift animate-scale-in group relative"
              style={{ animationDelay: `${index * 0.15}s` }}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-accent/0 via-accent/0 to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <CardContent className="p-0 relative">
                <div className="overflow-hidden relative">
                  <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-10 pointer-events-none"></div>
                  <img 
                    src={screenshot.src} 
                    alt={screenshot.alt}
                    className="w-full h-auto object-cover transition-all duration-700 group-hover:scale-110"
                    loading="lazy"
                  />
                </div>
                <div className="p-4 sm:p-5 bg-gradient-to-br from-card/80 to-card/95 backdrop-blur-md border-t border-border/50 transition-all duration-500 group-hover:from-primary/10 group-hover:to-accent/10 relative z-10">
                  <p className="text-base sm:text-lg font-bold text-center transition-colors duration-300 group-hover:text-primary leading-tight">{screenshot.title}</p>
                  <p className="text-xs sm:text-sm text-muted-foreground text-center mt-1 opacity-0 group-hover:opacity-100 transition-opacity duration-500">{screenshot.alt}</p>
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
          <p>© {new Date().getFullYear()} KGS - Solution proposée par DELTARIA</p>
        </div>
      </footer>
    </div>
  );
});

Home.displayName = 'Home';

export default Home;