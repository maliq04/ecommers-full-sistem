import React, { useState, useEffect } from "react";
import { auth, db } from "../firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { useNavigate } from "react-router-dom";

const Profile = () => {
  const [user, setUser] = useState(null);
  const [vouchers, setVouchers] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [orders, setOrders] = useState([]);
  const [showSettings, setShowSettings] = useState(false);
  const [activeTab, setActiveTab] = useState("wishlist");
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [savedAddress, setSavedAddress] = useState(null);
  const [addressForm, setAddressForm] = useState({
    email: "",
    fullName: "",
    country: "",
    subDistrict: "",
    district: "",
    city: "",
    addressDetails: "",
  });
  const navigate = useNavigate();

  useEffect(() => {
    if (!auth) {
      navigate("/auth");
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser) {
        navigate("/auth");
      } else {
        setUser(currentUser);
        const fetchAddress = async () => {
          if (!db || !currentUser) return;
          const userDocRef = doc(db, "users", currentUser.uid);
          const docSnap = await getDoc(userDocRef);
          if (docSnap.exists() && docSnap.data().address) {
            const address = docSnap.data().address;
            setSavedAddress(address);
            setAddressForm(address);
          }
        };
        fetchAddress();
      }
    });
    return () => unsubscribe();
  }, [navigate, auth]);

  const handleLogout = async () => {
    if (auth) {
      await signOut(auth);
    }
    navigate("/");
  };

  const handleAddressChange = (e) => {
    const { name, value } = e.target;
    setAddressForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    if (!user) return alert("You must be logged in to save an address.");
    try {
      const userDocRef = doc(db, "users", user.uid);
      await setDoc(userDocRef, { address: addressForm }, { merge: true });
      setSavedAddress(addressForm);
      setShowAddressForm(false);
      alert("Address saved successfully!");
    } catch (error) {
      console.error("Error saving address: ", error);
      alert("Failed to save address.");
    }
  };

  if (!user) return <div className="p-4 text-center">Loading...</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <h1 className="text-2xl font-bold">Hi, {user.email?.split('@')[0]}</h1>
        {!showSettings && (
          <button
            onClick={() => setShowSettings(true)}
            className="flex items-center gap-2 bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition"
            title="Settings"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
            </svg>
            <span>Settings</span>
          </button>
        )}
      </div>

      {showSettings ? (
        <div className="max-w-3xl mx-auto space-y-6">
          <button 
            onClick={() => setShowSettings(false)} 
            className="flex items-center text-blue-600 hover:text-blue-800 font-medium mb-4"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
            </svg>
            Back to Dashboard
          </button>

          {/* Profile Info */}
          <div className="bg-white border rounded-lg p-6 shadow-sm">
            <h3 className="font-bold mb-4 border-b pb-2 text-lg">Profile Info</h3>
            <div className="space-y-3 text-sm">
              <p className="flex justify-between"><span className="text-gray-500">Name:</span> <span className="font-medium">{user.displayName || 'User'}</span></p>
              <p className="flex justify-between"><span className="text-gray-500">Email:</span> <span className="font-medium">{user.email}</span></p>
              <p className="flex justify-between"><span className="text-gray-500">Birthday:</span> <span className="font-medium">-</span></p>
            </div>
          </div>

          {/* Delivery Info */}
          <div className="bg-white border rounded-lg p-6 shadow-sm">
            <h3 className="font-bold mb-4 border-b pb-2 text-lg">Delivery Info</h3>
            {showAddressForm ? (
              <form onSubmit={handleSaveAddress} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email (Optional)</label>
                  <input
                    type="email"
                    name="email"
                    value={addressForm.email}
                    onChange={handleAddressChange}
                    className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                    placeholder="email@example.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Recipient's Full Name</label>
                  <input
                    type="text"
                    name="fullName"
                    required
                    value={addressForm.fullName}
                    onChange={handleAddressChange}
                    className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Country</label>
                    <input
                      type="text"
                      name="country"
                      required
                      value={addressForm.country}
                      onChange={handleAddressChange}
                      className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Sub-district</label>
                    <input
                      type="text"
                      name="subDistrict"
                      required
                      value={addressForm.subDistrict}
                      onChange={handleAddressChange}
                      className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">District</label>
                    <input
                      type="text"
                      name="district"
                      required
                      value={addressForm.district}
                      onChange={handleAddressChange}
                      className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                    <input
                      type="text"
                      name="city"
                      required
                      value={addressForm.city}
                      onChange={handleAddressChange}
                      className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Address Details</label>
                  <textarea
                    name="addressDetails"
                    required
                    value={addressForm.addressDetails}
                    onChange={handleAddressChange}
                    rows="3"
                    className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                    placeholder="Street name, building, house number..."
                  ></textarea>
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="text-sm bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded transition"
                  >
                    Save Address
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddressForm(false)}
                    className="text-sm bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded transition"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                {savedAddress ? (
                  <div className="bg-gray-50 p-4 rounded mb-4 text-sm text-gray-700 border border-gray-200">
                    <p className="font-bold">{savedAddress.fullName}</p>
                    <p>{savedAddress.addressDetails}</p>
                    <p>
                      {savedAddress.subDistrict}, {savedAddress.district}
                    </p>
                    <p>
                      {savedAddress.city}, {savedAddress.country}
                    </p>
                    {savedAddress.email && <p className="text-gray-500 mt-1">{savedAddress.email}</p>}
                  </div>
                ) : (
                  <div className="bg-gray-50 p-4 rounded mb-4 text-sm text-gray-500 text-center border border-dashed border-gray-300">
                    No delivery info added yet.
                  </div>
                )}
                <button
                  onClick={() => setShowAddressForm(true)}
                  className="text-sm bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded transition"
                >
                  {savedAddress ? "Edit Address" : "Add New Address"}
                </button>
              </>
            )}
          </div>

          {/* Account Information */}
          <div className="bg-white border rounded-lg p-6 shadow-sm">
            <h3 className="font-bold mb-4 border-b pb-2 text-lg">Account Information</h3>
            <div>
              <button className="text-sm bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded transition">
                Delete Account
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="max-w-3xl mx-auto space-y-4">
           <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 shadow-sm flex flex-col">
                <h3 className="font-bold text-blue-800 mb-2">My Voucher</h3>
                <div className="flex-grow flex flex-col justify-center items-center text-center min-h-[80px]">
                  {vouchers.length > 0 ? (
                    <div className="w-full space-y-2">
                      {vouchers.map((voucher, index) => (
                        <div key={index} className="bg-white p-2 rounded border border-blue-100 text-sm text-blue-600 font-mono">
                          {voucher.code || voucher.title}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <>
                      <p className="font-medium text-gray-700 text-sm">No Vouchers Available</p>
                      <p className="text-xs text-gray-500 mt-1">You don't have any vouchers at the moment</p>
                    </>
                  )}
                </div>
           </div>

           {/* Categories */}
           <div className="flex items-center space-x-6 px-2">
             <button
               onClick={() => setActiveTab("wishlist")}
               className={`font-bold text-lg transition-colors ${activeTab === "wishlist" ? "text-blue-800" : "text-gray-400 hover:text-blue-600"}`}
             >
               Wishlist
             </button>
             <button
               onClick={() => setActiveTab("orders")}
               className={`font-bold text-lg transition-colors ${activeTab === "orders" ? "text-blue-800" : "text-gray-400 hover:text-blue-600"}`}
             >
               My Orders
             </button>
           </div>

           <div className="bg-blue-50 rounded-lg border border-blue-200 shadow-sm p-6 min-h-[200px] flex flex-col items-center justify-center text-center">
              {activeTab === "wishlist" ? (
                wishlist.length > 0 ? <div className="text-sm">Items...</div> : <p className="text-sm text-gray-500">No items in wishlist</p>
              ) : (
                orders.length > 0 ? <div className="text-sm">Orders...</div> : <p className="text-sm text-gray-500">No orders yet</p>
              )}
           </div>
        </div>
      )}

      <div className="mt-12 border-t pt-6 flex justify-center md:justify-end">
        <button onClick={handleLogout} className="bg-gray-800 hover:bg-gray-900 text-white font-bold py-3 px-8 rounded-lg transition">
          Logout
        </button>
      </div>
    </div>
  );
};

export default Profile;