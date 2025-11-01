import { useNavigate } from 'react-router-dom';
import { BookOpen, Heart, MessageCircle, MapPin, ShoppingCart, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

const LandingPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <div className="relative min-h-screen flex flex-col items-center justify-center px-6 overflow-hidden">
        <div 
          className="absolute inset-0 opacity-10" 
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1572091574819-ea8bb5394b1d)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        
        <div className="relative z-10 text-center max-w-5xl">
          <div className="mb-8 flex items-center justify-center gap-3">
            <BookOpen className="w-16 h-16 text-amber-700" strokeWidth={1.5} />
            <h1 className="text-7xl sm:text-8xl lg:text-9xl font-bold text-amber-900" style={{ fontFamily: 'Playfair Display, serif' }}>
              LitHub
            </h1>
          </div>
          
          <p className="text-lg sm:text-xl lg:text-2xl text-gray-700 mb-12 max-w-3xl mx-auto font-light">
            Your premier destination for discovering, buying, and selling books. 
            Connect with fellow readers in our vibrant literary community.
          </p>
          
          <Button 
            data-testid="get-started-btn"
            size="lg" 
            className="px-12 py-6 text-lg bg-amber-800 hover:bg-amber-900 text-white rounded-full shadow-2xl transition-all duration-300 hover:scale-105"
            onClick={() => navigate('/auth')}
          >
            Begin Your Journey
          </Button>
        </div>

        <div className="absolute bottom-10 left-1/2 transform -translate-x-1/2 animate-bounce">
          <div className="w-1 h-16 bg-gradient-to-b from-amber-700 to-transparent rounded-full" />
        </div>
      </div>

      {/* Features Section */}
      <div className="py-24 px-6 bg-white/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-5xl font-bold text-center mb-20 text-amber-900" style={{ fontFamily: 'Playfair Display, serif' }}>
            Experience LitHub
          </h2>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-10">
            <FeatureCard 
              icon={<ShoppingCart />}
              title="Buy & Sell"
              description="Discover rare finds or sell your collection with ease. Choose physical pickup or digital transactions."
            />
            <FeatureCard 
              icon={<Heart />}
              title="Curate Your Favorites"
              description="Save books you love and connect with others who share your literary taste."
            />
            <FeatureCard 
              icon={<MessageCircle />}
              title="Community Chat"
              description="Engage in public discussions or private conversations with buyers and sellers."
            />
            <FeatureCard 
              icon={<MapPin />}
              title="Local Pickup"
              description="Choose convenient meeting locations for cash transactions using our interactive map."
            />
            <FeatureCard 
              icon={<Sparkles />}
              title="AI-Powered"
              description="Auto-generate beautiful book covers for your listings with our AI technology."
            />
            <FeatureCard 
              icon={<BookOpen />}
              title="Smart Cart"
              description="30-minute reservation system ensures fair access to popular titles."
            />
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="py-12 bg-amber-900 text-amber-50">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <BookOpen className="w-8 h-8" />
            <span className="text-2xl font-bold" style={{ fontFamily: 'Playfair Display, serif' }}>LitHub</span>
          </div>
          <p className="text-amber-200">Where Stories Find Their Next Chapter</p>
        </div>
      </div>
    </div>
  );
};

const FeatureCard = ({ icon, title, description }) => (
  <div className="group p-8 rounded-2xl bg-gradient-to-br from-white to-amber-50 border border-amber-200 shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-2">
    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-amber-600 to-amber-800 flex items-center justify-center mb-6 text-white group-hover:scale-110 transition-transform duration-300">
      {icon}
    </div>
    <h3 className="text-2xl font-semibold mb-3 text-amber-900" style={{ fontFamily: 'Playfair Display, serif' }}>
      {title}
    </h3>
    <p className="text-gray-600 leading-relaxed">
      {description}
    </p>
  </div>
);

export default LandingPage;
