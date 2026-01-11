/* eslint-disable react/prop-types */
import { useState, useEffect } from "react";
import Logo from "../assets/logo-toko.png";
import CartIcon from "../assets/cart.svg";
import { useSelector } from "react-redux";
import { selectCartTotalItems } from "../features/cart/cartSlice";
import { Link, NavLink, useLocation } from "react-router-dom";
import { auth } from "../firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";

const Header = ({ handleOpenModalCart, handleToggleSearch }) => {
  const cartTotalItems = useSelector(selectCartTotalItems);
  const [user, setUser] = useState(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();

  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 0);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const isHome = location.pathname === "/";

  useEffect(() => {
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    setIsMenuOpen(false);
  }, [location]);

  const handleLogout = async () => {
    if (auth) {
      await signOut(auth);
    }
  };

  const handleToggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  return (
    <>
      <header
        className={`fixed top-0 w-full z-50 transition-all duration-300 ${
          isHome && !isScrolled ? "bg-transparent shadow-none" : "bg-blue-700 shadow-md"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-20">
          <Link to="/">
            <img src={Logo} alt="Logo Toko" className="h-40 w-auto object-contain -ml-8 md:h-60 md:-ml-20" />
          </Link>

          <div className="hidden md:flex items-center space-x-8">
            <NavLink
              to="/category/men's clothing"
              className={({ isActive }) =>
                `pb-1 text-gray-100 hover:text-white font-medium transition-colors ${
                  isActive ? 'border-b-2 border-white' : 'border-b-2 border-transparent'
                }`
              }
            >
              Men
            </NavLink>
            <NavLink
              to="/category/women's clothing"
              className={({ isActive }) =>
                `pb-1 text-gray-100 hover:text-white font-medium transition-colors ${
                  isActive ? 'border-b-2 border-white' : 'border-b-2 border-transparent'
                }`
              }
            >
              Women
            </NavLink>
            <NavLink
              to="/category/electronics"
              className={({ isActive }) =>
                `pb-1 text-gray-100 hover:text-white font-medium transition-colors ${
                  isActive ? 'border-b-2 border-white' : 'border-b-2 border-transparent'
                }`
              }
            >
              Electronics
            </NavLink>
          </div>

          <div className="flex items-center gap-4 relative">
            <button
              type="button"
              onClick={handleToggleSearch}
              className="text-gray-100 hover:text-white"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
            <button
              type="button"
              className="relative rounded-full p-2 text-gray-100"
              onClick={handleOpenModalCart}
            >
              <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-600 text-white text-sm flex items-center justify-center">
                {cartTotalItems}
              </span>
              <img src={CartIcon} alt="cart" className="w-6 h-6" />
            </button>
            {user ? (
              <button
                type="button"
                className="text-gray-100 hover:text-white"
                aria-label="Menu"
                onClick={handleToggleMenu}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="hidden md:block text-gray-100 hover:text-white"
                  aria-label="Login"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </Link>
                <button
                  type="button"
                  className="md:hidden text-gray-100 hover:text-white"
                  aria-label="Menu"
                  onClick={handleToggleMenu}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Menu Container */}
      {isMenuOpen && (
        <div className="absolute top-20 left-0 w-full bg-blue-800 z-50 shadow-lg border-t border-blue-600">
          <div className="p-4 text-white flex flex-col space-y-4">
            {/* User Actions */}
            {user ? (
              <>
                <Link to="/profile" className="flex items-center space-x-3 hover:bg-blue-700 p-2 rounded transition" onClick={() => setIsMenuOpen(false)}>
                  <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-xl font-bold">
                    {user.email?.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex flex-col">
                    <span className="font-bold">Hi, {user.email?.split('@')[0]}</span>
                    <span className="text-xs text-blue-200">View Profile</span>
                  </div>
                </Link>
                
                <button
                  onClick={() => {
                    handleLogout();
                    setIsMenuOpen(false);
                  }}
                  className="text-left text-gray-100 hover:text-white font-medium py-2 px-2 hover:bg-blue-700 rounded transition"
                >
                  Logout
                </button>
              </>
            ) : (
              <Link to="/auth" className="block text-center bg-white text-blue-700 font-bold py-2 rounded" onClick={() => setIsMenuOpen(false)}>Login</Link>
            )}
          </div>
        </div>
      )}
    </header>
    {!isHome && <div className="h-20" />}
    </>
  );
};

export default Header;
