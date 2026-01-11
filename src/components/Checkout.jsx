import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { db, auth } from '../firebase';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';

const Checkout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState({
    whatsappNumber: '',
    defaultShippingCost: 0,
    shippingApi1: 'none',
    shippingApi1Key: '',
    shippingApi2: 'none',
    shippingApi2Key: '',
    saweriaLink: '',
    paymentGateway: 'none',
    paymentGatewayApiKey: '',
    adminFee: 0
  });

  const [formData, setFormData] = useState({
    name: '',
    address: '',
    sellerMessage: '',
    voucher: '',
    shipping: '',
    payment: ''
  });

  const [voucherDetails, setVoucherDetails] = useState(null);
  const [voucherError, setVoucherError] = useState('');
  const [shippingOptions, setShippingOptions] = useState([]);
  const [shippingCost, setShippingCost] = useState(0);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [dynamicQrString, setDynamicQrString] = useState('');

  useEffect(() => {
    if (location.state?.items) {
      setItems(location.state.items);
    } else {
      // Fallback or redirect if no items
      navigate('/');
    }

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const fetchUserData = async () => {
          const userDocRef = doc(db, "users", currentUser.uid);
          const docSnap = await getDoc(userDocRef);
          let name = currentUser.displayName || '';
          let address = '';
          if (docSnap.exists() && docSnap.data().address) {
            const saved = docSnap.data().address;
            name = saved.fullName || name;
            address = [saved.addressDetails, saved.subDistrict, saved.district, saved.city, saved.country].filter(Boolean).join(', ');
          }
          setFormData(prev => ({ ...prev, name, address }));
        };
        fetchUserData();
      }
    });

    const fetchSettings = async () => {
      if (!db) return;
      try {
        const storeRef = doc(db, "settings", "store");
        const secretsRef = doc(db, "settings", "secrets");
        
        const [storeSnap, secretsSnap] = await Promise.all([
          getDoc(storeRef),
          getDoc(secretsRef)
        ]);

        const storeData = storeSnap.exists() ? storeSnap.data() : {};
        const secretsData = secretsSnap.exists() ? secretsSnap.data() : {};
        const fetchedSettings = { ...storeData, ...secretsData };

        if (storeSnap.exists() || secretsSnap.exists()) {
          setSettings(prev => ({ ...prev, ...fetchedSettings }));
          setShippingCost(fetchedSettings.defaultShippingCost || 0);

          // Fetch couriers from API based on settings
          if (fetchedSettings.shippingApi1 === 'rajaongkir' && fetchedSettings.shippingApi1Key) {
            // Placeholder for RajaOngkir API call
            console.log("Fetching from RajaOngkir...");
            // In a real app:
            // const couriers = await fetchRajaOngkirCouriers(fetchedSettings.shippingApi1Key);
            // setShippingOptions(couriers);
            setShippingOptions([{ code: 'jne', name: 'JNE' }, { code: 'tiki', name: 'TIKI' }]); // Mock data
          } else if (fetchedSettings.shippingApi1 === 'binderbyte' && fetchedSettings.shippingApi1Key) {
            // Placeholder for BinderByte API call
            console.log("Fetching from BinderByte...");
            // In a real app:
            // const couriers = await fetchBinderByteCouriers(fetchedSettings.shippingApi1Key);
            // setShippingOptions(couriers);
            setShippingOptions([{ code: 'sicepat', name: 'SiCepat' }, { code: 'jnt', name: 'J&T' }]); // Mock data
          }

        }
      } catch (error) {
        console.error("Error fetching settings:", error);
      }
    };
    fetchSettings();

    return () => unsubscribe();
  }, [location, navigate]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name === 'shipping') {
      // When shipping option changes, update the cost.
      // This is a placeholder. A real implementation would calculate cost based on weight/destination.
      const selectedOption = shippingOptions.find(opt => opt.code === value);
      console.log("Selected shipping:", selectedOption);
      setShippingCost(settings.defaultShippingCost || 20000); // Use default or a new calculated value
    }
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const calculateTotal = () => {
    const subtotal = items.reduce((sum, item) => {
      const variantPrice = item.selectedVariant?.price;
      const itemPrice = (variantPrice !== undefined && variantPrice !== null && !isNaN(parseFloat(variantPrice))) ? parseFloat(variantPrice) : parseFloat(item.price);
      return sum + (itemPrice * (item.quantity || 1));
    }, 0);
    let discount = 0;
    if (voucherDetails) {
      if (voucherDetails.type === 'fixed') {
        discount = voucherDetails.discount;
      } else if (voucherDetails.type === 'percent') {
        discount = (subtotal * voucherDetails.discount) / 100;
      }
    }
    const total = subtotal - discount + shippingCost + (settings.adminFee || 0);
    return { subtotal, discount, total };
  };

  const handleApplyVoucher = async () => {
    if (!formData.voucher) return;
    const q = query(collection(db, "vouchers"), where("code", "==", formData.voucher.toUpperCase()));
    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) {
      setVoucherError("Invalid voucher code.");
      setVoucherDetails(null);
    } else {
      const voucherData = querySnapshot.docs[0].data();
      setVoucherDetails(voucherData);
      setVoucherError('');
    }
  };


  // CRC16-CCITT-FALSE calculation function
  function calcCRC16(str) { 
    let crc = 0xFFFF; 
    for (let i = 0; i < str.length; i++) { 
      crc ^= str.charCodeAt(i) << 8; 
      for (let j = 0; j < 8; j++) { 
        if ((crc & 0x8000) !== 0) { 
          crc = (crc << 1) ^ 0x1021; 
        } else { 
          crc <<= 1; 
        } 
      }
    }
    return (crc & 0xFFFF).toString(16).toUpperCase().padStart(4, '0');
  }

  const generateFinalQris = (staticString, amount) => {
    try {
      const s = (staticString || '').trim();
      const amt = Math.round(amount || 0);
      if (s.startsWith('http')) {
        const sep = s.includes('?') ? '&' : '?';
        return `${s}${sep}amount=${amt}`;
      }
      if (!s.startsWith('000201')) {
        return s;
      }
      const stripCRC = (q) => {
        const i = q.indexOf('6304');
        return i === -1 ? q : q.substring(0, i);
      };
      let base = stripCRC(s);
      base = base.replace('010211', '010212');
      base = base.replace(/54\d{2}\d+/, '');
      const amountStr = String(amt);
      const tag54 = `54${amountStr.length.toString().padStart(2, '0')}${amountStr}`;
      const insertAfter = (q, tag) => {
        const idx = q.indexOf(tag);
        if (idx === -1) return null;
        const len = parseInt(q.substr(idx + 2, 2), 10);
        return idx + 4 + (isNaN(len) ? 0 : len);
      };
      const pos53 = insertAfter(base, '53');
      const pos58 = insertAfter(base, '58');
      let withoutCRC;
      if (pos53 !== null) {
        withoutCRC = base.slice(0, pos53) + tag54 + base.slice(pos53);
      } else if (pos58 !== null) {
        withoutCRC = base.slice(0, pos58) + tag54 + base.slice(pos58);
      } else {
        withoutCRC = base + tag54;
      }
      const payload = `${withoutCRC}6304`;
      const crc = calcCRC16(payload);
      return `${payload}${crc}`;
    } catch {
      return staticString;
    }
  };

  const handlePlaceOrder = async () => {
    if (!formData.name || !formData.address || !formData.shipping || !formData.payment) {
      alert("Please fill in all required fields (Name, Address, Shipping, Payment).");
      return;
    }

    // Here you would typically save the order to your database with a 'pending' status
    // before redirecting to payment.

    if (formData.payment === 'Saweria') {
      if (settings.saweriaLink) {
        const dynamicString = generateFinalQris(settings.saweriaLink, calculateTotal().total);
        setDynamicQrString(dynamicString);
        setShowPaymentModal(true);
      } else {
        alert("Saweria payment link is not configured in store settings.");
      }
    } else if (formData.payment === 'midtrans' || formData.payment === 'xendit') {
      // This is where you would integrate the payment gateway SDK
      // to create a transaction and redirect the user.
      alert(`Proceeding with ${formData.payment}. Payment gateway integration is a next step.`);
      console.log("Triggering payment gateway:", formData.payment);
      // Example: createTransaction(items, formData);
    } else {
      alert("Please select a valid payment method.");
    }
  };

  return (
    <>
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
          <div className="bg-white p-6 sm:p-8 rounded-lg shadow-xl text-center max-w-sm mx-auto">
            <h2 className="text-xl font-bold mb-2">Complete Your Payment</h2>
            <p className="text-gray-600 mb-4">Scan the QR code below and ensure the payment amount is correct.</p>
            
            <div className="font-bold text-3xl text-blue-600 mb-4">
              {items[0]?.currency === 'IDR' ? 'Rp ' : '$'}
              {items[0]?.currency === 'IDR' ? calculateTotal().total.toLocaleString('id-ID') : calculateTotal().total.toFixed(2)}
            </div>

            <div className="flex justify-center mb-6 p-4 bg-gray-50 rounded-lg">
              <img 
                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(dynamicQrString)}`} 

                alt="Saweria QR Code" 
                className="border-4 border-white rounded-lg shadow-md"
              />
            </div>

            <p className="text-xs text-gray-500 mb-4">After payment, please send proof to our WhatsApp for faster processing.</p>
            <div className="text-xs text-gray-500 mt-4 p-2 bg-gray-100 rounded">
              <p>If you're unable to scan, you can pay manually at:</p>
              <a href={settings.saweriaLink} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline break-all">{settings.saweriaLink}</a>
            </div>

            <button 
              onClick={() => setShowPaymentModal(false)}
              className="w-full bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-lg transition mt-4"
            >
              Close
            </button>
          </div>

        </div>
      )}
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6 text-gray-800">Checkout</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Left Column: Form */}
        <div className="md:col-span-2 space-y-6">
          {/* Address Section */}
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <h2 className="font-bold text-lg mb-4 border-b pb-2">Shipping Address</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <input type="text" name="name" value={formData.name} onChange={handleInputChange} className="w-full border rounded px-3 py-2" placeholder="Recipient Name" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Address</label>
                <textarea name="address" value={formData.address} onChange={handleInputChange} rows="3" className="w-full border rounded px-3 py-2" placeholder="Street, City, Zip Code..." />
              </div>
            </div>
          </div>

          {/* Product Purchased */}
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <h2 className="font-bold text-lg mb-4 border-b pb-2">Items Ordered</h2>
            <div className="space-y-4">
              {items.map((item, idx) => (
                <div key={idx} className="flex gap-4 items-center">
                  <div className="w-16 h-16 bg-gray-100 rounded overflow-hidden flex-shrink-0">
                    {item.image ? <img src={item.image} alt={item.name} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">No Img</div>}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-800">{item.name}</h3>
                    <p className="text-sm text-gray-500">
                      {item.selectedSize && `Size: ${item.selectedSize}`} 
                      {item.selectedVariant && `, ${item.selectedVariant.info}`}
                    </p>
                    <p className="text-sm font-bold text-blue-600">
                      {item.currency === 'IDR' ? 'Rp ' : '$'}
                      {(() => {
                        const variantPrice = item.selectedVariant?.price;
                        const displayPrice = (variantPrice !== undefined && variantPrice !== null && !isNaN(parseFloat(variantPrice))) ? variantPrice : item.price;
                        return item.currency === 'IDR' ? Number(displayPrice).toLocaleString('id-ID') : displayPrice;
                      })()}
                    </p>
                  </div>
                  <div className="text-sm text-gray-600">x{item.quantity || 1}</div>
                </div>
              ))}
            </div>
            
            <div className="mt-4 pt-4 border-t">
              <label className="block text-sm font-medium text-gray-700 mb-1">Message to Seller</label>
              <textarea name="sellerMessage" value={formData.sellerMessage} onChange={handleInputChange} rows="2" className="w-full border rounded px-3 py-2 text-sm" placeholder="Optional notes..." />
            </div>
             <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Voucher Code</label>
              <div className="flex gap-2">
                <input type="text" name="voucher" value={formData.voucher} onChange={handleInputChange} className="w-full border rounded px-3 py-2 text-sm" placeholder="Enter code if any" />
                <button onClick={handleApplyVoucher} className="bg-gray-200 text-gray-700 px-4 rounded hover:bg-gray-300 text-sm font-medium">Apply</button>
              </div>
              {voucherDetails && <p className="text-green-600 text-sm mt-1">Voucher applied: {voucherDetails.code}</p>}
              {voucherError && <p className="text-red-600 text-sm mt-1">{voucherError}</p>}
            </div>
          </div>

          {/* Shipping & Payment */}
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <h2 className="font-bold text-lg mb-4 border-b pb-2">Preferences</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Shipping Option</label>
                <select name="shipping" value={formData.shipping} onChange={handleInputChange} className="w-full border rounded px-3 py-2">
                  <option value="">Select Shipping</option>
                  {shippingOptions.map(opt => (
                    <option key={opt.code} value={opt.code}>{opt.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method</label>
                <select name="payment" value={formData.payment} onChange={handleInputChange} className="w-full border rounded px-3 py-2">
                  <option value="">Select Payment</option>
                  {settings.saweriaLink && <option value="Saweria">QRIS All Payment (via Saweria)</option>}
                  {settings.paymentGateway && settings.paymentGateway !== 'none' && (
                    <option value={settings.paymentGateway}>
                      Pay with {settings.paymentGateway.charAt(0).toUpperCase() + settings.paymentGateway.slice(1)}
                    </option>
                  )}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Summary & Action */}
        <div className="md:col-span-1">
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 sticky top-4">
            <h2 className="font-bold text-lg mb-4 border-b pb-2">Order Summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span>Subtotal</span><span>{items[0]?.currency === 'IDR' ? `Rp ${calculateTotal().subtotal.toLocaleString('id-ID')}` : `$${calculateTotal().subtotal.toFixed(2)}`}</span></div>
              <div className="flex justify-between"><span>Shipping</span><span>{shippingCost > 0 ? (items[0]?.currency === 'IDR' ? `Rp ${shippingCost.toLocaleString('id-ID')}` : `$${shippingCost.toFixed(2)}`) : 'Free'}</span></div>
              <div className="flex justify-between"><span>Admin Fee</span><span>{settings.adminFee > 0 ? (items[0]?.currency === 'IDR' ? `Rp ${settings.adminFee.toLocaleString('id-ID')}` : `$${settings.adminFee.toFixed(2)}`) : '-'}</span></div>
              {voucherDetails && (
                <div className="flex justify-between text-green-600">
                  <span>Voucher ({voucherDetails.code})</span>
                  <span>- {items[0]?.currency === 'IDR' ? `Rp ${calculateTotal().discount.toLocaleString('id-ID')}` : `$${calculateTotal().discount.toFixed(2)}`}</span>
                </div>
              )}
            </div>
            <div className="flex justify-between items-center mt-4 pt-4 border-t text-xl font-bold">
                <span>Total</span>
                <span>
                  {items[0]?.currency === 'IDR' ? 'Rp ' : '$'}
                  {items[0]?.currency === 'IDR' ? calculateTotal().total.toLocaleString('id-ID') : calculateTotal().total.toFixed(2)}
                </span>
              </div>
            <button 
              onClick={handlePlaceOrder}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition"
            >
              Place Order & Pay
            </button>
          </div>
        </div>
      </div>
    </div>
    </>
  );
};

export default Checkout;
