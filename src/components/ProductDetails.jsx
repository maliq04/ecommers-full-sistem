import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { db } from '../firebase';
import { doc, getDoc } from 'firebase/firestore';
import { useDispatch } from 'react-redux';
import { addToCart } from '../features/cart/cartSlice';

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [product, setProduct] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const docRef = doc(db, "products", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setProduct({ id: docSnap.id, ...docSnap.data() });
        } else {
          navigate('/');
        }
      } catch (error) {
        console.error("Error fetching product:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id, navigate]);

  const handleAddToCart = () => {
    if (!product) return;
    
    // Determine the price to use: variant price if available, otherwise base product price
    const finalPrice = (selectedVariant && selectedVariant.price !== undefined && selectedVariant.price !== null && !isNaN(parseFloat(selectedVariant.price)))
      ? parseFloat(selectedVariant.price)
      : parseFloat(product.price);

    const itemToAdd = {
      ...product,
      id: product.id,
      selectedVariant: selectedVariant,
      price: finalPrice, // Important: Pass the correct price to the cart
      image: selectedVariant && selectedVariant.image ? selectedVariant.image : product.image
    };
    
    dispatch(addToCart(itemToAdd));
    alert("Added to cart!");
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (!product) return null;

  // Calculate display price for the UI
  const displayPrice = (selectedVariant && selectedVariant.price !== undefined && selectedVariant.price !== null && !isNaN(parseFloat(selectedVariant.price)))
    ? parseFloat(selectedVariant.price)
    : parseFloat(product.price);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Product Image */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 flex items-center justify-center h-96">
          <img 
            src={selectedVariant && selectedVariant.image ? selectedVariant.image : product.image} 
            alt={product.name} 
            className="max-h-full max-w-full object-contain" 
          />
        </div>

        {/* Product Info */}
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{product.name}</h1>
            <p className="text-sm text-gray-500 mt-1">Category: {product.category}</p>
          </div>

          <div className="text-3xl font-bold text-blue-600">
            {product.currency === 'IDR' ? 'Rp ' : '$'}
            {product.currency === 'IDR' ? displayPrice.toLocaleString('id-ID') : displayPrice.toFixed(2)}
          </div>

          <p className="text-gray-700 leading-relaxed">{product.description}</p>

          {/* Variants Selection */}
          {product.customVariants && product.customVariants.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-gray-900 mb-3">Select Option</h3>
              <div className="flex flex-wrap gap-3">
                {product.customVariants.map((variant, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedVariant(variant)}
                    className={`relative border px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      selectedVariant === variant 
                        ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-600' 
                        : 'border-gray-300 text-gray-700 hover:border-gray-400 hover:bg-gray-50'
                    }`}
                  >
                    {variant.info}
                  </button>
                ))}
              </div>
              {selectedVariant && (
                <div className="mt-2 text-sm text-gray-500">
                  Selected: <span className="font-medium text-gray-900">{selectedVariant.info}</span>
                </div>
              )}
            </div>
          )}

          {/* Add to Cart */}
          <div className="pt-6 border-t">
            <button
              onClick={handleAddToCart}
              className="w-full bg-blue-600 text-white py-4 rounded-lg font-bold text-lg hover:bg-blue-700 transition shadow-lg shadow-blue-200"
            >
              Add to Cart
            </button>
          </div>
          
          {/* Additional Info */}
          <div className="grid grid-cols-2 gap-4 text-sm text-gray-500 pt-4">
            <div>Stock: {product.stock} units</div>
            <div>Material: {product.variants?.material || 'N/A'}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetails;