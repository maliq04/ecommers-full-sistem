import React, { useState, useEffect, useRef } from 'react';
import { collection, onSnapshot, query, doc } from 'firebase/firestore';
import { db } from '../firebase';
import { Link } from 'react-router-dom';
import Banner from './Banner';
import PromoPoster from './PromoPoster';

const Home = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const productSectionRef = useRef(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [isBannerVisible, setIsBannerVisible] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "products"));
    const unsubscribe = onSnapshot(q, 
      (snapshot) => {
        setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching products:", error);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      // Hide banner immediately on scroll
      if (window.scrollY > 10 && isBannerVisible) {
        setIsBannerVisible(false);
      }

      if (window.scrollY > 300) {
        setShowScrollButton(true);
      } else {
        setShowScrollButton(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isBannerVisible]);

  const scrollToProducts = () => {
    // Immediately hide banner to show products (smoother than scrolling)
    setIsBannerVisible(false);
  };

  return (
    <>
      {/* Banner Section - Disappears on scroll */}
      {isBannerVisible && <Banner onScrollDown={scrollToProducts} />}

      {/* Promo Poster with Scroll Animation */}
      <PromoPoster />

      <div ref={productSectionRef} className="max-w-7xl mx-auto px-4 py-8 scroll-mt-24">
      {/* Product List Section */}
      <h2 className="text-2xl font-bold mb-6 text-gray-800 mt-8">Our Products</h2>
      
      {loading ? (
        <div className="flex justify-center py-10">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-10 text-gray-500">No products available.</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {products.map(product => (
            <Link key={product.id} to={`/product/${product.id}`} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition group flex flex-col">
              <div className="aspect-w-1 aspect-h-1 w-full overflow-hidden bg-gray-200 relative h-48">
                {product.image ? (
                  <img 
                    src={product.image} 
                    alt={product.name} 
                    className="w-full h-full object-cover object-center group-hover:opacity-75 transition" 
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400">No Image</div>
                )}
                {product.stock <= 0 && (
                   <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center text-white font-bold">Out of Stock</div>
                )}
              </div>
              <div className="p-4 flex flex-col flex-grow">
                <h3 className="text-sm text-gray-700 font-medium truncate">{product.name}</h3>
                <p className="text-xs text-gray-500 mt-1 mb-2 truncate">{product.category}</p>
                <div className="mt-auto flex items-center justify-between">
                  <p className="text-lg font-bold text-blue-600">
                    {product.currency === 'IDR' ? 'Rp ' : '$'}
                    {product.currency === 'IDR' ? Number(product.price).toLocaleString('id-ID') : product.price}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
      </div>

      {/* Back to Products Button (Visible when scrolling down) */}
      {showScrollButton && (
        <button 
          onClick={scrollToProducts}
          className="fixed bottom-8 right-8 bg-blue-600 text-white p-3 rounded-full shadow-lg hover:bg-blue-700 transition z-40"
          title="Back to Products"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" /></svg>
        </button>
      )}
    </>
  );
};

export default Home;