import "./App.css";
import { useState, useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "./firebase";
import Header from "./components/Header";
import ProductList from "./features/productlist/ProductList";
import CartModal from './features/cart/CartModal';
import Auth from "./components/Auth";
import Profile from "./components/Profile";
import Admin from "./components/Admin";
import ProductDetail from "./features/productlist/ProductDetail";
import Checkout from "./components/Checkout";
import Logo from "./assets/logo-toko.png";

function App() {
  const [isOpenModalCart, setIsOpenModalCart] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMaintenance, setIsMaintenance] = useState(false);
  const location = useLocation();
  const isAdmin = location.pathname.startsWith("/admin");

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "settings", "store"), (doc) => {
      if (doc.exists()) {
        const data = doc.data();
        const maintenanceStatus = data.isUnderMaintenance || false;
        setIsMaintenance(maintenanceStatus);
      } else {
        console.log("Settings document does not exist");
        setIsMaintenance(false);
      }
    }, (error) => {
      console.error("Error listening to settings:", error);
    });
    return () => unsub();
  }, []);

  if (isMaintenance && !isAdmin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 p-4">
        <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full text-center">
          <img 
            src={Logo} 
            alt="Store Logo" 
            className="h-24 mx-auto mb-4 object-contain"
          />
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Under Maintenance</h1>
          <p className="text-gray-600 mb-6">
            We are currently performing scheduled maintenance. We should be back online shortly. Thank you for your patience.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 transition-colors"
          >
            Check Again
          </button>
        </div>
      </div>
    );
  }

  const handleOpenModalCart = () => {
    setIsOpenModalCart(true);
  };

  const handleToggleSearch = () => {
    setIsSearchOpen(!isSearchOpen);
  };

  const handleHideModalCart = () => {
    setIsOpenModalCart(false);
  };

  return (
    <>
      {isOpenModalCart ? <CartModal handleHideModalCart={handleHideModalCart} /> : null}
      {!isAdmin && <Header handleOpenModalCart={handleOpenModalCart} handleToggleSearch={handleToggleSearch} />}
      <main>
        <Routes>
          <Route path="/" element={<ProductList isSearchOpen={isSearchOpen} />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/category/:categoryName" element={<ProductList isSearchOpen={isSearchOpen} />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/product/:productId" element={<ProductDetail handleOpenModalCart={handleOpenModalCart} />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}

export default App;
