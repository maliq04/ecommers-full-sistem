import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { addItemToCart } from '../cart/cartSlice';
import { db } from '../../firebase';
import { doc, getDoc } from 'firebase/firestore';

const ProductDetail = ({ handleOpenModalCart }) => {
  const { productId } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [activeImage, setActiveImage] = useState(null);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        if (!db) {
          throw new Error("Firestore 'db' is not initialized");
        }
        const docRef = doc(db, "products", productId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = { id: docSnap.id, ...docSnap.data() };
          setProduct(data);
          setActiveImage(data.image);
        } else {
          console.log("No such document!");
        }
      } catch (error) {
        console.error("Error fetching product:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [productId]);

  const handleBuyNow = () => {
    const sizes = typeof product.variants?.size === 'string' ? product.variants.size.split(',').map(s => s.trim()).filter(s => s !== '') : [];
    
    if (sizes.length > 0 && !selectedSize) {
      alert("Please select a size");
      return;
    }

    const productToAdd = {
      ...product,
      selectedSize: selectedSize || null,
      selectedVariant: selectedVariant || null
    };
    
    navigate('/checkout', { state: { items: [productToAdd] } });
  };

  if (loading) return <div className="text-center py-10">Loading...</div>;
  if (!product) return <div className="text-center py-10">Product not found</div>;

  const sizes = typeof product.variants?.size === 'string' ? product.variants.size.split(',').map(s => s.trim()).filter(s => s !== '') : [];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <button onClick={() => navigate(-1)} className="mb-6 text-gray-600 hover:text-gray-900 flex items-center">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
        </svg>
        Back
      </button>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <div className="bg-gray-100 rounded-lg overflow-hidden h-96 flex items-center justify-center relative">
           {activeImage || product.image ? (
            <img src={activeImage || product.image} alt={product.name} className="w-full h-full object-contain" />
          ) : (
            <span className="text-gray-400">No Image</span>
          )}
           {product.stock <= 0 && <div className="absolute top-4 right-4 bg-red-500 text-white px-3 py-1 rounded-full text-sm font-bold">Out of Stock</div>}
        </div>
        <div className="flex flex-col">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{product.name}</h1>
          <p className="text-2xl text-blue-600 font-bold mb-4">
            {product.currency === 'IDR'
              ? `Rp ${Number(product.price).toLocaleString('id-ID')}`
              : `$${product.price}`}
          </p>
          
          <div className="prose text-gray-600 mb-6">
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-2">Description</h3>
            <p>{product.description}</p>
          </div>

          {product.customVariants && product.customVariants.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-3">Available Options</h3>
              <div className="flex flex-wrap gap-3">
                {product.customVariants.map((variant, index) => (
                  <div
                    key={index}
                    onClick={() => {
                      setSelectedVariant(variant);
                      if (variant.image) setActiveImage(variant.image);
                    }}
                    className={`cursor-pointer border rounded-lg p-2 flex flex-col items-center min-w-[80px] transition-all ${selectedVariant === variant ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600' : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'}`}
                  >
                    {variant.image && <img src={variant.image} alt={variant.info} className="w-12 h-12 object-cover rounded mb-2" />}
                    {variant.info && <span className="text-xs font-medium text-center">{variant.info}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {sizes.length > 0 && (
            <div className="mb-8">
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-3">Select Size</h3>
              <div className="flex flex-wrap gap-3">
                {sizes.map(size => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={`min-w-[3rem] px-4 py-2 border rounded-md transition-all font-medium ${
                      selectedSize === size 
                        ? 'border-blue-600 bg-blue-600 text-white shadow-md' 
                        : 'border-gray-300 hover:border-blue-400 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-auto pt-6 border-t border-gray-100">
            <button
              onClick={handleBuyNow}
              disabled={product.stock <= 0}
              className={`w-full py-4 px-6 rounded-lg font-bold text-lg text-white transition-all transform hover:-translate-y-0.5 ${
                product.stock > 0 
                  ? 'bg-blue-600 hover:bg-blue-700 shadow-lg hover:shadow-xl' 
                  : 'bg-gray-400 cursor-not-allowed'
              }`}
            >
              {product.stock > 0 ? 'Buy Now' : 'Out of Stock'}
            </button>
            <p className="text-center text-sm text-gray-500 mt-4">
              Category: <span className="capitalize font-medium text-gray-700">{product.category}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;