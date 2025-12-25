import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { productsAPI, ordersAPI, getImageUrl, type Product } from './services/api';
import FrameSimulator from './FrameSimulator';
import { detectUserCountry, getDisplayPrice, getUserCountry, convertPrice, getPhoneCode } from './utils/currency';
import CountrySelector from './components/CountrySelector';

const frameColorHex: Record<string, string> = {
  black: '#1a1a1a',
  white: '#ffffff',
  wood: '#8B5A2B',
  gold: '#d4af37',
};

const Snowfall = () => {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
      {[...Array(50)].map((_, i) => (
        <div
          key={i}
          className="snowflake absolute text-white/40 select-none"
          style={{
            left: `${Math.random() * 100}%`,
            animationDuration: `${Math.random() * 3 + 2}s`,
            animationDelay: `${Math.random() * 2}s`,
            fontSize: `${Math.random() * 10 + 10}px`,
          }}
        >
          ❄
        </div>
      ))}
    </div>
  );
};

const ProductDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [isLit, setIsLit] = useState(true);
  const [userCountry, setUserCountry] = useState('US');
  
  // Effect selection state
  const [processingType, setProcessingType] = useState<'pencil_sketch' | 'background_removal'>('pencil_sketch');
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null);
  
  // Order form state
  const [formData, setFormData] = useState({
    customer_name: '',
    customer_phone: '',
    customer_address: '',
    customer_email: '',
    notes: '',
  });

  useEffect(() => {
    // Detect user country
    detectUserCountry().then(country => {
      setUserCountry(country);
    });

    if (id) {
      productsAPI.getById(parseInt(id))
        .then((res) => {
          setProduct(res.product);
          // Set original image URL
          if (res.product.image_url) {
            const imgUrl = res.product.image_url.startsWith('http') 
              ? res.product.image_url 
              : getImageUrl(res.product.image_url);
            setOriginalImageUrl(imgUrl);
          }
        })
        .catch((err) => {
          console.error(err);
          navigate('/store');
        })
        .finally(() => setIsLoading(false));
    }

    // Listen for country changes
    const handleCountryChange = () => {
      setUserCountry(getUserCountry());
    };
    window.addEventListener('countrychange', handleCountryChange);
    return () => window.removeEventListener('countrychange', handleCountryChange);
  }, [id, navigate]);

  // Process effect when product loads or processing type changes
  useEffect(() => {
    if (!product?.image_url || !originalImageUrl) return;

    const processEffect = async () => {
      setIsProcessing(true);
      setProcessedImage(null);

      try {
        const result = await ordersAPI.previewProcessingFromUrl(originalImageUrl, processingType);
        setProcessedImage(getImageUrl(result.processed_url));
      } catch (error) {
        console.error('Effect processing failed:', error);
        setProcessedImage(null);
      } finally {
        setIsProcessing(false);
      }
    };

    processEffect();
  }, [product, processingType, originalImageUrl]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;

    // Validate required fields
    if (!formData.customer_name || !formData.customer_phone || !formData.customer_address) {
      alert('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);
    try {
      const orderFormData = new FormData();
      orderFormData.append('customer_name', formData.customer_name);
      orderFormData.append('customer_phone', formData.customer_phone);
      orderFormData.append('customer_address', formData.customer_address);
      orderFormData.append('customer_email', formData.customer_email);
      orderFormData.append('notes', formData.notes);
      orderFormData.append('product_id', String(product.id));
      orderFormData.append('quantity', String(quantity));
      orderFormData.append('is_custom_order', 'false');
      orderFormData.append('processing_type', processingType);

      await ordersAPI.create(orderFormData);
      setOrderSuccess(true);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to place order');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-gray-200 border-t-black rounded-full animate-spin" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <p>Product not found</p>
      </div>
    );
  }

  const basePrice = 20; // Base price in USD
  const localPrice = convertPrice(basePrice, userCountry);
  const totalPrice = localPrice * quantity;

  return (
    <div className="min-h-screen bg-[#fffbf0] text-[#1d1d1f] selection:bg-[#B22222] selection:text-white font-christmas relative">
      <Snowfall />
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-[#fffbf0]/80 backdrop-blur-md border-b border-red-100">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link to="/" className="text-xl font-semibold tracking-tight hover:opacity-80 transition-opacity text-[#B22222]">
            LightArts 🎄
          </Link>
          <div className="flex items-center gap-4">
            
            <Link to="/store" className="text-sm font-medium text-[#1d1d1f] hover:text-[#B22222] transition-colors">
              Winter Market
            </Link>
            <Link
              to="/custom"
              className="btn-christmas px-4 py-1.5 rounded-full text-sm font-medium shadow-lg shadow-red-200"
            >
              Gift Factory
            </Link>
          </div>
        </div>
      </nav>

      {/* Breadcrumb */}
      <div className="max-w-7xl mx-auto px-6 py-4 relative z-10">
        <div className="flex items-center gap-2 text-sm text-[#86868b]">
          <Link to="/store" className="hover:text-[#B22222]">Winter Market</Link>
          <span>›</span>
          <span className="text-[#B22222] font-medium">{product.name}</span>
        </div>
      </div>

      {/* Product Detail */}
      <section className="max-w-7xl mx-auto px-6 py-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Frame Simulator */}
          <div className="flex flex-col items-center justify-center">
            <div className="aspect-square bg-white rounded-[32px] w-full flex flex-col items-center justify-center p-8 shadow-xl shadow-red-100 border border-red-50 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-[#B22222] via-[#D4AF37] to-[#228B22]" />
              <FrameSimulator
                imageSrc={originalImageUrl}
                processedImageSrc={processedImage}
                frameColorHex={frameColorHex[product.frame_color] || '#1a1a1a'}
                isLit={isLit}
                setIsLit={setIsLit}
                isLoading={isProcessing}
                processingType={processingType}
              />

              {/* Effect Type Selector */}
              <div className="flex gap-3 mt-4">
                <button
                  onClick={() => setProcessingType('pencil_sketch')}
                  disabled={isProcessing}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                    processingType === 'pencil_sketch'
                      ? 'bg-[#B22222] text-white shadow-lg shadow-red-200'
                      : 'bg-white text-gray-600 border border-gray-200 hover:border-[#B22222] hover:text-[#B22222]'
                  } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  ✏️ Pencil Sketch
                </button>
                <button
                  onClick={() => setProcessingType('background_removal')}
                  disabled={isProcessing}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                    processingType === 'background_removal'
                      ? 'bg-[#B22222] text-white shadow-lg shadow-red-200'
                      : 'bg-white text-gray-600 border border-gray-200 hover:border-[#B22222] hover:text-[#B22222]'
                  } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  🎭 Background Removal
                </button>
              </div>
              
              <p className="text-xs text-[#86868b] mt-3">
                {isProcessing ? 'Elves are working...' : 'Hover to rotate • Toggle to see the magic'}
              </p>
            </div>
          </div>

          {/* Product Info */}
          <div className="flex flex-col justify-center">
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-full bg-red-100 text-[#B22222] text-xs font-bold uppercase tracking-wider">
                Christmas Special
              </span>
            </div>
            <h1 className="text-4xl md:text-5xl font-semibold mb-4 tracking-tight text-[#1d1d1f]">{product.name}</h1>
            <p className="text-[#86868b] text-lg mb-6">{product.description}</p>
            
            <div className="flex items-center gap-3 mb-6">
              <span className="text-3xl font-semibold text-[#B22222]">{getDisplayPrice(basePrice, userCountry)}</span>
              <span className="text-[#86868b]">per frame</span>
            </div>

            {/* Frame Color */}
            <div className="mb-6">
              <p className="text-sm font-medium mb-2">Frame Color</p>
              <div className="flex items-center gap-2">
                <div 
                  className="w-8 h-8 rounded-full border-2 border-gray-200"
                  style={{ backgroundColor: frameColorHex[product.frame_color] }}
                />
                <span className="capitalize text-[#86868b]">{product.frame_color}</span>
              </div>
            </div>

            {/* Quantity */}
            <div className="mb-8">
              <p className="text-sm font-medium mb-2">Quantity</p>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:bg-red-50 hover:border-red-200 hover:text-[#B22222] transition-colors"
                >
                  −
                </button>
                <span className="text-xl font-medium w-8 text-center">{quantity}</span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:bg-red-50 hover:border-red-200 hover:text-[#B22222] transition-colors"
                >
                  +
                </button>
              </div>
            </div>

            {/* Total */}
            <div className="bg-white rounded-2xl p-6 mb-6 border border-red-100 shadow-sm">
              <div className="flex justify-between items-center">
                <span className="text-[#86868b]">Total Gift Value</span>
                <span className="text-2xl font-semibold text-[#B22222]">{getDisplayPrice(basePrice * quantity, userCountry)}</span>
              </div>
            </div>

            {/* Order Button */}
            <button
              onClick={() => setShowOrderModal(true)}
              className="w-full btn-christmas py-4 rounded-full text-lg font-medium shadow-xl shadow-red-200 hover:scale-[1.02] transition-transform"
            >
              🎁 Place Order for Santa
            </button>

            <p className="text-center text-[#86868b] text-sm mt-4 flex items-center justify-center gap-2">
              <span>🛷 Free Delivery</span>
              <span>•</span>
              <span>🎄 Cash on Delivery</span>
            </p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-6 py-16 border-t border-red-100 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="text-center p-6 rounded-2xl bg-white/50 backdrop-blur-sm border border-red-50">
            <div className="text-4xl mb-3">🛷</div>
            <h3 className="font-semibold mb-2 text-[#B22222]">Santa's Express</h3>
            <p className="text-[#86868b] text-sm">Delivered to your chimney at no extra cost</p>
          </div>
          <div className="text-center p-6 rounded-2xl bg-white/50 backdrop-blur-sm border border-red-50">
            <div className="text-4xl mb-3">🎁</div>
            <h3 className="font-semibold mb-2 text-[#B22222]">Pay on Arrival</h3>
            <p className="text-[#86868b] text-sm">Cash on delivery available for all good boys and girls</p>
          </div>
          <div className="text-center p-6 rounded-2xl bg-white/50 backdrop-blur-sm border border-red-50">
            <div className="text-4xl mb-3">✨</div>
            <h3 className="font-semibold mb-2 text-[#B22222]">Elf-Crafted Quality</h3>
            <p className="text-[#86868b] text-sm">Each frame is carefully made with holiday magic</p>
          </div>
        </div>
      </section>

      {/* Order Modal */}
      {showOrderModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#fffbf0] rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto border-4 border-[#B22222] relative">
            {/* Decorative corner holly */}
            <div className="absolute top-0 left-0 w-16 h-16 -translate-x-4 -translate-y-4 text-4xl rotate-[-45deg] z-10">🌿</div>
            <div className="absolute top-0 right-0 w-16 h-16 translate-x-4 -translate-y-4 text-4xl rotate-[45deg] z-10">🌿</div>

            {orderSuccess ? (
              <div className="p-8 text-center">
                <div className="text-6xl mb-4 animate-bounce">🎅</div>
                <h2 className="text-2xl font-semibold mb-2 text-[#B22222]">Ho Ho Ho! Order Placed!</h2>
                <p className="text-[#86868b] mb-6">
                  Thank you for your order. Our elves will contact you shortly to confirm your order details.
                </p>
                <button
                  onClick={() => navigate('/store')}
                  className="bg-[#B22222] text-white px-8 py-3 rounded-full font-medium hover:bg-[#8B0000] transition-colors shadow-lg shadow-red-200"
                >
                  Back to Winter Market
                </button>
              </div>
            ) : (
              <>
                <div className="p-6 border-b border-red-100 bg-white">
                  <div className="flex justify-between items-center">
                    <h2 className="text-xl font-semibold text-[#B22222]">Send to Santa's Workshop</h2>
                    <button
                      onClick={() => setShowOrderModal(false)}
                      className="text-[#86868b] hover:text-[#B22222]"
                    >
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Order Summary */}
                <div className="p-6 bg-red-50/50">
                  <div className="flex items-center gap-4">
                    <div 
                      className="w-16 h-16 bg-white rounded-lg overflow-hidden shadow-sm"
                      style={{ border: `4px solid ${frameColorHex[product.frame_color]}` }}
                    >
                      {product.image_url && (
                        <img 
                          src={product.image_url.startsWith('http') ? product.image_url : getImageUrl(product.image_url)} 
                          alt={product.name} 
                          className="w-full h-full object-cover" 
                        />
                      )}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-[#1d1d1f]">{product.name}</h3>
                      <p className="text-sm text-[#86868b]">Qty: {quantity}</p>
                      <p className="text-xs text-[#86868b] mt-1">
                        {processingType === 'pencil_sketch' ? '✏️ Pencil Sketch' : '🎭 Background Removal'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-[#B22222]">{getDisplayPrice(basePrice * quantity, userCountry)}</p>
                    </div>
                  </div>
                </div>

                {/* Order Form */}
                <form onSubmit={handleSubmitOrder} className="p-6 space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1 text-[#1d1d1f]">Full Name *</label>
                    <input
                      type="text"
                      name="customer_name"
                      value={formData.customer_name}
                      onChange={handleInputChange}
                      required
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#B22222] focus:ring-1 focus:ring-[#B22222] focus:outline-none transition-colors"
                      placeholder="Santa Claus"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1 text-[#1d1d1f]">Phone Number *</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600 font-medium">
                        {getPhoneCode(userCountry)}
                      </span>
                      <input
                        type="tel"
                        name="customer_phone"
                        value={formData.customer_phone}
                        onChange={handleInputChange}
                        required
                        className="w-full pl-20 pr-4 py-3 rounded-xl border border-gray-200 focus:border-[#B22222] focus:ring-1 focus:ring-[#B22222] focus:outline-none transition-colors"
                        placeholder="77 123 4567"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1 text-[#1d1d1f]">Delivery Address *</label>
                    <textarea
                      name="customer_address"
                      value={formData.customer_address}
                      onChange={handleInputChange}
                      required
                      rows={3}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#B22222] focus:ring-1 focus:ring-[#B22222] focus:outline-none transition-colors resize-none"
                      placeholder="123 Candy Cane Lane, North Pole"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1 text-[#1d1d1f]">Email (Optional)</label>
                    <input
                      type="email"
                      name="customer_email"
                      value={formData.customer_email}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#B22222] focus:ring-1 focus:ring-[#B22222] focus:outline-none transition-colors"
                      placeholder="santa@northpole.com"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1 text-[#1d1d1f]">Order Notes (Optional)</label>
                    <textarea
                      name="notes"
                      value={formData.notes}
                      onChange={handleInputChange}
                      rows={2}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#B22222] focus:ring-1 focus:ring-[#B22222] focus:outline-none transition-colors resize-none"
                      placeholder="Any special instructions for the elves..."
                    />
                  </div>

                  <div className="pt-4 border-t border-red-100">
                    <div className="flex justify-between items-center mb-4">
                      <span className="font-medium">Total Gift Value</span>
                      <span className="text-xl font-semibold text-[#B22222]">{getDisplayPrice(basePrice * quantity, userCountry)}</span>
                    </div>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full bg-[#B22222] text-white py-4 rounded-full font-medium hover:bg-[#8B0000] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-red-200"
                    >
                      {isSubmitting ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Sending to Elves...
                        </>
                      ) : (
                        '🎁 Confirm Order'
                      )}
                    </button>
                    <p className="text-center text-xs text-[#86868b] mt-3">
                      Cash on Delivery • We'll call to confirm
                    </p>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="py-10 border-t border-gray-100 text-center text-[#86868b] text-xs">
        <p>© 2025 LightArts. Handmade with Love.</p>
      </footer>
    </div>
  );
};

export default ProductDetail;
