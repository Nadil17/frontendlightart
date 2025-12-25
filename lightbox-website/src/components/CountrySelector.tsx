import { useState, useEffect } from 'react';
import { getUserCountry, setUserCountry } from '../utils/currency';

const COUNTRIES = [
  { code: 'LK', name: 'Sri Lanka', flag: '🇱🇰', phoneCode: '+94' },
  { code: 'US', name: 'United States', flag: '🇺🇸', phoneCode: '+1' },
];

export default function CountrySelector() {
  const [currentCountry, setCurrentCountry] = useState('US');
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setCurrentCountry(getUserCountry());

    const handleCountryChange = () => {
      setCurrentCountry(getUserCountry());
    };

    window.addEventListener('countrychange', handleCountryChange);
    return () => window.removeEventListener('countrychange', handleCountryChange);
  }, []);

  const handleCountryChange = (countryCode: string) => {
    setUserCountry(countryCode);
    setCurrentCountry(countryCode);
    setIsOpen(false);
  };

  const currentCountryData = COUNTRIES.find(c => c.code === currentCountry) || COUNTRIES[0];

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-gray-200 hover:border-gray-300 transition-colors text-sm"
      >
        <span>{currentCountryData.flag}</span>
        <span className="font-medium">{currentCountryData.phoneCode}</span>
        <svg className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden z-50">
            <div className="px-4 py-2 bg-gray-50 border-b border-gray-100">
              <p className="text-xs font-medium text-gray-500">Select Country</p>
            </div>
            {COUNTRIES.map((country) => {
              return (
                <button
                  key={country.code}
                  onClick={() => handleCountryChange(country.code)}
                  className={`w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors flex items-center gap-3 ${
                    country.code === currentCountry ? 'bg-red-50 text-[#B22222]' : ''
                  }`}
                >
                  <span className="text-xl">{country.flag}</span>
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">{country.name}</span>
                    <span className="text-xs text-gray-500">{country.phoneCode}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
