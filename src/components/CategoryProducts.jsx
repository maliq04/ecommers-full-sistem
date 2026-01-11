import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';

const CategoryProducts = () => {
  const { categoryName } = useParams();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    // Decode the category name from URL (e.g., "men's%20clothing" -> "men's clothing")
    const decodedCategory = decodeURIComponent(categoryName);
    
    const q = query(
      collection(db, "products"), 
      where("category", "==", decodedCategory)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });

    return () => unsubscribe();
  }, [categoryName]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 capitalize">
          {decodeURIComponent(categoryName)}
        </h1>
        <p className="text-gray-500 mt-2">
          Browse our collection of {decodeURIComponent(categoryName)}
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 bg-gray-50 rounded-lg border border-dashed border-gray-300">
          <p className="text-xl text-gray-500">No products found in this category.</p>
          <Link to="/" className="text-blue-600 hover:underline mt-2 inline-block">
            Back to All Products
          </Link>
        </div>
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
              </div>
              <div className="p-4 flex flex-col flex-grow">
                <h3 className="text-sm text-gray-700 font-medium truncate">{product.name}</h3>
                <div className="mt-auto">
                  <p className="text-lg font-bold text-blue-600">${product.price}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default CategoryProducts;