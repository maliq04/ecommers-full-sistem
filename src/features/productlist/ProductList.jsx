import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { addItemToCart } from '../cart/cartSlice';
import { db } from '../../firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import Banner from '../../components/Banner';

const ProductList = ({ isSearchOpen }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const { categoryName } = useParams();
  const dispatch = useDispatch();
  const productListRef = useRef(null);

  const scrollToProducts = () => {
    productListRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    setLoading(true);
    let unsubscribe = () => {};

    if (!db) {
      console.error("Firestore 'db' is not initialized. Check firebase.js");
      setLoading(false);
      return;
    }

    try {
      unsubscribe = onSnapshot(collection(db, "products"), (snapshot) => {
        const fetchedProducts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setProducts(fetchedProducts);
        setLoading(false);
      }, (error) => {
        console.error("Error fetching products:", error);
        setLoading(false);
      });
    } catch (error) {
      console.error("Error initializing Firestore listener:", error);
      setLoading(false);
    }

    return () => unsubscribe();
  }, []);

  // Reset search term when category changes
  useEffect(() => {
    setSearchTerm("");
  }, [categoryName]);

  // Reset search term when search bar is closed
  useEffect(() => {
    if (!isSearchOpen) setSearchTerm("");
  }, [isSearchOpen]);

  const handleAddToCart = (product) => {
     dispatch(addItemToCart(product));
  };

  const filteredProducts = products.filter(product => {
    const productName = String(product.name || '').toLowerCase();
    const productCategory = String(product.category || '').toLowerCase().trim();
    const currentCategory = String(categoryName || '').toLowerCase().trim();
    const search = String(searchTerm || '').toLowerCase().trim();

    if (isSearchOpen && search) {
      return productName.includes(search);
    }

    if (currentCategory && productCategory !== currentCategory) return false;
    return true;
  });

  if (loading) return <div className="text-center py-10">Loading products...</div>;

  return (
    <div>
      {!categoryName && <Banner onScrollDown={scrollToProducts} />}
      <div ref={productListRef} className="max-w-7xl mx-auto px-4 py-8">
      {isSearchOpen && (
        <div className="mb-6">
          <input 
            type="text" 
            placeholder="Search products..." 
            className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      )}

      {isSearchOpen && searchTerm.trim() ? (
        <h2 className="text-2xl font-bold mb-6">Search Results</h2>
      ) : (
        categoryName && <h2 className="text-2xl font-bold mb-6 capitalize">{categoryName}</h2>
      )}
      
      {filteredProducts.length === 0 ? (
        <div className="text-center py-10 text-gray-500">No products found.</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
          {filteredProducts.map((product) => (
            <div key={product.id} className="bg-white border rounded-lg overflow-hidden shadow-sm hover:shadow-md transition flex flex-col">
              <Link to={`/product/${product.id}`} className="h-40 sm:h-64 overflow-hidden bg-gray-100 relative group block">
                {product.image ? (
                   <img src={product.image} alt={product.name} className="w-full h-full object-cover object-center group-hover:scale-105 transition duration-300" />
                ) : (
                   <div className="w-full h-full flex items-center justify-center text-gray-400">No Image</div>
                )}
                {product.stock <= 0 && <div className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-1 rounded">Out of Stock</div>}
              </Link>
              <div className="p-3 sm:p-4 flex flex-col flex-grow">
                <Link to={`/product/${product.id}`}>
                  <h3 className="font-bold text-gray-800 mb-1 truncate hover:text-blue-600 transition-colors">{product.name}</h3>
                </Link>
                <p className="text-sm text-gray-500 mb-2 truncate">{product.description}</p>
                <div className="mt-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-0">
                  <span className="font-bold text-blue-700">
                    {product.currency === 'IDR'
                      ? `Rp ${Number(product.price).toLocaleString('id-ID')}`
                      : `$${product.price}`}
                  </span>
                  <button 
                    onClick={() => handleAddToCart(product)}
                    disabled={product.stock <= 0}
                    className={`text-xs sm:text-sm px-3 py-1.5 rounded transition w-full sm:w-auto ${product.stock > 0 ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`}
                  >
                    Add to Cart
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      </div>
    </div>
  );
};

export default ProductList;
