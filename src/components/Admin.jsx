import React, { useState, useEffect } from 'react';
import { db, auth } from "../firebase";
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, getDoc, setDoc } from "firebase/firestore";
import { signInWithEmailAndPassword } from "firebase/auth";

const Admin = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // Mock Data for Products
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [banners, setBanners] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [storeSettings, setStoreSettings] = useState({
    whatsappNumber: '',
    defaultShippingCost: 0,
    shippingApi1: 'none',
    shippingApi1Key: '',
    shippingApi2: 'none',
    shippingApi2Key: '',
    saweriaLink: '',
    paymentGateway: 'none',
    paymentGatewayApiKey: '',
    adminFee: 0,
    adminAllowedIps: '',
    adminAllowedEmails: '',
    isUnderMaintenance: false
  });
  const [activeTab, setActiveTab] = useState('products');
  const [saveStatus, setSaveStatus] = useState('');

  useEffect(() => {
    if (!isLoggedIn || !db) {
      setProducts([]);
      setOrders([]);
      setCustomers([]);
      setVouchers([]);
      setBanners([]);
      return;
    }

    const unsubscribers = [
      onSnapshot(collection(db, "products"), 
        (snapshot) => setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))),
        (error) => console.error("Error fetching products:", error)
      ),
      onSnapshot(collection(db, "orders"), 
        (snapshot) => setOrders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))),
        (error) => console.error("Error fetching orders:", error)
      ),
      onSnapshot(collection(db, "vouchers"), 
        (snapshot) => setVouchers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))),
        (error) => console.error("Error fetching vouchers:", error)
      ),
      onSnapshot(collection(db, "users"), 
        (snapshot) => setCustomers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))),
        (error) => console.error("Error fetching customers:", error)
      ),
      onSnapshot(collection(db, "banners"), 
        (snapshot) => {
          const fetchedBanners = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          fetchedBanners.sort((a, b) => {
            const getSeconds = (t) => {
              if (t?.seconds) return t.seconds;
              if (t instanceof Date) return t.getTime() / 1000;
              return 0;
            };
            return getSeconds(b.createdAt) - getSeconds(a.createdAt);
          });
          setBanners(fetchedBanners);
        },
        (error) => console.error("Error fetching banners:", error)
      )
    ];

    return () => unsubscribers.forEach(unsub => unsub());

  }, [isLoggedIn]);

  useEffect(() => {
    if (activeTab === 'reports' && orders.length > 0) {
      // --- Calculate Analytics ---

      // 1. Revenue Calculations
      const totalRevenue = orders.reduce((sum, order) => sum + (order.totalPrice || 0), 0);

      const now = new Date();
      const todayStart = new Date(new Date().setHours(0, 0, 0, 0));
      const thisWeekStart = new Date(now.setDate(now.getDate() - now.getDay()));
      const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);

      const dailyRevenue = orders
        .filter(o => o.createdAt?.toDate() >= todayStart)
        .reduce((sum, order) => sum + (order.totalPrice || 0), 0);
      
      const weeklyRevenue = orders
        .filter(o => o.createdAt?.toDate() >= thisWeekStart)
        .reduce((sum, order) => sum + (order.totalPrice || 0), 0);

      const monthlyRevenue = orders
        .filter(o => o.createdAt?.toDate() >= thisMonthStart)
        .reduce((sum, order) => sum + (order.totalPrice || 0), 0);

      // 2. Best Selling Products
      const productSales = {};
      orders.forEach(order => {
        order.items?.forEach(item => {
          productSales[item.id] = (productSales[item.id] || 0) + item.quantity;
        });
      });

      const bestSellers = Object.keys(productSales)
        .map(productId => {
          const product = products.find(p => p.id === productId);
          return {
            name: product?.name || 'Unknown Product',
            quantitySold: productSales[productId]
          };
        })
        .sort((a, b) => b.quantitySold - a.quantitySold)
        .slice(0, 5); // Top 5 best sellers

      // 3. Conversion & Customer Stats
      const totalOrders = orders.length;
      const uniqueCustomers = new Set(orders.map(o => o.email)).size;
      // A simple conversion rate: (customers who ordered / total registered users)
      const conversionRate = customers.length > 0 ? (uniqueCustomers / customers.length) * 100 : 0;

      setAnalytics({
        revenue: { total: totalRevenue, daily: dailyRevenue, weekly: weeklyRevenue, monthly: monthlyRevenue },
        bestSellers,
        stats: { totalOrders, uniqueCustomers, conversionRate: conversionRate.toFixed(2) }
      });
    }
  }, [activeTab, orders, products, customers]);

  useEffect(() => {
    if (isLoggedIn && activeTab === 'settings') {
      if (!db) return;
      const fetchSettings = async () => {
        try {
          const storeRef = doc(db, "settings", "store");
          const secretsRef = doc(db, "settings", "secrets");
          
          const [storeSnap, secretsSnap] = await Promise.all([
            getDoc(storeRef),
            getDoc(secretsRef)
          ]);

          const storeData = storeSnap.exists() ? storeSnap.data() : {};
          const secretsData = secretsSnap.exists() ? secretsSnap.data() : {};
          
          // Merge data from both documents
          const data = { ...storeData, ...secretsData };

          if (storeSnap.exists() || secretsSnap.exists()) {
            setStoreSettings({
              whatsappNumber: data.whatsappNumber || '',
              defaultShippingCost: data.defaultShippingCost || 0,
              shippingApi1: data.shippingApi1 || 'none',
              shippingApi1Key: data.shippingApi1Key || '',
              shippingApi2: data.shippingApi2 || 'none',
              shippingApi2Key: data.shippingApi2Key || '',
              saweriaLink: data.saweriaLink || '',
              paymentGateway: data.paymentGateway || 'none',
              paymentGatewayApiKey: data.paymentGatewayApiKey || '',
              adminFee: data.adminFee || 0,
              adminAllowedIps: data.adminAllowedIps || '',
              adminAllowedEmails: data.adminAllowedEmails || '',
              isUnderMaintenance: data.isUnderMaintenance || false
            });
          }
        } catch (error) {
          console.error("Error fetching settings:", error);
        }
      };
      fetchSettings();
    }
  }, [isLoggedIn, activeTab]);

  const [formData, setFormData] = useState({
    id: null,
    name: '',
    description: '',
    price: '',
    currency: 'USD',
    stock: '',
    size: '',
    color: '',
    material: '',
    category: '',
    tags: '',
    image: null,
    customVariants: []
  });

  const [voucherForm, setVoucherForm] = useState({
    code: '',
    discount: '',
    type: 'fixed'
  });

  const [bannerForm, setBannerForm] = useState({
    image: null,
    mobileImage: null,
    link: '',
    releaseTime: '',
    displayTarget: 'all' // 'all', 'desktop', 'mobile'
  });

  const [promoPosterForm, setPromoPosterForm] = useState({
    image: null,
    link: '',
    isActive: false
  });

  useEffect(() => {
    if (isLoggedIn && activeTab === 'promotions') {
      const fetchPromoPoster = async () => {
        try {
          const docRef = doc(db, "settings", "promoPoster");
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            const data = docSnap.data();
            setPromoPosterForm({
              image: data.image || null,
              link: data.link || '',
              isActive: data.isActive || false
            });
          }
        } catch (error) {
          console.error("Error fetching promo poster:", error);
        }
      };
      fetchPromoPoster();
    }
  }, [isLoggedIn, activeTab]);

  const handlePromoPosterImageChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert("Image is too large. Please select an image under 5MB.");
        return;
      }
      // Use a larger size for promo poster
      processImage(file, (dataUrl) => {
        setPromoPosterForm(prev => ({ ...prev, image: dataUrl }));
      }, 1200, 800);
    }
  };

  const handleSavePromoPoster = async (e) => {
    e.preventDefault();
    try {
      await setDoc(doc(db, "settings", "promoPoster"), promoPosterForm);
      alert("Promo poster saved!");
    } catch (error) {
      console.error("Error saving promo poster:", error);
      alert("Failed to save promo poster");
    }
  };


  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const email = (username || '').trim().toLowerCase();
      const pwd = (password || '').trim();
      await signInWithEmailAndPassword(auth, email, pwd);
      setIsLoggedIn(true);
    } catch (error) {
      alert("Login Failed: " + error.message);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const processImage = (file, callback, maxWidth = 500, maxHeight = 500) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const img = new Image();
      img.src = reader.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = maxWidth;
        const MAX_HEIGHT = maxHeight;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        // Use higher quality for larger images
        const quality = maxWidth > 1000 ? 0.9 : 0.6; 
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        callback(dataUrl);
      };
    };
    reader.readAsDataURL(file);
  };

  const handleImageChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert("Image is too large. Please select an image under 5MB.");
        e.target.value = null;
        return;
      }
      processImage(file, (dataUrl) => {
        setFormData(prev => ({ ...prev, image: dataUrl }));
      });
    }
  };

  const handleBannerImageChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert("Image is too large. Please select an image under 5MB.");
        return;
      }
      // HD Quality for Desktop Banner
      processImage(file, (dataUrl) => {
        setBannerForm(prev => ({ ...prev, image: dataUrl }));
      }, 1920, 1080);
    }
  };

  const handleMobileBannerImageChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert("Image is too large. Please select an image under 5MB.");
        return;
      }
      // HD Quality for Mobile Banner
      processImage(file, (dataUrl) => {
        setBannerForm(prev => ({ ...prev, mobileImage: dataUrl }));
      }, 800, 1200);
    }
  };

  const handleAddVariant = () => {
    setFormData(prev => ({ ...prev, customVariants: [...prev.customVariants, { info: '', image: null, price: prev.price ?? '' }] }));
  };

  const handleRemoveVariant = (index) => {
    setFormData(prev => ({ ...prev, customVariants: prev.customVariants.filter((_, i) => i !== index) }));
  };

  const handleVariantChange = (index, field, value) => {
    const newVariants = [...formData.customVariants];
    newVariants[index][field] = value;
    setFormData(prev => ({ ...prev, customVariants: newVariants }));
  };

  const handleVariantImageChange = (index, e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert("Image is too large. Please select an image under 5MB.");
        return;
      }
      processImage(file, (dataUrl) => {
        handleVariantChange(index, 'image', dataUrl);
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const price = parseFloat(formData.price);
    const stock = parseInt(formData.stock);

    if (isNaN(price) || isNaN(stock)) {
      alert("Please enter valid numbers for Price and Stock");
      return;
    }

    if (formData.image && formData.image.length > 500000) {
      alert("Image data is too large for the database. Please select a smaller image (under 500KB).");
      return;
    }

    const newProduct = {
      name: formData.name,
      description: formData.description,
      price: price,
      currency: formData.currency,
      stock: stock,
      variants: {
        size: formData.size,
        color: formData.color,
        material: formData.material
      },
      category: formData.category,
      tags: formData.tags,
      image: formData.image,
      customVariants: formData.customVariants.map(v => ({
        ...v,
        price: (v.price !== undefined && v.price !== '' && v.price !== null) ? parseFloat(v.price) : price
      }))
    };

    try {
      if (!db) {
        throw new Error("Database connection not available");
      }

      if (formData.id) {
        await updateDoc(doc(db, "products", formData.id), newProduct);
      } else {
        await addDoc(collection(db, "products"), newProduct);
      }
      resetForm();
    } catch (error) {
      console.error("Error saving product: ", error);
      if (error.message && error.message.includes("longer than")) {
        alert("Failed to save: Image is too large. Please use a smaller image.");
      } else {
        alert("Failed to save product");
      }
    }
  };

  const handleEdit = (product) => {
    setFormData({
      id: product.id,
      name: product.name ?? '',
      description: product.description ?? '',
      price: product.price ?? '',
      currency: product.currency ?? 'USD',
      stock: product.stock ?? '',
      size: product.variants?.size ?? '',
      color: product.variants?.color ?? '',
      material: product.variants?.material ?? '',
      category: product.category ?? '',
      tags: product.tags ?? '',
      image: product.image ?? null,
      customVariants: (product.customVariants || []).map(v => ({
        info: v.info ?? '',
        image: v.image ?? null,
        price: v.price ?? product.price ?? ''
      }))
    });
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await deleteDoc(doc(db, "products", id));
      } catch (error) {
        console.error("Error deleting product: ", error);
      }
    }
  };

  const handleUpdateStatus = async (orderId, newStatus) => {
    try {
      await updateDoc(doc(db, "orders", orderId), { status: newStatus });
    } catch (error) {
      console.error("Error updating status:", error);
      alert("Failed to update order status");
    }
  };

  const handleUpdateTracking = async (orderId, trackingNumber) => {
    try {
      await updateDoc(doc(db, "orders", orderId), { trackingNumber });
    } catch (error) {
      console.error("Error updating tracking:", error);
      alert("Failed to save tracking number");
    }
  };

  const handleToggleBlock = async (userId, isBlocked) => {
    if (window.confirm(`Are you sure you want to ${isBlocked ? 'unblock' : 'block'} this user?`)) {
      try {
        await updateDoc(doc(db, "users", userId), { isBlocked: !isBlocked });
      } catch (error) {
        console.error("Error updating user status:", error);
        alert("Failed to update user status");
      }
    }
  };

  const handleAddVoucher = async (e) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, "vouchers"), {
        ...voucherForm,
        discount: parseFloat(voucherForm.discount),
        createdAt: new Date()
      });
      setVoucherForm({ code: '', discount: '', type: 'fixed' });
      alert("Voucher created!");
    } catch (error) {
      console.error("Error adding voucher:", error);
      alert("Failed to add voucher");
    }
  };

  const handleDeleteVoucher = async (id) => {
    if (window.confirm("Delete this voucher?")) {
      try {
        await deleteDoc(doc(db, "vouchers", id));
      } catch (error) {
        console.error("Error deleting voucher:", error);
      }
    }
  };

  const handleAddBanner = async (e) => {
    e.preventDefault();
    if (!bannerForm.image) return alert("Image is required");

    if (bannerForm.image.length > 1000000) {
      alert("Image is too large for the database. Please select a smaller image.");
      return;
    }

    let formattedReleaseTime = null;
    if (bannerForm.releaseTime) {
      // Parse DD/MM/YYYY/HH:mm format
      const parts = bannerForm.releaseTime.trim().split('/');
      if (parts.length === 4) {
        const [dayStr, monthStr, yearStr, timeStr] = parts;
        const timeParts = timeStr.split(':');
        
        if (timeParts.length === 2) {
          const day = parseInt(dayStr, 10);
          const month = parseInt(monthStr, 10) - 1; // Months are 0-indexed
          const year = parseInt(yearStr, 10);
          const hour = parseInt(timeParts[0], 10);
          const minute = parseInt(timeParts[1], 10);
          
          const date = new Date(year, month, day, hour, minute);
          
          if (!isNaN(date.getTime())) {
            formattedReleaseTime = date.toISOString();
          } else {
            return alert("Invalid date. Please check values.");
          }
        } else {
           return alert("Invalid time format. Use HH:mm");
        }
      } else {
        // Fallback for standard formats if user didn't use the specific custom format, or alert error
        // But user specifically asked for this format.
        return alert("Invalid format. Please use DD/MM/YYYY/HH:mm (e.g. 5/01/2026/22:00)");
      }
    }

    try {
      await addDoc(collection(db, "banners"), {
        image: bannerForm.image,
        mobileImage: bannerForm.mobileImage || null,
        link: bannerForm.link,
        releaseTime: formattedReleaseTime,
        displayTarget: bannerForm.displayTarget || 'all',
        createdAt: new Date()
      });
      setBannerForm({ image: null, mobileImage: null, link: '', releaseTime: '', displayTarget: 'all' });
      alert("Banner added!");
    } catch (error) {
      console.error("Error adding banner:", error);
      if (error.code === 'permission-denied') {
        alert("Permission denied! Please update your Firestore Security Rules to allow writes to the 'banners' collection.");
      } else {
        alert(`Failed to add banner: ${error.message}`);
      }
    }
  };

  const handleDeleteBanner = async (id) => {
    if (window.confirm("Delete this banner?")) {
      try {
        await deleteDoc(doc(db, "banners", id));
      } catch (error) {
        console.error("Error deleting banner:", error);
        if (error.code === 'permission-denied') {
          alert("Permission denied! Check Firestore Security Rules.");
        } else {
          alert("Failed to delete banner");
        }
      }
    }
  };

  const handleUpdateFlashSale = async (productId, salePrice, saleEndTime) => {
    try {
      await updateDoc(doc(db, "products", productId), {
        salePrice: salePrice ? parseFloat(salePrice) : null,
        saleEndTime: saleEndTime || null
      });
      alert("Flash sale updated!");
    } catch (error) {
      console.error("Error updating flash sale:", error);
      alert("Failed to update flash sale");
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaveStatus('Saving...');
    try {
      if (!db) {
        throw new Error("Database connection not available");
      }
      // Split settings into public and private
      const publicSettings = {
        whatsappNumber: storeSettings.whatsappNumber,
        defaultShippingCost: Number(storeSettings.defaultShippingCost) || 0,
        shippingApi1: storeSettings.shippingApi1,
        // shippingApi1Key: EXCLUDED from public
        shippingApi2: storeSettings.shippingApi2,
        // shippingApi2Key: EXCLUDED from public
        saweriaLink: storeSettings.saweriaLink,
        paymentGateway: storeSettings.paymentGateway,
        // paymentGatewayApiKey: EXCLUDED from public
        adminFee: Number(storeSettings.adminFee) || 0,
        // adminAllowedIps: EXCLUDED from public
        // adminAllowedEmails: EXCLUDED from public
        isUnderMaintenance: storeSettings.isUnderMaintenance
      };

      const privateSettings = {
        shippingApi1Key: storeSettings.shippingApi1Key,
        shippingApi2Key: storeSettings.shippingApi2Key,
        paymentGatewayApiKey: storeSettings.paymentGatewayApiKey,
        adminAllowedIps: storeSettings.adminAllowedIps || '',
        adminAllowedEmails: storeSettings.adminAllowedEmails || ''
      };

      // Save public settings to 'store' (overwrites existing, removing keys)
      await setDoc(doc(db, "settings", "store"), publicSettings);
      
      // Save private settings to 'secrets' (merge: true just in case, but setDoc overwrites by default unless merge is specified)
      // We want to overwrite to ensure it matches current state
      await setDoc(doc(db, "settings", "secrets"), privateSettings);

      setSaveStatus('Settings saved successfully! (Keys moved to secure storage)');
      setTimeout(() => setSaveStatus(''), 5000);
    } catch (error) {
      console.error("Error saving settings:", error);
      setSaveStatus(`Error: ${error.message || 'Failed to save settings'}`);
      setTimeout(() => setSaveStatus(''), 5000);
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setIsAdminAuthorized(false);
  };

  const resetForm = () => {
    setFormData({
      id: null,
      name: '',
      description: '',
      price: '',
      currency: 'USD',
      stock: '',
      size: '',
      color: '',
      material: '',
      category: '',
      tags: '',
      image: null,
      customVariants: []
    });
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'products':
        return (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1 bg-white p-6 rounded-lg shadow border border-gray-200 h-fit">
              <h2 className="text-xl font-bold mb-4 text-gray-800">{formData.id ? 'Edit Product' : 'Add New Product'}</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Product Image</label>
                  <input type="file" accept="image/*" onChange={handleImageChange} className="w-full mt-1 text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />
                  {formData.image && (
                    <div className="mt-2">
                      <img src={formData.image} alt="Preview" className="h-20 w-20 object-cover rounded border" />
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Product Name</label>
                  <input name="name" value={formData.name ?? ''} onChange={handleInputChange} required className="w-full border rounded px-3 py-2 mt-1" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <textarea name="description" value={formData.description ?? ''} onChange={handleInputChange} className="w-full border rounded px-3 py-2 mt-1" rows="2"></textarea>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Price</label>
                    <div className="flex mt-1">
                      <select
                        name="currency"
                        value={formData.currency ?? 'USD'}
                        onChange={handleInputChange}
                        className="rounded-l border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="USD">USD ($)</option>
                        <option value="IDR">IDR (Rp)</option>
                      </select>
                      <input type="number" name="price" value={formData.price ?? ''} onChange={handleInputChange} required className="w-full border rounded-r px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Stock</label>
                    <input type="number" name="stock" value={formData.stock ?? ''} onChange={handleInputChange} required className="w-full border rounded px-3 py-2 mt-1" />
                  </div>
                </div>
                <div className="border-t pt-4 mt-2">
                  <h3 className="font-medium mb-2 text-gray-800">Variants</h3>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs text-gray-500">Sizes (e.g., S, M, L)</label>
                      <input name="size" value={formData.size ?? ''} onChange={handleInputChange} className="w-full border rounded px-2 py-1 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500">Colors (e.g., Red, Blue)</label>
                      <input name="color" value={formData.color ?? ''} onChange={handleInputChange} className="w-full border rounded px-2 py-1 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500">Material</label>
                      <input name="material" value={formData.material ?? ''} onChange={handleInputChange} className="w-full border rounded px-2 py-1 text-sm" />
                    </div>
                  </div>
                  
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Variant Options (Info & Image)</label>
                    <div className="space-y-3">
                      {formData.customVariants.map((variant, index) => (
                        <div key={index} className="flex gap-2 items-start border p-3 rounded bg-gray-50">
                          <div className="flex-1 space-y-2">
                            <input 
                              type="text" 
                              placeholder="Variant Info (e.g. Red, XL)" 
                              value={variant.info ?? ''} 
                              onChange={(e) => handleVariantChange(index, 'info', e.target.value)}
                              className="w-full border rounded px-2 py-1 text-sm"
                            />
                            <input 
                              type="number" 
                              placeholder="Variant Price" 
                              value={variant.price ?? ''} 
                              onChange={(e) => handleVariantChange(index, 'price', e.target.value)}
                              className="w-full border rounded px-2 py-1 text-sm"
                            />
                            <input type="file" accept="image/*" onChange={(e) => handleVariantImageChange(index, e)} className="w-full text-xs text-gray-500" />
                          </div>
                          {variant.image && <img src={variant.image} alt="Variant" className="h-16 w-16 object-cover rounded border" />}
                          <button type="button" onClick={() => handleRemoveVariant(index)} className="text-red-500 hover:text-red-700 p-1">✕</button>
                        </div>
                      ))}
                      <button type="button" onClick={handleAddVariant} className="text-sm text-blue-600 hover:text-blue-800 font-medium">+ Add Variant Option</button>
                    </div>
                  </div>
                </div>
                <div className="border-t pt-4 mt-2">
                  <h3 className="font-medium mb-2 text-gray-800">Organization</h3>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs text-gray-500">Category</label>
                      <select name="category" value={formData.category ?? ''} onChange={handleInputChange} className="w-full border rounded px-2 py-1 text-sm">
                        <option value="">Select Category</option>
                        <option value="men's clothing">Men's Clothing</option>
                        <option value="women's clothing">Women's Clothing</option>
                        <option value="electronics">Electronics</option>
                        <option value="jewelery">Jewelery</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500">Tags (comma separated)</label>
                      <input name="tags" value={formData.tags ?? ''} onChange={handleInputChange} className="w-full border rounded px-2 py-1 text-sm" />
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 pt-4">
                  <button type="submit" className="flex-1 bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition">
                    {formData.id ? 'Update Product' : 'Add Product'}
                  </button>
                  {formData.id && (
                    <button type="button" onClick={resetForm} className="px-4 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition">
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
            <div className="lg:col-span-2">
              <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
                <div className="p-4 border-b bg-gray-50 flex justify-between items-center">
                  <h2 className="text-xl font-bold text-gray-800">Product Inventory</h2>
                  <span className="text-sm text-gray-500">{products.length} Items</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-100 text-sm text-gray-600 uppercase tracking-wider">
                        <th className="p-4 border-b font-medium">Product</th>
                        <th className="p-4 border-b font-medium">Price</th>
                        <th className="p-4 border-b font-medium">Stock</th>
                        <th className="p-4 border-b font-medium">Category</th>
                        <th className="p-4 border-b font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {products.map(product => (
                        <tr key={product.id} className="hover:bg-gray-50 transition">
                          <td className="p-4">
                            <div className="flex items-center">
                              {product.image && <img src={product.image} alt={product.name} className="h-12 w-12 object-cover rounded mr-3 border" />}
                              <div>
                                <div className="font-medium text-gray-900">{product.name}</div>
                                <div className="text-xs text-gray-500 truncate max-w-[200px]">{product.description}</div>
                                <div className="text-xs text-gray-400 mt-1">
                                  {product.variants?.size && <span className="mr-2">Size: {product.variants.size}</span>}
                                  {product.variants?.color && <span>Color: {product.variants.color}</span>}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="p-4 text-gray-700">
                            {product.currency === 'IDR'
                              ? `Rp ${Number(product.price).toLocaleString('id-ID')}`
                              : `$${product.price}`}
                          </td>
                          <td className="p-4">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${product.stock < 10 ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
                              {product.stock} in stock
                            </span>
                          </td>
                          <td className="p-4 text-sm text-gray-600">
                            <div>{product.category}</div>
                            <div className="text-xs text-gray-400">{product.tags}</div>
                          </td>
                          <td className="p-4 text-right space-x-2">
                            <button onClick={() => handleEdit(product)} className="text-blue-600 hover:text-blue-800 text-sm font-medium">Edit</button>
                            <button onClick={() => handleDelete(product.id)} className="text-red-600 hover:text-red-800 text-sm font-medium">Delete</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        );
      case 'orders':
        return (
          <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
            <div className="p-4 border-b bg-gray-50"><h2 className="text-xl font-bold text-gray-800">Customer Orders</h2></div>
            <div className="overflow-x-auto"><table className="w-full text-left border-collapse"><thead><tr className="bg-gray-100 text-sm text-gray-600 uppercase tracking-wider"><th className="p-4 border-b font-medium">Order ID</th><th className="p-4 border-b font-medium">Customer</th><th className="p-4 border-b font-medium">Items</th><th className="p-4 border-b font-medium">Total</th><th className="p-4 border-b font-medium">Status</th><th className="p-4 border-b font-medium">Tracking</th></tr></thead><tbody className="divide-y divide-gray-200">{orders.map(order => (<tr key={order.id} className="hover:bg-gray-50"><td className="p-4 text-sm font-mono text-gray-500">{order.id.slice(0, 8)}...</td><td className="p-4 text-sm">{order.email || 'Guest'}</td><td className="p-4 text-sm">{order.items?.map((item, idx) => (<div key={idx} className="truncate max-w-[200px]">{item.quantity}x {item.name}</div>))}</td><td className="p-4 text-sm font-bold">${order.totalPrice}</td><td className="p-4"><select value={order.status || 'Pending'} onChange={(e) => handleUpdateStatus(order.id, e.target.value)} className={`text-sm border rounded px-2 py-1 ${order.status === 'Completed' ? 'bg-green-50 text-green-700 border-green-200' : order.status === 'Cancelled' || order.status === 'Refunded' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-white'}`}><option value="Pending">Pending</option><option value="Processing">Processing</option><option value="Shipped">Shipped</option><option value="Completed">Completed</option><option value="Cancelled">Cancelled</option><option value="Refunded">Refunded</option></select></td><td className="p-4"><input type="text" value={order.trackingNumber ?? ''} placeholder="Tracking #" className="border rounded px-2 py-1 text-sm w-32 focus:ring-2 focus:ring-blue-500 focus:outline-none" onBlur={(e) => {if (e.target.value !== order.trackingNumber) {handleUpdateTracking(order.id, e.target.value);}}}/></td></tr>))}</tbody></table></div>
          </div>
        );
      case 'customers':
        return (
          <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
            <div className="p-4 border-b bg-gray-50">
              <h2 className="text-xl font-bold text-gray-800">Customer Database</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-100 text-sm text-gray-600 uppercase tracking-wider">
                    <th className="p-4 border-b font-medium">Customer ID</th>
                    <th className="p-4 border-b font-medium">Email</th>
                    <th className="p-4 border-b font-medium">Joined Date</th>
                    <th className="p-4 border-b font-medium">Last Login</th>
                    <th className="p-4 border-b font-medium">Total Orders</th>
                    <th className="p-4 border-b font-medium">Total Spent</th>
                    <th className="p-4 border-b font-medium">Status</th>
                    <th className="p-4 border-b font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {customers.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="p-8 text-center text-gray-500">No customers found.</td>
                    </tr>
                  ) : (
                  customers.map(customer => {
                    const customerOrders = orders.filter(o => o.email === customer.email);
                    const totalSpent = customerOrders.reduce((sum, o) => sum + (parseFloat(o.totalPrice) || 0), 0);
                    return (
                      <tr key={customer.id} className="hover:bg-gray-50">
                        <td className="p-4 text-sm font-mono text-gray-500">{customer.id.slice(0, 8)}...</td>
                        <td className="p-4 text-sm">{customer.email}</td>
                        <td className="p-4 text-sm">{customer.createdAt?.seconds ? new Date(customer.createdAt.seconds * 1000).toLocaleDateString() : 'N/A'}</td>
                        <td className="p-4 text-sm">{customer.lastLogin?.seconds ? new Date(customer.lastLogin.seconds * 1000).toLocaleDateString() : 'N/A'}</td>
                        <td className="p-4 text-sm">{customerOrders.length}</td>
                        <td className="p-4 text-sm font-bold">${totalSpent.toFixed(2)}</td>
                        <td className="p-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${customer.isBlocked ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>{customer.isBlocked ? 'Blocked' : 'Active'}</span>
                        </td>
                        <td className="p-4 text-right">
                          <button onClick={() => handleToggleBlock(customer.id, customer.isBlocked)} className={`text-sm font-medium ${customer.isBlocked ? 'text-green-600 hover:text-green-800' : 'text-red-600 hover:text-red-800'}`}>{customer.isBlocked ? 'Unblock' : 'Block'}</button>
                        </td>
                      </tr>
                    );
                  }))}
                </tbody>
              </table>
            </div>
          </div>
        );
      case 'promotions':
        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white p-6 rounded-lg shadow border border-gray-200 h-fit">
              <h2 className="text-xl font-bold mb-4 text-gray-800">Manage Vouchers</h2>
              <form onSubmit={handleAddVoucher} className="space-y-4 mb-6">
                <div><label className="block text-sm font-medium text-gray-700">Voucher Code</label><input type="text" value={voucherForm.code ?? ''} onChange={(e) => setVoucherForm({ ...voucherForm, code: e.target.value.toUpperCase() })} className="w-full border rounded px-3 py-2 mt-1 uppercase" placeholder="e.g., DISKONTAHUNBARU" required /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-sm font-medium text-gray-700">Discount Value</label><input type="number" value={voucherForm.discount ?? ''} onChange={(e) => setVoucherForm({ ...voucherForm, discount: e.target.value })} className="w-full border rounded px-3 py-2 mt-1" required /></div>
                  <div><label className="block text-sm font-medium text-gray-700">Type</label><select value={voucherForm.type ?? 'fixed'} onChange={(e) => setVoucherForm({ ...voucherForm, type: e.target.value })} className="w-full border rounded px-3 py-2 mt-1"><option value="fixed">Fixed Amount ($)</option><option value="percent">Percentage (%)</option></select></div>
                </div>
                <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition">Create Voucher</button>
              </form>
              <div className="space-y-2">{vouchers.map(voucher => (<div key={voucher.id} className="flex justify-between items-center p-3 bg-gray-50 rounded border"><div><div className="font-bold text-gray-800">{voucher.code}</div><div className="text-sm text-gray-600">{voucher.type === 'fixed' ? `$${voucher.discount} off` : `${voucher.discount}% off`}</div></div><button onClick={() => handleDeleteVoucher(voucher.id)} className="text-red-500 hover:text-red-700 text-sm">Delete</button></div>))}</div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
              <h2 className="text-xl font-bold mb-4 text-gray-800">Flash Sale Management</h2>
              <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
                {products.map(product => (
                  <div key={product.id} className="p-4 border rounded bg-gray-50">
                    <div className="font-medium text-gray-800 mb-2">{product.name} (Reg: ${product.price})</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div><label className="block text-xs text-gray-500 mb-1">Sale Price</label><input type="number" defaultValue={product.salePrice ?? ''} placeholder="Sale Price" className="w-full border rounded px-2 py-1 text-sm" id={`sale-price-${product.id}`} /></div>
                      <div><label className="block text-xs text-gray-500 mb-1">End Time</label><input type="datetime-local" defaultValue={product.saleEndTime ?? ''} className="w-full border rounded px-2 py-1 text-sm" id={`sale-time-${product.id}`} /></div>
                    </div>
                    <button onClick={() => { const price = document.getElementById(`sale-price-${product.id}`).value; const time = document.getElementById(`sale-time-${product.id}`).value; handleUpdateFlashSale(product.id, price, time);}} className="mt-3 w-full bg-green-600 text-white py-1.5 rounded text-sm hover:bg-green-700 transition">Update Sale</button>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow border border-gray-200 col-span-1 lg:col-span-2">
              <h2 className="text-xl font-bold mb-4 text-gray-800">Promo Poster (Scroll Animation)</h2>
              <form onSubmit={handleSavePromoPoster} className="space-y-4">
                <div className="flex items-center space-x-4 mb-4">
                   <input 
                     type="checkbox" 
                     id="posterActive"
                     checked={promoPosterForm.isActive ?? false} 
                     onChange={(e) => setPromoPosterForm({...promoPosterForm, isActive: e.target.checked})}
                     className="w-5 h-5 text-blue-600"
                   />
                   <label htmlFor="posterActive" className="font-medium text-gray-700">Activate Promo Poster</label>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Poster Image (Horizontal)</label>
                    <input type="file" accept="image/*" onChange={handlePromoPosterImageChange} className="w-full mt-1 text-sm text-gray-500" />
                    {promoPosterForm.image && (
                      <div className="mt-2">
                        <img src={promoPosterForm.image} alt="Preview" className="w-full h-auto object-cover rounded border" />
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Link (Optional)</label>
                    <input 
                      type="text" 
                      value={promoPosterForm.link ?? ''} 
                      onChange={(e) => setPromoPosterForm({...promoPosterForm, link: e.target.value})}
                      className="w-full border rounded px-3 py-2 mt-1" 
                      placeholder="/product/123 or https://..."
                    />
                    <p className="text-xs text-gray-500 mt-2">
                      This poster will appear on the Home page between the banner and products. 
                      It will shrink when scrolling down and enlarge when scrolling up.
                    </p>
                    <button type="submit" className="mt-4 w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition">Save Poster Settings</button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        );
      case 'banners':
        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white p-6 rounded-lg shadow border border-gray-200 h-fit">
              <h2 className="text-xl font-bold mb-4 text-gray-800">Add New Banner</h2>
              <form onSubmit={handleAddBanner} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Desktop Banner Image</label>
                  <input type="file" accept="image/*" onChange={handleBannerImageChange} className="w-full mt-1 text-sm text-gray-500" />
                  {bannerForm.image && (
                    <div className="mt-2">
                      <img src={bannerForm.image} alt="Preview" className="w-full h-40 object-cover rounded border" />
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Mobile Banner Image (Optional)</label>
                  <input type="file" accept="image/*" onChange={handleMobileBannerImageChange} className="w-full mt-1 text-sm text-gray-500" />
                  {bannerForm.mobileImage && (
                    <div className="mt-2">
                      <img src={bannerForm.mobileImage} alt="Mobile Preview" className="w-full h-40 object-cover rounded border" />
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Display Target</label>
                  <select
                    value={bannerForm.displayTarget ?? 'all'}
                    onChange={(e) => setBannerForm({...bannerForm, displayTarget: e.target.value})}
                    className="w-full border rounded px-3 py-2 mt-1 bg-white"
                  >
                    <option value="all">All Devices</option>
                    <option value="desktop">Desktop Only</option>
                    <option value="mobile">Mobile Only</option>
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    Control where this banner appears. "All" shows on both.
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Release Time (Optional)</label>
                  <input 
                    type="text" 
                    value={bannerForm.releaseTime ?? ''} 
                    onChange={(e) => setBannerForm({...bannerForm, releaseTime: e.target.value})} 
                    className="w-full border rounded px-3 py-2 mt-1" 
                    placeholder="e.g. 5/01/2026/22:00"
                  />
                  <p className="text-xs text-gray-500 mt-1">Format: DD/MM/YYYY/HH:mm. If set, a countdown timer will appear.</p>
                </div>
                <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition">Add Banner</button>
              </form>
            </div>
            <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
              <h2 className="text-xl font-bold mb-4 text-gray-800">Active Banners</h2>
              <div className="space-y-4">
                {banners.map(banner => (
                  <div key={banner.id} className="border rounded p-4 relative group">
                    <img src={banner.image} alt="Banner" className="w-full h-32 object-cover rounded" />
                    <div className="mt-2 flex justify-between items-center">
                      <span className="text-sm text-gray-600 truncate max-w-[60%]">{banner.link || 'No link'}</span>
                      <span className="text-xs bg-gray-200 px-2 py-1 rounded text-gray-700 capitalize">
                        {banner.displayTarget || 'all'}
                      </span>
                    </div>
                    <button onClick={() => handleDeleteBanner(banner.id)} className="absolute top-2 right-2 bg-red-600 text-white p-1 rounded opacity-0 group-hover:opacity-100 transition">Delete</button>
                  </div>
                ))}
                {banners.length === 0 && <p className="text-gray-500 text-sm">No banners active.</p>}
              </div>
            </div>
          </div>
        );
      case 'reports':
        if (!analytics) return <div className="text-center py-10">Calculating statistics... (Requires at least one order)</div>;
        return (
          <div className="space-y-8">
            {/* Revenue Section */}
            <div>
              <h2 className="text-xl font-bold text-gray-800 mb-4">Revenue Overview</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
                  <h3 className="text-sm font-medium text-gray-500">Total Revenue</h3>
                  <p className="text-3xl font-bold text-gray-900">${analytics.revenue.total.toFixed(2)}</p>
                </div>
                <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
                  <h3 className="text-sm font-medium text-gray-500">This Month</h3>
                  <p className="text-3xl font-bold text-gray-900">${analytics.revenue.monthly.toFixed(2)}</p>
                </div>
                <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
                  <h3 className="text-sm font-medium text-gray-500">This Week</h3>
                  <p className="text-3xl font-bold text-gray-900">${analytics.revenue.weekly.toFixed(2)}</p>
                </div>
                <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
                  <h3 className="text-sm font-medium text-gray-500">Today</h3>
                  <p className="text-3xl font-bold text-gray-900">${analytics.revenue.daily.toFixed(2)}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Best Selling Products */}
              <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
                <h2 className="text-xl font-bold text-gray-800 mb-4">Best Selling Products</h2>
                <ul className="space-y-3">
                  {analytics.bestSellers.map((product, index) => (
                    <li key={index} className="flex justify-between items-center text-sm">
                      <span className="text-gray-700">{index + 1}. {product.name}</span>
                      <span className="font-bold bg-gray-100 px-2 py-1 rounded text-gray-800">{product.quantitySold} sold</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Other Stats */}
              <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
                <h2 className="text-xl font-bold text-gray-800 mb-4">Key Metrics</h2>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-sm font-medium text-gray-500">Total Orders</h3>
                    <p className="text-2xl font-bold text-gray-900">{analytics.stats.totalOrders}</p>
                  </div>
                  <div className="flex justify-between items-center">
                    <h3 className="text-sm font-medium text-gray-500">Customers with Orders</h3>
                    <p className="text-2xl font-bold text-gray-900">{analytics.stats.uniqueCustomers}</p>
                  </div>
                  <div className="flex justify-between items-center">
                    <h3 className="text-sm font-medium text-gray-500">Conversion Rate (Orders/Users)</h3>
                    <p className="text-2xl font-bold text-gray-900">{analytics.stats.conversionRate}%</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      case 'settings':
        return (
          <div className="bg-white p-6 rounded-lg shadow border border-gray-200 max-w-2xl">
            <h2 className="text-xl font-bold mb-6 text-gray-800">Store Settings</h2>
            <form onSubmit={handleSaveSettings} className="space-y-6">
              <div className="flex items-center justify-between p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div>
                  <h3 className="font-medium text-yellow-800">Maintenance Mode</h3>
                  <p className="text-sm text-yellow-600">Enable to prevent users from accessing the store.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={storeSettings.isUnderMaintenance} 
                    onChange={(e) => setStoreSettings({...storeSettings, isUnderMaintenance: e.target.checked})} 
                    className="sr-only peer" 
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-yellow-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-yellow-600"></div>
                </label>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">WhatsApp Number (e.g., 628123456789)</label>
                <input
                  type="text"
                  value={storeSettings.whatsappNumber ?? ''}
                  onChange={(e) => setStoreSettings({...storeSettings, whatsappNumber: e.target.value})}
                  className="w-full border rounded px-3 py-2"
                  placeholder="62..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Default Shipping Cost</label>
                <input
                  type="number"
                  value={storeSettings.defaultShippingCost ?? ''}
                  onChange={(e) => setStoreSettings({...storeSettings, defaultShippingCost: e.target.value})}
                  className="w-full border rounded px-3 py-2"
                  placeholder="e.g., 20000"
                />
              </div>
              <div className="border-t pt-6 space-y-4">
                <h3 className="text-lg font-medium text-gray-800">Shipping Delivery APIs</h3>
                <div>
                   <label className="block text-sm font-medium text-gray-700 mb-1">Shipping API 1</label>
                   <select
                     value={storeSettings.shippingApi1 ?? 'none'}
                     onChange={(e) => setStoreSettings({...storeSettings, shippingApi1: e.target.value})}
                     className="w-full border rounded px-3 py-2 bg-white"
                   >
                     <option value="none">None</option>
                     <option value="rajaongkir">RajaOngkir</option>
                     <option value="binderbyte">BinderByte</option>
                   </select>
                   <input
                     type="text"
                     value={storeSettings.shippingApi1Key ?? ''}
                     onChange={(e) => setStoreSettings({...storeSettings, shippingApi1Key: e.target.value})}
                     className="w-full border rounded px-3 py-2 mt-2"
                     placeholder="API Key for Shipping API 1"
                     disabled={storeSettings.shippingApi1 === 'none'}
                   />
                 </div>
                 <div>
                   <label className="block text-sm font-medium text-gray-700 mb-1">Shipping API 2</label>
                   <select
                     value={storeSettings.shippingApi2 ?? 'none'}
                     onChange={(e) => setStoreSettings({...storeSettings, shippingApi2: e.target.value})}
                     className="w-full border rounded px-3 py-2 bg-white"
                   >
                     <option value="none">None</option>
                     <option value="rajaongkir">RajaOngkir</option>
                     <option value="binderbyte">BinderByte</option>
                   </select>
                   <input
                     type="text"
                     value={storeSettings.shippingApi2Key ?? ''}
                     onChange={(e) => setStoreSettings({...storeSettings, shippingApi2Key: e.target.value})}
                     className="w-full border rounded px-3 py-2 mt-2"
                     placeholder="API Key for Shipping API 2"
                     disabled={storeSettings.shippingApi2 === 'none'}
                   />
                 </div>
              </div>
              <div className="border-t pt-6">
                <h3 className="text-lg font-medium text-gray-800 mb-4">Admin Access Controls</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Allowed Admin Emails (comma separated)</label>
                    <input
                      type="text"
                      value={storeSettings.adminAllowedEmails ?? ''}
                      onChange={(e) => setStoreSettings({ ...storeSettings, adminAllowedEmails: e.target.value })}
                      className="w-full border rounded px-3 py-2"
                      placeholder="admin@example.com, owner@domain.com, team@domain.com"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Allowed Admin IPs (comma separated)</label>
                    <input
                      type="text"
                      value={storeSettings.adminAllowedIps ?? ''}
                      onChange={(e) => setStoreSettings({ ...storeSettings, adminAllowedIps: e.target.value })}
                      className="w-full border rounded px-3 py-2"
                      placeholder="1.2.3.4, 5.6.7.8, 9.10.11.12"
                    />
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Admin Fee</label>
                <input
                  type="number"
                  value={storeSettings.adminFee ?? ''}
                  onChange={(e) => setStoreSettings({...storeSettings, adminFee: e.target.value})}
                  className="w-full border rounded px-3 py-2"
                  placeholder="e.g., 5000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Saweria Static QRIS String</label>
                <input
                  type="text"
                  value={storeSettings.saweriaLink ?? ''}
                  onChange={(e) => setStoreSettings({...storeSettings, saweriaLink: e.target.value})}
                  className="w-full border rounded px-3 py-2"
                  placeholder="Paste the raw static QRIS string here (e.g., 000201...)"
                />
              </div>
              <div className="border-t pt-6">
                 <h3 className="text-lg font-medium text-gray-800 mb-4">API Payment Gateway</h3>
                 <div>
                   <label className="block text-sm font-medium text-gray-700 mb-1">Select Gateway</label>
                   <select
                     value={storeSettings.paymentGateway ?? 'none'}
                     onChange={(e) => setStoreSettings({...storeSettings, paymentGateway: e.target.value})}
                     className="w-full border rounded px-3 py-2 bg-white"
                   >
                     <option value="none">None</option>
                     <option value="midtrans">Midtrans</option>
                     <option value="xendit">Xendit</option>
                   </select>
                 </div>
                 <div className="mt-4">
                   <label className="block text-sm font-medium text-gray-700 mb-1">API Key</label>
                   <input
                     type="text"
                     value={storeSettings.paymentGatewayApiKey ?? ''}
                     onChange={(e) => setStoreSettings({...storeSettings, paymentGatewayApiKey: e.target.value})}
                     className="w-full border rounded px-3 py-2"
                     placeholder="Enter your API key for the selected gateway"
                     disabled={storeSettings.paymentGateway === 'none'}
                   />
                 </div>
              </div>
              <div className="flex items-center gap-4">
                <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 transition disabled:bg-gray-400" disabled={saveStatus === 'Saving...'}>
                  {saveStatus === 'Saving...' ? 'Saving...' : 'Save Settings'}
                </button>
                {saveStatus && saveStatus !== 'Saving...' && (
                  <span className={`text-sm ${saveStatus.startsWith('Error') ? 'text-red-600' : 'text-green-600'}`}>
                    {saveStatus}
                  </span>
                )}
              </div>
            </form>
          </div>
        );
      default:
        return null;
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="bg-white p-8 rounded shadow-md w-96">
          <h2 className="text-2xl font-bold mb-6 text-center text-gray-800">Admin Login</h2>
          <form onSubmit={handleLogin}>
            <div className="mb-4">
              <label className="block text-gray-700 text-sm font-bold mb-2">Email</label>
              <input
                type="email"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="admin@example.com"
              />
            </div>
            <div className="mb-6">
              <label className="block text-gray-700 text-sm font-bold mb-2">Password</label>
              <input
                type="password"
                value={password ?? ''}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <button type="submit" className="w-full bg-blue-600 text-white font-bold py-2 px-4 rounded hover:bg-blue-700 transition">
              Login
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Admin Dashboard</h1>
        <button onClick={handleLogout} className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded transition">Logout</button>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 mb-6 border-b border-gray-200">
        <button
          onClick={() => setActiveTab('products')}
          className={`py-2 px-4 font-medium rounded-t-lg transition-colors ${activeTab === 'products' ? 'bg-white border border-b-0 border-gray-200 text-blue-600' : 'bg-gray-50 text-gray-500 hover:text-gray-700'}`}
        >
          Product Management
        </button>
        <button
          onClick={() => setActiveTab('orders')}
          className={`py-2 px-4 font-medium rounded-t-lg transition-colors ${activeTab === 'orders' ? 'bg-white border border-b-0 border-gray-200 text-blue-600' : 'bg-gray-50 text-gray-500 hover:text-gray-700'}`}
        >
          Order Management
        </button>
        <button
          onClick={() => setActiveTab('customers')}
          className={`py-2 px-4 font-medium rounded-t-lg transition-colors ${activeTab === 'customers' ? 'bg-white border border-b-0 border-gray-200 text-blue-600' : 'bg-gray-50 text-gray-500 hover:text-gray-700'}`}
        >
          Customer Management
        </button>
        <button
          onClick={() => setActiveTab('promotions')}
          className={`py-2 px-4 font-medium rounded-t-lg transition-colors ${activeTab === 'promotions' ? 'bg-white border border-b-0 border-gray-200 text-blue-600' : 'bg-gray-50 text-gray-500 hover:text-gray-700'}`}
        >
          Promotions
        </button>
        <button
          onClick={() => setActiveTab('banners')}
          className={`py-2 px-4 font-medium rounded-t-lg transition-colors ${activeTab === 'banners' ? 'bg-white border border-b-0 border-gray-200 text-blue-600' : 'bg-gray-50 text-gray-500 hover:text-gray-700'}`}
        >
          Banners
        </button>
        <button
          onClick={() => setActiveTab('reports')}
          className={`py-2 px-4 font-medium rounded-t-lg transition-colors ${activeTab === 'reports' ? 'bg-white border border-b-0 border-gray-200 text-blue-600' : 'bg-gray-50 text-gray-500 hover:text-gray-700'}`}
        >
          Reports & Statistics
        </button>
        <button
          onClick={() => setActiveTab('settings')}
          className={`py-2 px-4 font-medium rounded-t-lg transition-colors ${activeTab === 'settings' ? 'bg-white border border-b-0 border-gray-200 text-blue-600' : 'bg-gray-50 text-gray-500 hover:text-gray-700'}`}
        >
          Settings
        </button>
      </div>

      {renderContent()}
    </div>
  );
};

export default Admin;
