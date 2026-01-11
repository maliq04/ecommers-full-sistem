import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query } from 'firebase/firestore';
import { db } from '../firebase';
import { useNavigate } from 'react-router-dom';

const Banner = ({ onScrollDown }) => {
  const [banners, setBanners] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const navigate = useNavigate();

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const filteredBanners = banners.filter(banner => {
    const target = banner.displayTarget || 'all';
    if (target === 'desktop') return !isMobile;
    if (target === 'mobile') return isMobile;
    return true;
  });

  useEffect(() => {
    if (filteredBanners.length > 0) {
      const currentBanner = filteredBanners[currentIndex];
      if (currentBanner?.releaseTime) {
        const calculateTimeRemaining = () => {
          const now = new Date();
          const releaseDate = new Date(currentBanner.releaseTime);
          const diff = releaseDate - now;

          if (diff <= 0) {
            setTimeRemaining(null);
            return;
          }

          const days = Math.floor(diff / (1000 * 60 * 60 * 24));
          const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
          const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((diff % (1000 * 60)) / 1000);

          setTimeRemaining({ days, hours, minutes, seconds });
        };

        calculateTimeRemaining();
        const timerInterval = setInterval(calculateTimeRemaining, 1000);

        return () => clearInterval(timerInterval);
      } else {
        setTimeRemaining(null);
      }
    }
  }, [filteredBanners, currentIndex]);

  useEffect(() => {
    console.log("Banner component mounted. Fetching banners...");
    // Fetch banners ordered by creation time
    const q = query(collection(db, "banners"));
    const unsubscribe = onSnapshot(q, 
      (snapshot) => {
        const fetchedBanners = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        // Sort client-side. Handle both Firestore Timestamp and JS Date (local writes)
        fetchedBanners.sort((a, b) => {
          const getSeconds = (t) => {
            if (t?.seconds) return t.seconds;
            if (t instanceof Date) return t.getTime() / 1000;
            return 0;
          };
          return getSeconds(b.createdAt) - getSeconds(a.createdAt);
        });
        console.log("Banners fetched:", fetchedBanners.length);
        setBanners(fetchedBanners);
        setLoading(false);
      },
      (err) => {
        console.error("Error fetching banners:", err);
        setError(err.message);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  // Reset to first slide when banners list changes (e.g. new banner added)
  useEffect(() => {
    setCurrentIndex(0);
  }, [filteredBanners.length, isMobile]); // Also reset when device view changes

  // Auto-scroll logic
  useEffect(() => {
    if (filteredBanners.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex(prev => (prev + 1) % filteredBanners.length);
    }, 5000); // Change slide every 5 seconds
    return () => clearInterval(interval);
  }, [filteredBanners.length]);

  const [scrollProgress, setScrollProgress] = useState(0);

  // Scroll progress indicator (right side)
  useEffect(() => {
    const handleScroll = () => {
      const scrolled = window.scrollY;
      const vh = window.innerHeight || 1;
      const progress = Math.max(0, Math.min(1, scrolled / vh));
      setScrollProgress(progress);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  if (error) {
    return (
      <div className="w-full p-4 bg-red-100 text-red-700 text-center mb-8 border-b border-red-200">
        <p><strong>Error loading banners:</strong> {error}</p>
        <p className="text-sm mt-1">Please update your Firestore Security Rules to allow public read access.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="w-full h-[60vh] md:h-[85vh] bg-gray-200 animate-pulse mb-8 flex items-center justify-center text-gray-400">
        Loading Banner...
      </div>
    );
  }

  if (filteredBanners.length === 0) {
    return (
      <div className="w-full relative overflow-hidden bg-gradient-to-r from-blue-600 to-blue-800 mb-8 h-[60vh] md:h-[85vh] flex items-center justify-center text-white">
        <div className="text-center px-4">
          <h1 className="text-4xl md:text-6xl font-bold mb-4 drop-shadow-md">Welcome to Our Store</h1>
          <p className="text-lg md:text-xl mb-8 drop-shadow-md">Discover the best products at unbeatable prices.</p>
          <button 
            onClick={onScrollDown}
            className="bg-white text-blue-700 px-8 py-3 rounded-full font-bold hover:bg-gray-100 transition shadow-lg"
          >
            Shop Now
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full relative overflow-hidden bg-gray-100 mb-8 group h-screen">
      {/* Slides Container */}
      <div 
        className="flex transition-transform duration-700 ease-in-out h-full"
        style={{ transform: `translateX(-${currentIndex * 100}%)` }}
      >
        {filteredBanners.map((banner) => (
          <div 
            key={banner.id} 
            className="w-full flex-shrink-0 relative cursor-pointer h-full"
            onClick={() => banner.link && navigate(banner.link)}
          >
            {banner.image ? (
              <img 
                src={(isMobile && banner.mobileImage) ? banner.mobileImage : banner.image} 
                alt="Banner" 
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-r from-blue-600 to-indigo-700 flex items-center justify-center text-white">
                <div className="text-center px-6">
                  <h2 className="text-4xl md:text-6xl font-bold mb-4 drop-shadow">Coming Soon</h2>
                  <p className="text-lg md:text-xl mb-8 opacity-90">Stay tuned for our upcoming release.</p>
                  <button 
                    onClick={(e) => { e.stopPropagation(); onScrollDown?.(); }}
                    className="bg-white text-blue-700 px-8 py-3 rounded-full font-bold hover:bg-gray-100 transition shadow-lg"
                  >
                    Shop Now
                  </button>
                </div>
              </div>
            )}
            {/* Release Time Countdown Overlay */}
            {timeRemaining && filteredBanners[currentIndex].id === banner.id && (
              <div className="absolute top-10 left-1/2 transform -translate-x-1/2 bg-black/60 text-white px-6 py-4 rounded-lg shadow-xl backdrop-blur-sm z-30 text-center">
                <h3 className="text-lg font-semibold mb-2 uppercase tracking-wider text-yellow-400">Releasing In</h3>
                <div className="flex items-center space-x-4 text-2xl font-bold">
                  <div className="flex flex-col items-center">
                    <span>{timeRemaining.days}</span>
                    <span className="text-xs font-normal text-gray-300">Days</span>
                  </div>
                  <span>:</span>
                  <div className="flex flex-col items-center">
                    <span>{timeRemaining.hours.toString().padStart(2, '0')}</span>
                    <span className="text-xs font-normal text-gray-300">Hours</span>
                  </div>
                  <span>:</span>
                  <div className="flex flex-col items-center">
                    <span>{timeRemaining.minutes.toString().padStart(2, '0')}</span>
                    <span className="text-xs font-normal text-gray-300">Mins</span>
                  </div>
                  <span>:</span>
                  <div className="flex flex-col items-center">
                    <span>{timeRemaining.seconds.toString().padStart(2, '0')}</span>
                    <span className="text-xs font-normal text-gray-300">Secs</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Right side pass point / progress indicator */}
      <div className="absolute right-6 top-1/2 -translate-y-1/2 z-20 flex flex-col items-center">
        <div className="w-1 h-32 bg-white/30 rounded-full overflow-hidden">
          <div 
            className="w-full bg-white rounded-full transition-all" 
            style={{ height: `${Math.round(scrollProgress * 100)}%` }}
          />
        </div>
      </div>

      {/* Navigation Dots */}
      {filteredBanners.length > 1 && (
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2 z-10">
          {filteredBanners.map((_, idx) => (
            <button
              key={idx}
              onClick={(e) => { e.stopPropagation(); setCurrentIndex(idx); }}
              className={`w-2 h-2 md:w-3 md:h-3 rounded-full transition-all ${
                currentIndex === idx ? 'bg-white scale-125' : 'bg-white/50 hover:bg-white/80'
              }`}
            />
          ))}
        </div>
      )}

      {/* Navigation Arrows (Visible on Hover) */}
      {filteredBanners.length > 1 && (
        <>
          <button 
            className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/20 hover:bg-black/50 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hidden md:block"
            onClick={(e) => { e.stopPropagation(); setCurrentIndex(prev => (prev - 1 + filteredBanners.length) % filteredBanners.length); }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          </button>
          <button 
            className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/20 hover:bg-black/50 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hidden md:block"
            onClick={(e) => { e.stopPropagation(); setCurrentIndex(prev => (prev + 1) % filteredBanners.length); }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
          </button>
        </>
      )}

    </div>
  );
};

export default Banner;
