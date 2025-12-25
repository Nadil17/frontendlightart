import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { productsAPI, getImageUrl, type Product } from './services/api';
import { detectUserCountry, getDisplayPrice, getUserCountry } from './utils/currency';
import CountrySelector from './components/CountrySelector';

const Snowfall = () => {
  const flakes = Array.from({ length: 50 }).map((_, i) => ({
    id: i,
    left: `${Math.random() * 100}vw`,
    animationDuration: `${Math.random() * 5 + 5}s`,
    animationDelay: `${Math.random() * 5}s`,
    opacity: Math.random() * 0.5 + 0.3,
    size: `${Math.random() * 10 + 10}px`
  }));

  return (
    <>
      {flakes.map((flake) => (
        <div
          key={flake.id}
          className="snowflake"
          style={{
            left: flake.left,
            animationDuration: flake.animationDuration,
            animationDelay: flake.animationDelay,
            opacity: flake.opacity,
            fontSize: flake.size
          }}
        >
          ❄
        </div>
      ))}
    </>
  );
};

const frameColorHex: Record<string, string> = {
  black: '#1a1a1a',
  white: '#ffffff',
  wood: '#8B5A2B',
  gold: '#d4af37',
};

const Store = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [userCountry, setUserCountry] = useState('US');

  useEffect(() => {
    // Detect user country
    detectUserCountry().then(country => {
      setUserCountry(country);
    });

    productsAPI.getAll()
      .then((res) => setProducts(res.products.filter(p => !p.is_custom)))
      .catch(console.error)
      .finally(() => setIsLoading(false));

    // Listen for country changes
    const handleCountryChange = () => {
      setUserCountry(getUserCountry());
    };
    window.addEventListener('countrychange', handleCountryChange);
    return () => window.removeEventListener('countrychange', handleCountryChange);
  }, []);

  return (
    <div className="min-h-screen bg-white text-[#1d1d1f] selection:bg-[#B22222] selection:text-white relative overflow-hidden">
      <Snowfall />
      {/* Decorative Garland Top */}
      <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-[#B22222] via-[#D4AF37] to-[#B22222] z-50"></div>

      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link to="/" className="text-xl font-semibold tracking-tight hover:opacity-80 transition-opacity">
            LightArts
          </Link>
          <div className="flex items-center gap-4">
            
            <Link to="/" className="text-sm font-medium text-[#1d1d1f] hover:text-[#B22222] transition-colors">
              Home
            </Link>
            <Link
              to="/custom"
              className="btn-christmas px-4 py-1.5 rounded-full text-sm font-medium"
            >
              Create Custom
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="py-16 px-6 text-center bg-gradient-to-b from-blue-50 to-white relative">
        <div className="absolute top-10 left-10 text-4xl opacity-20 rotate-12">❄️</div>
        <div className="absolute bottom-10 right-10 text-6xl opacity-20 -rotate-12">☃️</div>
        
        <h1 className="text-4xl md:text-5xl font-semibold mb-4 tracking-tight">
          <span className="text-[#B22222] font-christmas text-6xl block mb-2">Winter Market</span>
          Store.
        </h1>
        <p className="text-xl text-[#86868b] max-w-2xl mx-auto mb-8">
          Find the perfect gift for everyone on your list.
        </p>
        <Link 
          to="/custom"
          className="inline-flex items-center gap-2 bg-[#B22222] text-white px-8 py-3 rounded-full font-medium hover:bg-[#8B0000] transition-colors shadow-lg shadow-red-200"
        >
          🎁 Create a Custom Gift
        </Link>
      </section>

      {/* Product Collection */}
      <section className="py-16 px-6 max-w-7xl mx-auto">
        <h2 className="text-2xl font-semibold mb-8 flex items-center gap-2">
          <span className="text-[#B22222]">🎄</span> Ready-made Frames
        </h2>
        
        {isLoading ? (
          <div className="text-center py-20">
            <div className="w-12 h-12 border-4 border-gray-200 border-t-black rounded-full animate-spin mx-auto" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-12">
            {products.map((product, index) => (
              <Link to={`/store/product/${product.id}`} key={product.id} className="group cursor-pointer block relative">
                {/* Holly Decoration */}
                <div className="absolute -top-2 -right-2 z-10 text-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300">🌿</div>
                
                <div className="aspect-[4/5] bg-[#f5f5f7] rounded-[24px] mb-6 overflow-hidden relative transition-all duration-500 group-hover:scale-[1.02] group-hover:shadow-xl group-hover:shadow-red-100 border-2 border-transparent group-hover:border-[#B22222]/10">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div 
                      className="w-48 h-48 bg-white shadow-2xl rounded-xl overflow-hidden relative"
                      style={{ border: `12px solid ${frameColorHex[product.frame_color] || '#1a1a1a'}` }}
                    >
                      {product.image_url ? (
                        <img 
                          src={product.image_url.startsWith('http') ? product.image_url : getImageUrl(product.image_url)} 
                          alt={product.name} 
                          className="w-full h-full object-cover" 
                        />
                      ) : (
                        <div className="w-full h-full bg-gray-100 flex items-center justify-center text-gray-400">
                          No Image
                        </div>
                      )}
                      <div className="absolute inset-0 shadow-[inset_0_0_20px_rgba(0,0,0,0.2)] pointer-events-none"></div>
                    </div>
                  </div>
                </div>
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-xl font-semibold mb-1">{product.name}</h3>
                    <p className="text-[#86868b] text-sm">{product.description?.slice(0, 40)}...</p>
                  </div>
                  {index === 0 && (
                    <span className="bg-black text-white text-xs font-medium px-2.5 py-1 rounded-full">Best Seller</span>
                  )}
                  {index === 1 && (
                    <span className="bg-[#B22222] text-white text-xs font-medium px-2.5 py-1 rounded-full">New</span>
                  )}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4">
                  <span className="font-semibold text-lg">{getDisplayPrice(20, userCountry)}</span>
                  <span className="text-[#B22222] text-sm font-medium flex items-center gap-1">
                    View Details <span className="text-lg">›</span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Custom Frame CTA */}
      <section className="py-20 px-6 bg-[#8B0000] text-white relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[url('https://www.transparenttextures.com/patterns/snow.png')]"></div>
        
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <h2 className="text-3xl md:text-4xl font-semibold mb-4 font-christmas text-5xl text-[#D4AF37]">Santa's Workshop</h2>
          <p className="text-white/80 text-lg mb-8 max-w-2xl mx-auto">
            Create your own custom frame with our special effects. Upload your image and choose from 
            <span className="text-[#D4AF37] font-bold"> Pencil Sketch</span> or 
            <span className="text-[#D4AF37] font-bold"> Background Removal</span> effects.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link 
              to="/custom"
              className="bg-white text-[#8B0000] px-8 py-4 rounded-full font-medium hover:bg-[#f5f5f7] transition-colors shadow-lg"
            >
              Create Custom Gift — {getDisplayPrice(20, userCountry)}
            </Link>
          </div>
          
          {/* Feature Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-12 text-left">
            <div className="bg-white/10 rounded-2xl p-6 border border-white/20 backdrop-blur-sm">
              <div className="text-3xl mb-3">✏️</div>
              <h3 className="font-semibold text-lg mb-2 text-[#D4AF37]">Pencil Sketch Effect</h3>
              <p className="text-white/80 text-sm">
                Your image appears as an elegant hand-drawn pencil sketch when the light is off. 
                Perfect for portraits and memorable moments.
              </p>
            </div>
            <div className="bg-white/10 rounded-2xl p-6 border border-white/20 backdrop-blur-sm">
              <div className="text-3xl mb-3">🎭</div>
              <h3 className="font-semibold text-lg mb-2 text-[#D4AF37]">Background Removal</h3>
              <p className="text-white/80 text-sm">
                Only the characters are visible on a clean white background. 
                Creates a magical floating effect when lit.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 border-t border-gray-100 text-center text-[#86868b] text-xs">
        <p>© 2025 LightArts. Handmade with Love.</p>
        <Link to="/admin/login" className="text-[#86868b] hover:text-black mt-2 inline-block">
          Admin
        </Link>
      </footer>
    </div>
  );
};

export default Store;
