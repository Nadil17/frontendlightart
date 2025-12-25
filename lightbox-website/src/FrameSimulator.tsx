import { useState } from 'react';

interface FrameSimulatorProps {
  imageSrc: string | null;
  processedImageSrc: string | null;
  frameColorHex: string;
  isLit: boolean;
  setIsLit: (isLit: boolean) => void;
  isLoading?: boolean;
  processingType?: 'pencil_sketch' | 'background_removal';
  className?: string;
}

export default function FrameSimulator({
  imageSrc,
  processedImageSrc,
  frameColorHex,
  isLit,
  setIsLit,
  isLoading = false,
  processingType = 'pencil_sketch',
  className = ''
}: FrameSimulatorProps) {
  const [rotation, setRotation] = useState(0);

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <div className="relative inline-block group perspective-[1500px] mb-6">
        <div 
          className="relative w-[280px] md:w-[340px] aspect-square transition-transform duration-100 ease-linear"
          style={{ 
            transformStyle: 'preserve-3d',
            transform: `rotateY(${rotation}deg)`
          }}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const rot = ((x / rect.width) - 0.5) * 20;
            setRotation(rot);
          }}
          onMouseLeave={() => setRotation(0)}
        >
          {/* Front Face */}
          <div 
            className="absolute inset-0 bg-white rounded-[24px] overflow-hidden border-[14px]"
            style={{ 
              borderColor: frameColorHex,
              transform: 'translateZ(15px)',
              boxShadow: isLit 
                ? '0 0 60px rgba(255,200,100,0.4), 0 0 100px rgba(255,165,0,0.2)' 
                : '0 10px 30px rgba(0,0,0,0.2)'
            }}
          >
            {/* Inner Shadow */}
            <div className="absolute inset-0 z-10 pointer-events-none shadow-[inset_0_0_20px_rgba(0,0,0,0.4)] rounded-[10px]"></div>
            
            {/* Glass Reflection */}
            <div className="absolute inset-0 z-20 pointer-events-none bg-gradient-to-tr from-white/10 via-transparent to-transparent opacity-50 rounded-[10px]"></div>

            <div className="relative w-full h-full bg-white overflow-hidden">
              {imageSrc ? (
                <>
                  {/* Light OFF Layer (Processed Effect) */}
                  <div 
                    className={`absolute inset-0 transition-opacity duration-700 ${
                      isLit ? 'opacity-0' : 'opacity-100'
                    }`}
                  >
                    {isLoading ? (
                      <div className="w-full h-full flex items-center justify-center bg-gray-50">
                        <div className="w-8 h-8 border-3 border-gray-200 border-t-black rounded-full animate-spin" />
                      </div>
                    ) : processedImageSrc ? (
                      <img 
                        src={processedImageSrc} 
                        alt="Processed" 
                        className="w-full h-full object-contain"
                        style={{ 
                          filter: processingType === 'pencil_sketch' ? 'sepia(20%) contrast(1.2)' : 'none'
                        }}
                      />
                    ) : (
                      <img 
                        src={imageSrc} 
                        alt="Original Grayscale" 
                        className="w-full h-full object-cover"
                        style={{ 
                          filter: 'grayscale(100%) contrast(1.3) brightness(1.1)',
                          opacity: 0.7
                        }}
                      />
                    )}
                  </div>
                  
                  {/* Light ON Layer (Full Color with glow) */}
                  <img 
                    src={imageSrc} 
                    alt="Original" 
                    className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
                      isLit ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                  
                  {/* Light glow overlay */}
                  {isLit && (
                    <div className="absolute inset-0 bg-gradient-to-t from-orange-500/10 via-transparent to-yellow-500/5 pointer-events-none"></div>
                  )}
                </>
              ) : (
                <div className="w-full h-full bg-gray-100 flex items-center justify-center text-gray-400">
                  No Image
                </div>
              )}
            </div>
          </div>
          
          {/* Back Face */}
          <div 
            className="absolute inset-0 bg-[#1a1a1a] rounded-[24px]"
            style={{ transform: 'translateZ(-15px)' }}
          ></div>
          
          {/* Sides */}
          <div className="absolute top-5 bottom-5 left-0 w-[30px] bg-[#111] origin-left transform rotate-y-90"></div>
          <div className="absolute top-5 bottom-5 right-0 w-[30px] bg-[#111] origin-right transform -rotate-y-90"></div>
          <div className="absolute left-5 right-5 top-0 h-[30px] bg-[#111] origin-top transform -rotate-x-90"></div>
          <div className="absolute left-5 right-5 bottom-0 h-[30px] bg-[#111] origin-bottom transform rotate-x-90"></div>
        </div>
      </div>

      {/* Light Toggle */}
      <div className="flex items-center gap-3 bg-white px-5 py-3 rounded-full shadow-sm border border-gray-100">
        <span className={`text-sm font-medium transition-colors ${!isLit ? 'text-black' : 'text-gray-400'}`}>
          💡 Off
        </span>
        <button 
          onClick={() => setIsLit(!isLit)}
          className={`w-14 h-8 rounded-full p-1 transition-colors duration-300 ${
            isLit ? 'bg-amber-400' : 'bg-gray-200'
          }`}
          type="button"
        >
          <div className={`w-6 h-6 bg-white rounded-full shadow-md transition-transform duration-300 ${
            isLit ? 'translate-x-6' : 'translate-x-0'
          }`} />
        </button>
        <span className={`text-sm font-medium transition-colors ${isLit ? 'text-black' : 'text-gray-400'}`}>
          On ✨
        </span>
      </div>
    </div>
  );
}
