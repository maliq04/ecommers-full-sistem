import React, { useState, useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { Link } from 'react-router-dom';

const PromoPoster = () => {
  const [poster, setPoster] = useState(null);
  const [height, setHeight] = useState(400); // Default max height, will be adjusted by image aspect ratio if possible, but fixed is easier
  
  useEffect(() => {
    const fetchPoster = async () => {
      try {
        const docRef = doc(db, "settings", "promoPoster");
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          console.log("Fetched Promo Poster Data:", data);
          if (data.isActive) {
            setPoster(data);
          } else {
            console.log("Promo Poster is inactive.");
          }
        } else {
          console.log("No Promo Poster settings found.");
        }
      } catch (error) {
        console.error("Error fetching promo poster:", error);
      }
    };
    fetchPoster();
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const maxH = 400; // Start height
      const minH = 0;   // End height (disappears) or small strip (e.g. 50)
      
      // "shrinks to the top of the product"
      // If we want it to stay visible as a small strip: minH = 80
      // If we want it to disappear: minH = 0
      
      // Let's make it shrink to a small strip
      const targetMin = 0; 
      
      // Calculate height based on scroll
      // Shrink completely over 400px scroll
      const factor = Math.min(scrollY / 400, 1);
      const newH = maxH - factor * (maxH - targetMin);
      
      setHeight(newH);
    };

    handleScroll(); // Initialize height based on current scroll
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  if (!poster || !poster.image) return null;

  return (
    <div 
      className="w-full overflow-hidden transition-all duration-75 ease-out flex justify-center bg-gray-50"
      style={{ height: `${height}px`, opacity: height < 50 ? height / 50 : 1 }}
    >
      <div className="max-w-7xl w-full h-full relative">
         {poster.link ? (
           <Link to={poster.link} className="block w-full h-full">
             <img src={poster.image} alt="Promo" className="w-full h-full object-cover object-center" />
           </Link>
         ) : (
           <img src={poster.image} alt="Promo" className="w-full h-full object-cover object-center" />
         )}
      </div>
    </div>
  );
};

export default PromoPoster;
