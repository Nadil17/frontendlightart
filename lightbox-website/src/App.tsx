import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './App.css'
import { ordersAPI, productsAPI, getImageUrl } from './services/api'
import { detectUserCountry, getDisplayPrice, getUserCountry } from './utils/currency'
import CountrySelector from './components/CountrySelector'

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

function App() {
  const [image, setImage] = useState<string | null>(null)
  const [sketchImage, setSketchImage] = useState<string | null>(null)
  const [isLit, setIsLit] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [userCountry, setUserCountry] = useState('US')

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 50 && !isLit) {
        setIsLit(true)
      }
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [isLit])

  // Home page uses a fixed image (admin-controlled via Products).
  // Optionally set `VITE_HERO_PRODUCT_ID` to pin the exact product.
  useEffect(() => {
    // Detect user country
    detectUserCountry().then(country => {
      setUserCountry(country);
    });

    // Listen for country changes
    const handleCountryChange = () => {
      setUserCountry(getUserCountry());
    };
    window.addEventListener('countrychange', handleCountryChange);

    let cancelled = false

    const loadHero = async () => {
      setIsProcessing(true)
      try {
        const heroId = Number(import.meta.env.VITE_HERO_PRODUCT_ID)

        const heroProduct = Number.isFinite(heroId) && heroId > 0
          ? (await productsAPI.getById(heroId)).product
          : (await productsAPI.getAll()).products.find((p) => p.is_active && !!p.image_url) ??
            (await productsAPI.getAll()).products.find((p) => !!p.image_url)

        if (!heroProduct?.image_url) return

        const heroImageUrl = heroProduct.image_url.startsWith('http')
          ? heroProduct.image_url
          : getImageUrl(heroProduct.image_url)

        if (cancelled) return
        setImage(heroImageUrl)

        const preview = await ordersAPI.previewProcessingFromUrl(heroImageUrl, 'pencil_sketch')
        if (cancelled) return
        setSketchImage(getImageUrl(preview.processed_url))
      } catch (error) {
        console.error('Failed to load hero preview:', error)
      } finally {
        if (!cancelled) setIsProcessing(false)
      }
    }

    loadHero()
    return () => {
      cancelled = true
      window.removeEventListener('countrychange', handleCountryChange);
    }
  }, [])

  return (
    <div className="min-h-screen bg-white text-[#1d1d1f] selection:bg-[#B22222] selection:text-white relative overflow-hidden">
      <Snowfall />
      {/* Corner Decorations */}
      <div className="fixed top-0 left-0 text-6xl z-40 pointer-events-none opacity-80 -translate-x-4 -translate-y-4 rotate-45">🌿</div>
      <div className="fixed top-0 right-0 text-6xl z-40 pointer-events-none opacity-80 translate-x-4 -translate-y-4 -rotate-45">🌿</div>

      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="text-xl font-semibold tracking-tight">
            LightArts
          </div>
          <div className="flex items-center gap-4">
            
            <Link to="/store" className="text-sm font-medium text-[#1d1d1f] hover:text-[#B22222] transition-colors">
              Store
            </Link>
            <Link
              to="/custom"
              className="btn-christmas px-4 py-1.5 rounded-full text-sm font-medium"
            >
              Order Now
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="px-6 pt-12 pb-16 max-w-7xl mx-auto text-center relative z-10">
        {/* Hanging Ornaments */}
        <div className="absolute top-0 left-10 text-4xl animate-bounce duration-[3000ms]">🎄</div>
        <div className="absolute top-10 left-32 text-3xl animate-bounce duration-[4000ms] delay-700">🎁</div>
        <div className="absolute top-0 right-10 text-4xl animate-bounce duration-[3500ms] delay-300">🔔</div>
        <div className="absolute top-12 right-32 text-3xl animate-bounce duration-[4500ms] delay-1000">⭐</div>

        <div className="inline-block bg-[#B22222]/10 text-[#B22222] px-4 py-1.5 rounded-full text-sm font-medium mb-6 border border-[#B22222]/20">
          🎅 Christmas Sale is Live!
        </div>

        <h1 className="text-5xl md:text-7xl font-semibold tracking-tight mb-6 text-[#1d1d1f]">
          Light up their <span className="text-[#B22222] font-christmas">Christmas</span>. <br />
          <span className="text-[#D4AF37]">Give a glow that lasts.</span>
        </h1>
        <p className="text-[#1d1d1f] text-xl md:text-2xl font-medium max-w-2xl mx-auto mb-10 leading-relaxed">
          Turn your favorite photos into a stunning, handcrafted light box. 
          The perfect gift for your loved ones.
        </p>

        {/* Simulator Centerpiece */}
        <div className="relative inline-block group perspective-[1500px] mb-12">
          {/* Decorative Gifts */}
          <div className="absolute bottom-0 -left-12 md:-left-24 text-6xl transform -rotate-12 z-0 opacity-80 drop-shadow-lg">🎁</div>
          <div className="absolute bottom-4 -right-12 md:-right-24 text-5xl transform rotate-12 z-0 opacity-80 drop-shadow-lg">🧸</div>

          {/* Pricing Badge */}
          <div className="absolute -top-4 -right-4 z-20 bg-[#B22222] text-white font-medium px-4 py-1.5 rounded-full shadow-lg text-sm transform translate-z-[60px]">
            {getDisplayPrice(20, userCountry)}
          </div>

          {/* 3D Rotatable Box */}
          <div 
            className="relative w-[85vw] max-w-[450px] aspect-square transition-transform duration-100 ease-linear"
            style={{ 
              transformStyle: 'preserve-3d',
              transform: `rotateY(0deg)`
            }}
          >
            {/* Front Face (The Art) */}
            <div 
              className="absolute inset-0 bg-white rounded-[48px] overflow-hidden border-[24px] border-[#1a1a1a]"
              style={{ 
                transform: 'translateZ(25px)',
                boxShadow: isLit 
                  ? '0 0 50px rgba(255,165,0,0.3)' 
                  : '0 10px 30px rgba(0,0,0,0.2)'
              }}
            >
              {/* Inner Shadow Overlay */}
              <div className="absolute inset-0 z-10 pointer-events-none shadow-[inset_0_0_40px_rgba(0,0,0,0.5)] rounded-[24px]"></div>
              
              {/* Glass Reflection */}
              <div className="absolute inset-0 z-20 pointer-events-none bg-gradient-to-tr from-white/10 via-transparent to-transparent opacity-50 rounded-[24px]"></div>

              {image ? (
                <div className="relative w-full h-full bg-white rounded-[24px] overflow-hidden">
                  {/* Sketch Layer (Visible when OFF) */}
                  <img
                    src={sketchImage || image}
                    alt="Sketch Preview"
                    className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
                      isLit ? 'opacity-0' : 'opacity-100'
                    }`}
                    style={{ filter: !sketchImage ? 'grayscale(1) contrast(1.2)' : 'none' }}
                  />
                  
                  {/* Original Layer (Visible when ON) */}
                  <img
                    src={image}
                    alt="Original Preview"
                    className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
                      isLit ? 'opacity-100' : 'opacity-0'
                    } brightness-[1.1] contrast-[1.05] saturate-[1.1]`}
                  />

                  {isProcessing && (
                    <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-20 backdrop-blur-sm">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#0071e3]"></div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-[#f5f5f7] p-8 text-center rounded-[24px]">
                  <div className="w-12 h-12 mb-4 text-[#86868b]">
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <p className="text-[#86868b] font-medium">Preview coming soon</p>
                </div>
              )}
            </div>

            {/* Back Face */}
            <div 
              className="absolute inset-0 bg-[#111] rounded-[48px] border-[24px] border-[#1a1a1a] flex items-center justify-center"
              style={{ transform: 'translateZ(-25px) rotateY(180deg)' }}
            >
              <div className="text-white/20 font-bold text-xl transform -scale-x-100">LightArts</div>
              
              {/* Stand Leg */}
              <div 
                className="absolute bg-[#1a1a1a] rounded-lg border border-white/5 shadow-xl"
                style={{ 
                  width: '80px',
                  height: '240px',
                  bottom: '40px',
                  transformOrigin: 'top center',
                  transform: 'rotateX(-25deg) translateZ(10px)',
                }}
              ></div>
            </div>

            {/* Sides (Thickness = 50px) */}
            {/* Right */}
            <div 
              className="absolute bg-[#1a1a1a] border-l border-white/10"
              style={{ 
                left: '100%',
                top: '48px', bottom: '48px', // Inset to match rounded corners roughly
                width: '50px', 
                transformOrigin: 'left', 
                transform: 'translateZ(25px) rotateY(90deg)'
              }}
            ></div>
             {/* Left */}
            <div 
              className="absolute bg-[#1a1a1a] border-r border-white/10"
              style={{ 
                right: '100%',
                top: '48px', bottom: '48px',
                width: '50px', 
                transformOrigin: 'right', 
                transform: 'translateZ(25px) rotateY(-90deg)'
              }}
            ></div>
             {/* Top */}
            <div 
              className="absolute bg-[#222] border-b border-white/10"
              style={{ 
                bottom: '100%',
                left: '48px', right: '48px',
                height: '50px', 
                transformOrigin: 'bottom', 
                transform: 'translateZ(25px) rotateX(90deg)'
              }}
            ></div>
             {/* Bottom */}
            <div 
              className="absolute bg-[#111] border-t border-white/10"
              style={{ 
                top: '100%',
                left: '48px', right: '48px',
                height: '50px', 
                transformOrigin: 'top', 
                transform: 'translateZ(25px) rotateX(-90deg)'
              }}
            ></div>
          </div>

          {/* Controls Overlay */}
          <div className="mt-16 flex flex-col items-center justify-center gap-6">
            <div className="flex flex-col sm:flex-row gap-4 w-full justify-center">
                <button
                onClick={() => setIsLit(!isLit)}
                className={`w-full sm:w-auto font-medium px-6 py-3 rounded-full transition-all flex items-center justify-center gap-2 text-sm border ${
                    isLit
                    ? 'bg-white text-black border-gray-200 shadow-lg'
                    : 'bg-[#f5f5f7] text-[#1d1d1f] border-transparent hover:bg-[#e8e8ed]'
                }`}
                >
                {isLit ? 'Turn Off' : 'Turn On'}
                </button>
            </div>
          </div>
        </div>
      </header>

      {/* Features Section */}
      <section className="bg-[#f5f5f7] py-16 px-6 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-4 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjAwIDEyMCIgcHJlc2VydmVBc3BlY3RSYXRpbz0ibm9uZSI+PHBhdGggZD0iTTAgMGwxMjAwIDBoMHYxMjBIMHoiIGZpbGw9IiNmZmZmZmYiLz48cGF0aCBkPSJNMCAwYzAgMCA1MCA2MCAxMDAgNjBzMTAwLTYwIDEwMC02MGMwIDAgNTAgNjAgMTAwIDYwczEwMC02MCAxMDAtNjBjMCAwIDUwIDYwIDEwMCA2MHMxMDAtNjAgMTAwLTYwYzAgMCA1MCA2MCAxMDAgNjBzMTAwLTYwIDEwMC02MGMwIDAgNTAgNjAgMTAwIDYwczEwMC02MCAxMDAtNjB6IiBmaWxsPSIjZjVmNWY3Ii8+PC9zdmc+')] rotate-180"></div>
        
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 relative z-10">
          <div className="p-8 rounded-2xl bg-white shadow-sm border-t-4 border-[#B22222]">
            <div className="text-4xl mb-4">❄️</div>
            <h3 className="text-lg font-semibold mb-2">Handmade Quality</h3>
            <p className="text-[#86868b] text-sm leading-relaxed">Every box is crafted with precision and love by our expert artisans.</p>
          </div>
          <div className="p-8 rounded-2xl bg-white shadow-sm border-t-4 border-[#D4AF37]">
            <div className="text-4xl mb-4">🕯️</div>
            <h3 className="text-lg font-semibold mb-2">Warm Glow</h3>
            <p className="text-[#86868b] text-sm leading-relaxed">Creates a cozy atmosphere. Easy to plug into any USB port.</p>
          </div>
          <div className="p-8 rounded-2xl bg-white shadow-sm border-t-4 border-[#B22222]">
            <div className="text-4xl mb-4">🎅</div>
            <h3 className="text-lg font-semibold mb-2">Perfect Gift</h3>
            <p className="text-[#86868b] text-sm leading-relaxed">The most unique gift for Christmas, birthdays, or special moments.</p>
          </div>
        </div>
      </section>



      {/* Final CTA */}
      <section className="pb-32 px-6 text-center">
        <div className="bg-black text-white p-12 md:p-20 rounded-[32px] max-w-5xl mx-auto">
          <h2 className="text-3xl md:text-5xl font-semibold mb-6 tracking-tight">Ready to light up your room?</h2>
          <p className="text-gray-400 mb-10 text-lg md:text-xl max-w-2xl mx-auto">Join hundreds of happy customers who love their LightArts boxes.</p>
          <Link
            to="/custom"
            className="inline-flex items-center gap-2 btn-christmas px-8 py-4 rounded-full text-lg"
          >
            Order Now
          </Link>
          <p className="mt-8 text-sm text-gray-500">Free Delivery Nationwide • Cash on Delivery Available</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 border-t border-gray-100 text-center text-[#86868b] text-xs">
        <p>© 2025 LightArts. Handmade with Love.</p>
      </footer>
    </div>
  )

}

export default App


