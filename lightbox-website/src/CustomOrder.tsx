
import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { productsAPI, ordersAPI, getImageUrl, type CustomOptions } from './services/api';
import { generatePencilSketch } from './utils/imageProcessor';
import FrameSimulator from './FrameSimulator';
import { detectUserCountry, getDisplayPrice, getUserCountry, getPhoneCode } from './utils/currency';
import CountrySelector from './components/CountrySelector';
import PhoneCodeSelector from './components/PhoneCodeSelector';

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

export default function CustomOrder() {
  const [step, setStep] = useState(1);
  const [customOptions, setCustomOptions] = useState<CustomOptions | null>(null);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [processingType, setProcessingType] = useState<'pencil_sketch' | 'background_removal'>('pencil_sketch');
  const [frameColor, setFrameColor] = useState('black');
  const [processedImageUrl, setProcessedImageUrl] = useState<string | null>(null);
  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Editing state
  const [isEditing, setIsEditing] = useState(false);
  const [brushSize, setBrushSize] = useState(20);
  const [brushAction, setBrushAction] = useState<'erase' | 'restore' | 'smart_restore'>('restore');
  const [pendingEdits, setPendingEdits] = useState<Array<{x: number, y: number, radius: number, action: 'erase' | 'restore' | 'smart_restore'}>>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  
  // Simulation state
  const [isLit, setIsLit] = useState(true);
  const [userCountry, setUserCountry] = useState('US');
  const [phoneCountry, setPhoneCountry] = useState('US');

  // Customer info
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load custom options on mount
  useEffect(() => {
    detectUserCountry().then(country => {
      setUserCountry(country);
      setPhoneCountry(country);
    });

    productsAPI.getCustomOptions().then(setCustomOptions).catch(console.error);

    // Listen for country changes
    const handleCountryChange = () => {
      setUserCountry(getUserCountry());
    };
    window.addEventListener('countrychange', handleCountryChange);
    return () => window.removeEventListener('countrychange', handleCountryChange);
  }, []);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        if (img.width !== img.height) {
          setError('Please upload a square image (1:1 aspect ratio).');
          setSelectedImage(null);
          setImagePreview(null);
          if (fileInputRef.current) fileInputRef.current.value = '';
        } else {
          setSelectedImage(file);
          setImagePreview(objectUrl);
          setProcessedImageUrl(null);
          setOriginalImageUrl(null);
          setError(null);
        }
      };
      img.src = objectUrl;
    }
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    drawOnCanvas(e);
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    // For smart restore, we might only want clicks, but dragging is fine too (continuous flood fill)
    drawOnCanvas(e);
  };

  const handleCanvasMouseUp = () => {
    setIsDrawing(false);
  };

  const drawOnCanvas = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Visual feedback on canvas
    ctx.beginPath();
    ctx.arc(x, y, brushSize, 0, Math.PI * 2);
    
    if (brushAction === 'restore') {
      ctx.fillStyle = 'rgba(0, 255, 0, 0.3)';
    } else if (brushAction === 'erase') {
      ctx.fillStyle = 'rgba(255, 0, 0, 0.3)';
    } else if (brushAction === 'smart_restore') {
      ctx.fillStyle = 'rgba(0, 100, 255, 0.3)'; // Blue for smart restore
    }
    
    ctx.fill();

    // Record edit
    setPendingEdits(prev => [...prev, { x, y, radius: brushSize, action: brushAction }]);
  };

  const applyEdits = async () => {
    if (!originalImageUrl || !processedImageUrl || pendingEdits.length === 0) return;

    setIsProcessing(true);
    try {
      // Use the relative path for the API call if possible, or just pass what we have
      // The backend expects paths/URLs it generated
      const result = await ordersAPI.previewEdit(originalImageUrl, processedImageUrl, pendingEdits);
      
      // Update image with new version (timestamp added by backend to bust cache)
      setProcessedImageUrl(getImageUrl(result.processed_url));
      setPendingEdits([]); // Clear edits after applying
      setIsEditing(false); // Exit edit mode
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Editing failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePreviewProcessing = async () => {
    if (!selectedImage) return;
    
    setIsProcessing(true);
    setError(null);
    
    try {
      if (processingType === 'pencil_sketch') {
        // Use frontend generator (Same technology as Home page)
        const imageUrl = URL.createObjectURL(selectedImage);
        setOriginalImageUrl(imageUrl);
        const sketchUrl = await generatePencilSketch(imageUrl);
        setProcessedImageUrl(sketchUrl);
      } else {
        // Use backend for background removal
        const result = await ordersAPI.previewProcessing(selectedImage, processingType);
        setProcessedImageUrl(getImageUrl(result.processed_url));
        setOriginalImageUrl(result.original_url); // Save original URL for editing
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Processing failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedImage) {
      setError('Please upload an image');
      return;
    }
    
    setIsSubmitting(true);
    setError(null);
    
    try {
      const formData = new FormData();
      formData.append('customer_name', customerName);
      formData.append('customer_phone', customerPhone);
      formData.append('customer_email', customerEmail);
      formData.append('customer_address', customerAddress);
      formData.append('is_custom_order', 'true');
      formData.append('processing_type', processingType);
      formData.append('frame_color', frameColor);
      formData.append('custom_image', selectedImage);
      
      await ordersAPI.create(formData);
      setOrderSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const frameColorHex = customOptions?.frame_colors.find(c => c.id === frameColor)?.hex || '#1a1a1a';

  if (orderSuccess) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-8">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-3xl font-semibold mb-4">Order Placed!</h1>
          <p className="text-[#86868b] mb-8">
            Thank you for your order. We'll process your custom frame and contact you shortly.
          </p>
          <Link to="/" className="text-[#0071e3] font-medium hover:underline">
            ← Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fffbf0] relative overflow-hidden">
      <Snowfall />
      {/* Header */}
      <nav className="bg-white/80 backdrop-blur-xl border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <Link to="/" className="text-xl font-semibold tracking-tight flex items-center gap-2">
              <span className="text-[#B22222]">🎄</span> LightArts
            </Link>
            <div className="flex items-center gap-4">
              
              <Link to="/" className="text-sm text-[#86868b] hover:text-[#B22222] transition-colors">Home</Link>
              <Link to="/store" className="text-sm text-[#86868b] hover:text-[#B22222] transition-colors">Store</Link>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-6 py-12 relative z-10">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-semibold mb-4 font-christmas text-6xl text-[#B22222]">Gift Factory</h1>
          <p className="text-[#86868b] text-lg">
            Create a magical gift in 3 simple steps
          </p>
        </div>

        {/* Progress Steps */}
        <div className="flex justify-center mb-12">
          <div className="flex items-center gap-4">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex items-center">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-medium transition-colors border-2 ${
                  step >= s 
                    ? 'bg-[#B22222] text-white border-[#B22222]' 
                    : 'bg-white text-gray-400 border-gray-200'
                }`}>
                  {s === 1 ? '📸' : s === 2 ? '✨' : '🎁'}
                </div>
                {s < 3 && (
                  <div className={`w-16 h-1 mx-2 rounded-full ${step > s ? 'bg-[#228B22]' : 'bg-gray-200'}`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Step Content */}
        <div className="bg-white rounded-3xl p-8 shadow-xl shadow-red-50 border border-[#B22222]/10">
          {/* Step 1: Upload Image */}
          {step === 1 && (
            <div>
              <h2 className="text-2xl font-semibold mb-6 text-center">Upload Your Photo</h2>
              
              <div 
                className="border-4 border-dashed border-[#228B22]/30 rounded-2xl p-12 text-center cursor-pointer hover:border-[#228B22] hover:bg-green-50 transition-all group"
                onClick={() => fileInputRef.current?.click()}
              >
                {imagePreview ? (
                  <img src={imagePreview} alt="Preview" className="max-h-80 mx-auto rounded-lg shadow-lg" />
                ) : (
                  <>
                    <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                      <span className="text-4xl">📸</span>
                    </div>
                    <p className="text-lg font-medium mb-2 text-[#1d1d1f]">Click to upload photo</p>
                    <p className="text-[#86868b] text-sm">PNG, JPG, WEBP up to 16MB</p>
                  </>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                />
              </div>

              {selectedImage && (
                <button
                  onClick={() => setStep(2)}
                  className="mt-8 w-full bg-[#228B22] text-white py-4 rounded-full font-medium hover:bg-[#006400] transition-colors shadow-lg shadow-green-200"
                >
                  Continue to Effects ➜
                </button>
              )}
            </div>
          )}

          {/* Step 2: Choose Effect & Frame */}
          {step === 2 && (
            <div>
              <h2 className="text-2xl font-semibold mb-6 text-center">Choose Your Magic Effect</h2>
              
              {/* Processing Type Selection */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                <div
                  className={`p-6 rounded-2xl border-2 cursor-pointer transition-all ${
                    processingType === 'pencil_sketch' 
                      ? 'border-[#B22222] bg-red-50 shadow-md' 
                      : 'border-gray-200 hover:border-red-200 hover:bg-red-50/50'
                  }`}
                  onClick={() => setProcessingType('pencil_sketch')}
                >
                  <h3 className="font-semibold mb-2 text-[#B22222]">✏️ Pencil Sketch</h3>
                  <p className="text-sm text-[#86868b]">
                    Image appears as a hand-drawn pencil sketch when the light is off
                  </p>
                </div>
                <div
                  className={`p-6 rounded-2xl border-2 cursor-pointer transition-all ${
                    processingType === 'background_removal' 
                      ? 'border-[#B22222] bg-red-50 shadow-md' 
                      : 'border-gray-200 hover:border-red-200 hover:bg-red-50/50'
                  }`}
                  onClick={() => setProcessingType('background_removal')}
                >
                  <h3 className="font-semibold mb-2 text-[#B22222]">🎭 Background Removal</h3>
                  <p className="text-sm text-[#86868b]">
                    Only characters visible on white background
                  </p>
                </div>
              </div>

              {/* Frame Color Selection */}
              <h3 className="font-semibold mb-4 text-center">Choose Frame Color</h3>
              <div className="flex gap-4 mb-8 justify-center">
                {customOptions?.frame_colors.map((color) => (
                  <button
                    key={color.id}
                    className={`w-12 h-12 rounded-full border-4 transition-all ${
                      frameColor === color.id ? 'border-[#D4AF37] scale-110 shadow-lg' : 'border-gray-200'
                    }`}
                    style={{ backgroundColor: color.hex }}
                    onClick={() => setFrameColor(color.id)}
                    title={color.name}
                  />
                ))}
              </div>

              {/* Preview Button */}
              <button
                onClick={handlePreviewProcessing}
                disabled={isProcessing}
                className="w-full bg-[#D4AF37] text-white py-4 rounded-full font-medium hover:bg-[#B8860B] transition-colors mb-4 disabled:opacity-50 shadow-md"
              >
                {isProcessing ? 'Creating Magic...' : '✨ Preview Magic Effect'}
              </button>

              {/* Preview Display */}
              {processedImageUrl && (
                <div className="mt-6 p-6 bg-gray-50 rounded-2xl">
                  {isEditing ? (
                    <div className="flex flex-col items-center">
                      <h3 className="font-semibold mb-4">Manual Edits</h3>
                      
                      {/* Toolbar */}
                      <div className="flex gap-4 mb-4 bg-white p-2 rounded-lg shadow-sm">
                        <div className="flex items-center gap-2">
                          <span className="text-sm">Brush:</span>
                          <input 
                            type="range" 
                            min="5" 
                            max="50" 
                            value={brushSize} 
                            onChange={(e) => setBrushSize(Number(e.target.value))}
                            className="w-24"
                          />
                        </div>
                        <div className="flex gap-2 border-l pl-4">
                          <button 
                            className={`px-3 py-1 rounded text-sm ${brushAction === 'restore' ? 'bg-green-100 text-green-700 font-medium' : 'hover:bg-gray-100'}`}
                            onClick={() => setBrushAction('restore')}
                            title="Manually paint to restore"
                          >
                            Restore
                          </button>
                          <button 
                            className={`px-3 py-1 rounded text-sm ${brushAction === 'smart_restore' ? 'bg-blue-100 text-blue-700 font-medium' : 'hover:bg-gray-100'}`}
                            onClick={() => setBrushAction('smart_restore')}
                            title="Click to auto-detect and restore area"
                          >
                            ✨ Smart Restore
                          </button>
                          <button 
                            className={`px-3 py-1 rounded text-sm ${brushAction === 'erase' ? 'bg-red-100 text-red-700 font-medium' : 'hover:bg-gray-100'}`}
                            onClick={() => setBrushAction('erase')}
                            title="Manually paint to erase"
                          >
                            Erase
                          </button>
                        </div>
                      </div>

                      {/* Canvas Container */}
                      <div className="relative border rounded shadow-lg overflow-hidden" style={{ maxWidth: '100%' }}>
                        {/* Layer 1: Blurred Original Background */}
                        {originalImageUrl && (
                          <img 
                            src={originalImageUrl} 
                            alt="Background" 
                            className="absolute top-0 left-0 w-full h-full object-contain filter blur-sm opacity-50"
                            style={{ zIndex: 0 }}
                          />
                        )}
                        
                        {/* Layer 2: Processed Image (with transparency) */}
                        <img 
                          src={processedImageUrl} 
                          alt="Editing" 
                          className="relative max-h-[500px] w-auto"
                          style={{ zIndex: 1 }}
                          onLoad={(e) => {
                            if (canvasRef.current) {
                              canvasRef.current.width = e.currentTarget.naturalWidth;
                              canvasRef.current.height = e.currentTarget.naturalHeight;
                            }
                          }}
                        />
                        
                        {/* Layer 3: Drawing Canvas */}
                        <canvas
                          ref={canvasRef}
                          className="absolute top-0 left-0 w-full h-full cursor-crosshair touch-none"
                          style={{ zIndex: 2 }}
                          onMouseDown={handleCanvasMouseDown}
                          onMouseMove={handleCanvasMouseMove}
                          onMouseUp={handleCanvasMouseUp}
                          onMouseLeave={handleCanvasMouseUp}
                        />
                      </div>
                      
                      <div className="flex gap-4 mt-4 w-full max-w-md">
                        <button
                          onClick={() => {
                            setIsEditing(false);
                            setPendingEdits([]);
                          }}
                          className="flex-1 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={applyEdits}
                          disabled={pendingEdits.length === 0 || isProcessing}
                          className="flex-1 py-2 bg-black text-white rounded-lg hover:bg-gray-800 disabled:opacity-50"
                        >
                          {isProcessing ? 'Saving...' : 'Apply Changes'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center">
                      <h3 className="text-xl font-semibold mb-6">Frame Simulation</h3>

                      <FrameSimulator
                        imageSrc={imagePreview}
                        processedImageSrc={processedImageUrl}
                        frameColorHex={frameColorHex}
                        isLit={isLit}
                        setIsLit={setIsLit}
                        isLoading={isProcessing}
                        processingType={processingType}
                      />
                      
                      {processingType === 'background_removal' && (
                        <button
                          onClick={() => setIsEditing(true)}
                          className="text-sm text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                          </svg>
                          Fix/Edit Mask Manually
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {error && (
                <p className="text-red-500 text-center mt-4">{error}</p>
              )}

              <div className="flex gap-4 mt-8">
                <button
                  onClick={() => setStep(1)}
                  className="flex-1 bg-gray-100 text-black py-4 rounded-full font-medium hover:bg-gray-200 transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={() => setStep(3)}
                  className="flex-1 bg-[#228B22] text-white py-4 rounded-full font-medium hover:bg-[#006400] transition-colors shadow-lg shadow-green-200"
                >
                  Continue to Checkout ➜
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Customer Details */}
          {step === 3 && (
            <form onSubmit={handleSubmitOrder}>
              <h2 className="text-2xl font-semibold mb-6 text-center">Where should Santa deliver?</h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Full Name *</label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    required
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-[#B22222] focus:ring-1 focus:ring-[#B22222] outline-none transition-colors"
                    placeholder="Santa Claus"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Phone Number *</label>
                  <div className="relative">
                    <PhoneCodeSelector 
                      selectedCountry={phoneCountry} 
                      onSelect={setPhoneCountry} 
                    />
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      required
                      className="w-full pl-28 pr-4 py-3 rounded-xl border border-gray-300 focus:border-[#B22222] focus:ring-1 focus:ring-[#B22222] outline-none transition-colors"
                      placeholder="77 123 4567"
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Email</label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-[#B22222] focus:ring-1 focus:ring-[#B22222] outline-none transition-colors"
                    placeholder="santa@northpole.com"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Delivery Address *</label>
                  <textarea
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    required
                    rows={3}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-[#B22222] focus:ring-1 focus:ring-[#B22222] outline-none transition-colors resize-none"
                    placeholder="123 Candy Cane Lane, North Pole"
                  />
                </div>
              </div>

              {/* Order Summary */}
              <div className="mt-8 p-6 bg-red-50 rounded-2xl border border-red-100">
                <h3 className="font-semibold mb-4 text-[#B22222]">Gift Summary</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#86868b]">Custom Frame</span>
                    <span>{getDisplayPrice(20, userCountry)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#86868b]">Effect</span>
                    <span>{processingType === 'pencil_sketch' ? 'Pencil Sketch' : 'Background Removal'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#86868b]">Frame Color</span>
                    <span className="capitalize">{frameColor}</span>
                  </div>
                  <hr className="my-2 border-red-200" />
                  <div className="flex justify-between font-semibold text-lg text-[#B22222]">
                    <span>Total</span>
                    <span>{getDisplayPrice(20, userCountry)}</span>
                  </div>
                </div>
              </div>

              {error && (
                <p className="text-red-500 text-center mt-4">{error}</p>
              )}

              <div className="flex gap-4 mt-8">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="flex-1 bg-gray-100 text-black py-4 rounded-full font-medium hover:bg-gray-200 transition-colors"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 bg-[#B22222] text-white py-4 rounded-full font-medium hover:bg-[#8B0000] transition-colors disabled:opacity-50 shadow-lg shadow-red-200"
                >
                  {isSubmitting ? 'Sending to Elves...' : '🎁 Place Order'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
