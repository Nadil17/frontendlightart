import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI, productsAPI, ordersAPI, getImageUrl, type Product, type Order, type OrderStats } from '../services/api';

type Tab = 'dashboard' | 'products' | 'orders';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<OrderStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  // Add/Edit Product Modal State
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    price: '',
    frame_color: 'black',
    is_custom: false,
    is_active: true,
  });
  const [productImage, setProductImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Order Detail Modal State
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showOrderModal, setShowOrderModal] = useState(false);

  // Check authentication
  useEffect(() => {
    if (!authAPI.isAuthenticated()) {
      navigate('/admin/login');
      return;
    }
    loadData();
  }, [navigate]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [statsRes, productsRes, ordersRes] = await Promise.all([
        ordersAPI.getStats(),
        productsAPI.getAllAdmin(),
        ordersAPI.getAll()
      ]);
      setStats(statsRes);
      setProducts(productsRes.products);
      setOrders(ordersRes.orders);
    } catch (err) {
      if (err instanceof Error && err.message.includes('Token')) {
        authAPI.logout();
        navigate('/admin/login');
      } else {
        setError(err instanceof Error ? err.message : 'Failed to load data');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    authAPI.logout();
    navigate('/admin/login');
  };

  const handleToggleProduct = async (id: number) => {
    try {
      await productsAPI.toggle(id);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to toggle product');
    }
  };

  const handleDeleteProduct = async (id: number) => {
    if (!confirm('Are you sure you want to delete this product?')) return;
    try {
      await productsAPI.delete(id);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete product');
    }
  };

  const handleUpdateOrderStatus = async (id: number, status: string) => {
    try {
      await ordersAPI.updateStatus(id, status);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update order');
    }
  };

  // Product Modal Functions
  const openAddProductModal = () => {
    setEditingProduct(null);
    setProductForm({
      name: '',
      description: '',
      price: '',
      frame_color: 'black',
      is_custom: false,
      is_active: true,
    });
    setProductImage(null);
    setImagePreview(null);
    setShowProductModal(true);
  };

  const openEditProductModal = (product: Product) => {
    setEditingProduct(product);
    setProductForm({
      name: product.name,
      description: product.description || '',
      price: String(product.price),
      frame_color: product.frame_color,
      is_custom: product.is_custom,
      is_active: product.is_active,
    });
    setProductImage(null);
    setImagePreview(product.image_url ? getImageUrl(product.image_url) : null);
    setShowProductModal(true);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setProductImage(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('name', productForm.name);
      formData.append('description', productForm.description);
      formData.append('price', productForm.price);
      formData.append('frame_color', productForm.frame_color);
      formData.append('is_custom', String(productForm.is_custom));
      formData.append('is_active', String(productForm.is_active));
      
      if (productImage) {
        formData.append('image', productImage);
      }

      if (editingProduct) {
        await productsAPI.update(editingProduct.id, formData);
      } else {
        await productsAPI.create(formData);
      }

      setShowProductModal(false);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product');
    } finally {
      setIsSaving(false);
    }
  };

  const openOrderDetail = (order: Order) => {
    setSelectedOrder(order);
    setShowOrderModal(true);
  };

  const downloadOrderPDF = async (order: Order) => {
    // Create a simple PDF-like document using canvas and print
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Please allow popups to download PDF');
      return;
    }

    const originalImg = order.custom_image_url ? getImageUrl(order.custom_image_url) : '';
    const processedImg = order.processed_image_url ? getImageUrl(order.processed_image_url) : '';

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Order #${order.id} - LightArts</title>
        <style>
          @page {
            size: A4;
            margin: 0.5in;
          }
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          body { 
            font-family: Arial, sans-serif; 
          }
          .page {
            width: 100%;
            height: 100vh;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            page-break-after: always;
          }
          .page:last-child {
            page-break-after: auto;
          }
          .image-container {
            width: 7.28in;
            height: 7.28in;
            display: flex;
            justify-content: center;
            align-items: center;
            border: 1px solid #ddd;
            background: #fff;
          }
          .image-container img {
            max-width: 100%;
            max-height: 100%;
            width: 7.28in;
            height: 7.28in;
            object-fit: contain;
          }
          .image-label {
            text-align: center;
            margin-top: 15px;
            font-size: 14px;
            font-weight: bold;
            color: #333;
          }
          .order-info {
            text-align: center;
            margin-bottom: 20px;
            font-size: 12px;
            color: #666;
          }
          .no-print { 
            position: fixed;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            z-index: 100;
          }
          @media print { 
            .no-print { display: none; }
            .page {
              height: auto;
              min-height: 100vh;
              padding: 0.5in 0;
            }
          }
          @media screen {
            body {
              background: #f0f0f0;
              padding: 20px;
            }
            .page {
              background: white;
              margin-bottom: 20px;
              box-shadow: 0 2px 10px rgba(0,0,0,0.1);
              height: auto;
              padding: 40px;
            }
          }
        </style>
      </head>
      <body>
        ${originalImg ? `
        <div class="page">
          <div class="order-info">Order #${order.id} | ${order.customer_name} | ${new Date(order.created_at).toLocaleDateString()}</div>
          <div class="image-container">
            <img src="${originalImg}" alt="Original" />
          </div>
          <p class="image-label">Original Image</p>
        </div>
        ` : ''}
        
        ${processedImg ? `
        <div class="page">
          <div class="order-info">Order #${order.id} | ${order.customer_name} | ${new Date(order.created_at).toLocaleDateString()}</div>
          <div class="image-container">
            <img src="${processedImg}" alt="Processed" />
          </div>
          <p class="image-label">${order.processing_type === 'pencil_sketch' ? 'Pencil Sketch' : 'Background Removed'}</p>
        </div>
        ` : ''}

        <div class="no-print">
          <button onclick="window.print()" style="padding: 12px 40px; font-size: 16px; cursor: pointer; background: #000; color: #fff; border: none; border-radius: 25px;">
            Print / Save as PDF
          </button>
        </div>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Download PDF for all pending orders
  const downloadPendingOrdersPDF = () => {
    const pendingOrders = orders.filter(order => order.status === 'pending');
    
    if (pendingOrders.length === 0) {
      alert('No pending orders found');
      return;
    }

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Please allow popups to download PDF');
      return;
    }

    // Generate pages for all pending orders
    let pagesHTML = '';
    pendingOrders.forEach((order) => {
      const originalImg = order.custom_image_url ? getImageUrl(order.custom_image_url) : '';
      const processedImg = order.processed_image_url ? getImageUrl(order.processed_image_url) : '';

      if (originalImg) {
        pagesHTML += `
          <div class="page">
            <div class="order-info">Order #${order.id} | ${order.customer_name} | ${new Date(order.created_at).toLocaleDateString()}</div>
            <div class="image-container">
              <img src="${originalImg}" alt="Original" />
            </div>
            <p class="image-label">Original Image</p>
          </div>
        `;
      }
      
      if (processedImg) {
        pagesHTML += `
          <div class="page">
            <div class="order-info">Order #${order.id} | ${order.customer_name} | ${new Date(order.created_at).toLocaleDateString()}</div>
            <div class="image-container">
              <img src="${processedImg}" alt="Processed" />
            </div>
            <p class="image-label">${order.processing_type === 'pencil_sketch' ? 'Pencil Sketch' : 'Background Removed'}</p>
          </div>
        `;
      }
    });

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Pending Orders - LightArts (${pendingOrders.length} orders)</title>
        <style>
          @page {
            size: A4;
            margin: 0.5in;
          }
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          body { 
            font-family: Arial, sans-serif; 
          }
          .page {
            width: 100%;
            height: 100vh;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            page-break-after: always;
          }
          .page:last-child {
            page-break-after: auto;
          }
          .image-container {
            width: 7.28in;
            height: 7.28in;
            display: flex;
            justify-content: center;
            align-items: center;
            border: 1px solid #ddd;
            background: #fff;
          }
          .image-container img {
            max-width: 100%;
            max-height: 100%;
            width: 7.28in;
            height: 7.28in;
            object-fit: contain;
          }
          .image-label {
            text-align: center;
            margin-top: 15px;
            font-size: 14px;
            font-weight: bold;
            color: #333;
          }
          .order-info {
            text-align: center;
            margin-bottom: 20px;
            font-size: 12px;
            color: #666;
          }
          .no-print { 
            position: fixed;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            z-index: 100;
          }
          .summary {
            text-align: center;
            margin-bottom: 10px;
            font-size: 11px;
            color: #999;
          }
          @media print { 
            .no-print { display: none; }
            .page {
              height: auto;
              min-height: 100vh;
              padding: 0.5in 0;
            }
          }
          @media screen {
            body {
              background: #f0f0f0;
              padding: 20px;
            }
            .page {
              background: white;
              margin-bottom: 20px;
              box-shadow: 0 2px 10px rgba(0,0,0,0.1);
              height: auto;
              padding: 40px;
            }
          }
        </style>
      </head>
      <body>
        ${pagesHTML}
        <div class="no-print">
          <p class="summary">${pendingOrders.length} pending orders</p>
          <button onclick="window.print()" style="padding: 12px 40px; font-size: 16px; cursor: pointer; background: #000; color: #fff; border: none; border-radius: 25px;">
            Print / Save as PDF
          </button>
        </div>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f5f5f7] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-gray-200 border-t-black rounded-full animate-spin mx-auto mb-4" />
          <p className="text-[#86868b]">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f5f7]">
      {/* Header */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-8">
              <h1 className="text-xl font-semibold">LightArts Admin</h1>
              <div className="flex gap-1">
                {(['dashboard', 'products', 'orders'] as Tab[]).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
                      activeTab === tab
                        ? 'bg-gray-100 text-black'
                        : 'text-[#86868b] hover:text-black'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Link to="/" className="text-sm text-[#86868b] hover:text-black transition-colors">
                View Site
              </Link>
              <button
                onClick={handleLogout}
                className="text-sm text-red-500 hover:text-red-600 font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {error && (
          <div className="bg-red-50 text-red-600 px-4 py-3 rounded-xl mb-6">
            {error}
            <button onClick={() => setError(null)} className="float-right font-bold">×</button>
          </div>
        )}

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && stats && (
          <div>
            <h2 className="text-2xl font-semibold mb-6">Dashboard</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <StatCard title="Total Orders" value={stats.total_orders} />
              <StatCard title="Pending" value={stats.pending_orders} color="yellow" />
              <StatCard title="Processing" value={stats.processing_orders} color="blue" />
              <StatCard title="Completed" value={stats.completed_orders} color="green" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl p-6">
                <h3 className="font-semibold mb-4">Revenue</h3>
                <p className="text-3xl font-bold">Rs {stats.total_revenue.toLocaleString()}</p>
              </div>
              <div className="bg-white rounded-2xl p-6">
                <h3 className="font-semibold mb-4">Custom Orders</h3>
                <p className="text-3xl font-bold">{stats.custom_orders}</p>
              </div>
            </div>

            {/* Recent Orders */}
            <div className="mt-8">
              <h3 className="text-xl font-semibold mb-4">Recent Orders</h3>
              <div className="bg-white rounded-2xl overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left px-6 py-3 text-sm font-medium text-[#86868b]">Order ID</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-[#86868b]">Customer</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-[#86868b]">Type</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-[#86868b]">Total</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-[#86868b]">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.slice(0, 5).map((order) => (
                      <tr key={order.id} className="border-t border-gray-100">
                        <td className="px-6 py-4">#{order.id}</td>
                        <td className="px-6 py-4">{order.customer_name}</td>
                        <td className="px-6 py-4">
                          {order.is_custom_order ? (
                            <span className="text-purple-600 text-sm">Custom</span>
                          ) : (
                            <span className="text-gray-600 text-sm">Product</span>
                          )}
                        </td>
                        <td className="px-6 py-4">Rs {order.total_price}</td>
                        <td className="px-6 py-4">
                          <StatusBadge status={order.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Products Tab */}
        {activeTab === 'products' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-semibold">Products</h2>
              <button 
                onClick={openAddProductModal}
                className="bg-black text-white px-6 py-2 rounded-full text-sm font-medium hover:bg-gray-800 transition-colors"
              >
                + Add Product
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((product) => (
                <div key={product.id} className={`bg-white rounded-2xl overflow-hidden ${!product.is_active ? 'opacity-60' : ''}`}>
                  <div className="aspect-video bg-gray-100 relative">
                    {product.image_url ? (
                      <img 
                        src={getImageUrl(product.image_url)} 
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#86868b]">
                        No Image
                      </div>
                    )}
                    {product.is_custom && (
                      <span className="absolute top-3 left-3 bg-purple-500 text-white text-xs px-2 py-1 rounded-full">
                        Custom
                      </span>
                    )}
                    <button
                      onClick={() => openEditProductModal(product)}
                      className="absolute top-3 right-3 bg-white/90 hover:bg-white text-gray-700 p-2 rounded-full shadow transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                      </svg>
                    </button>
                  </div>
                  <div className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-semibold">{product.name}</h3>
                      <span className="font-medium">Rs {product.price}</span>
                    </div>
                    <p className="text-sm text-[#86868b] mb-4 line-clamp-2">{product.description}</p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleToggleProduct(product.id)}
                        className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                          product.is_active
                            ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                            : 'bg-green-100 text-green-700 hover:bg-green-200'
                        }`}
                      >
                        {product.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(product.id)}
                        className="px-4 py-2 rounded-lg text-sm font-medium bg-red-100 text-red-700 hover:bg-red-200 transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-semibold">Orders</h2>
              <button
                onClick={downloadPendingOrdersPDF}
                className="flex items-center gap-2 bg-black text-white px-4 py-2 rounded-full hover:bg-gray-800 transition-colors text-sm"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Export Pending Orders PDF
              </button>
            </div>

            <div className="bg-white rounded-2xl overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left px-6 py-3 text-sm font-medium text-[#86868b]">Order</th>
                    <th className="text-left px-6 py-3 text-sm font-medium text-[#86868b]">Customer</th>
                    <th className="text-left px-6 py-3 text-sm font-medium text-[#86868b]">Phone</th>
                    <th className="text-left px-6 py-3 text-sm font-medium text-[#86868b]">Type</th>
                    <th className="text-left px-6 py-3 text-sm font-medium text-[#86868b]">Total</th>
                    <th className="text-left px-6 py-3 text-sm font-medium text-[#86868b]">Status</th>
                    <th className="text-left px-6 py-3 text-sm font-medium text-[#86868b]">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id} className="border-t border-gray-100">
                      <td className="px-6 py-4">
                        <div>
                          <span className="font-medium">#{order.id}</span>
                          <p className="text-xs text-[#86868b]">
                            {new Date(order.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-medium">{order.customer_name}</p>
                          <p className="text-xs text-[#86868b]">{order.customer_address.slice(0, 30)}...</p>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm">{order.customer_phone}</td>
                      <td className="px-6 py-4">
                        {order.is_custom_order ? (
                          <div>
                            <span className="text-purple-600 text-sm font-medium">Custom</span>
                            <p className="text-xs text-[#86868b] capitalize">{order.processing_type?.replace('_', ' ')}</p>
                          </div>
                        ) : (
                          <span className="text-gray-600 text-sm">{order.product?.name || 'Product'}</span>
                        )}
                      </td>
                      <td className="px-6 py-4 font-medium">Rs {order.total_price}</td>
                      <td className="px-6 py-4">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <select
                            value={order.status}
                            onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)}
                            className="text-sm border border-gray-200 rounded-lg px-2 py-1"
                          >
                            <option value="pending">Pending</option>
                            <option value="processing">Processing</option>
                            <option value="shipped">Shipped</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                          <button
                            onClick={() => openOrderDetail(order)}
                            className="text-blue-600 hover:text-blue-800 p-1"
                            title="View Details"
                          >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              
              {orders.length === 0 && (
                <div className="text-center py-12 text-[#86868b]">
                  No orders yet
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Product Modal */}
      {showProductModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold">
                  {editingProduct ? 'Edit Product' : 'Add New Product'}
                </h2>
                <button 
                  onClick={() => setShowProductModal(false)}
                  className="text-gray-400 hover:text-gray-600 text-2xl"
                >
                  ×
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-4">
              {/* Image Upload */}
              <div>
                <label className="block text-sm font-medium mb-2">Product Image</label>
                <div 
                  className="border-2 border-dashed border-gray-300 rounded-xl p-4 text-center cursor-pointer hover:border-gray-400 transition-colors"
                  onClick={() => fileInputRef.current?.click()}
                >
                  {imagePreview ? (
                    <img src={imagePreview} alt="Preview" className="max-h-40 mx-auto rounded-lg" />
                  ) : (
                    <div className="py-8">
                      <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-2">
                        <svg className="w-6 h-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <p className="text-sm text-[#86868b]">Click to upload image</p>
                    </div>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </div>
              </div>

              {/* Name */}
              <div>
                <label className="block text-sm font-medium mb-2">Product Name *</label>
                <input
                  type="text"
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  required
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-black focus:ring-0 outline-none transition-colors"
                  placeholder="Classic Black Frame"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium mb-2">Description</label>
                <textarea
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-black focus:ring-0 outline-none transition-colors resize-none"
                  placeholder="A beautiful premium frame..."
                />
              </div>

              {/* Price */}
              <div>
                <label className="block text-sm font-medium mb-2">Price (Rs) *</label>
                <input
                  type="number"
                  value={productForm.price}
                  onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                  required
                  min="0"
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-black focus:ring-0 outline-none transition-colors"
                  placeholder="4000"
                />
              </div>

              {/* Frame Color */}
              <div>
                <label className="block text-sm font-medium mb-2">Frame Color</label>
                <div className="flex gap-3">
                  {[
                    { id: 'black', name: 'Black', hex: '#1a1a1a' },
                    { id: 'white', name: 'White', hex: '#ffffff' },
                    { id: 'wood', name: 'Wood', hex: '#8B5A2B' },
                    { id: 'gold', name: 'Gold', hex: '#d4af37' },
                  ].map((color) => (
                    <button
                      key={color.id}
                      type="button"
                      className={`w-10 h-10 rounded-full border-4 transition-all ${
                        productForm.frame_color === color.id ? 'border-blue-500 scale-110' : 'border-gray-200'
                      }`}
                      style={{ backgroundColor: color.hex }}
                      onClick={() => setProductForm({ ...productForm, frame_color: color.id })}
                      title={color.name}
                    />
                  ))}
                </div>
              </div>

              {/* Options */}
              <div className="flex gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.is_custom}
                    onChange={(e) => setProductForm({ ...productForm, is_custom: e.target.checked })}
                    className="w-4 h-4 rounded border-gray-300"
                  />
                  <span className="text-sm">Custom Frame Option</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.is_active}
                    onChange={(e) => setProductForm({ ...productForm, is_active: e.target.checked })}
                    className="w-4 h-4 rounded border-gray-300"
                  />
                  <span className="text-sm">Active (visible in store)</span>
                </label>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowProductModal(false)}
                  className="flex-1 py-3 rounded-full border border-gray-300 font-medium hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 py-3 rounded-full bg-black text-white font-medium hover:bg-gray-800 transition-colors disabled:opacity-50"
                >
                  {isSaving ? 'Saving...' : editingProduct ? 'Update Product' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      {showOrderModal && selectedOrder && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold">
                  Order #{selectedOrder.id}
                </h2>
                <button 
                  onClick={() => setShowOrderModal(false)}
                  className="text-gray-400 hover:text-gray-600 text-2xl"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="p-6">
              {/* Customer Info */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <p className="text-sm text-[#86868b]">Customer</p>
                  <p className="font-medium">{selectedOrder.customer_name}</p>
                </div>
                <div>
                  <p className="text-sm text-[#86868b]">Phone</p>
                  <p className="font-medium">{selectedOrder.customer_phone}</p>
                </div>
                <div>
                  <p className="text-sm text-[#86868b]">Email</p>
                  <p className="font-medium">{selectedOrder.customer_email || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-[#86868b]">Order Date</p>
                  <p className="font-medium">{new Date(selectedOrder.created_at).toLocaleString()}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-sm text-[#86868b]">Address</p>
                  <p className="font-medium">{selectedOrder.customer_address}</p>
                </div>
              </div>

              {/* Order Info */}
              <div className="bg-gray-50 rounded-2xl p-4 mb-6">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-[#86868b]">Type</p>
                    <p className="font-medium">
                      {selectedOrder.is_custom_order ? 'Custom Order' : 'Standard'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-[#86868b]">Processing</p>
                    <p className="font-medium capitalize">
                      {selectedOrder.processing_type?.replace('_', ' ') || 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-[#86868b]">Frame Color</p>
                    <p className="font-medium capitalize">{selectedOrder.frame_color}</p>
                  </div>
                  <div>
                    <p className="text-sm text-[#86868b]">Total</p>
                    <p className="font-bold text-lg">Rs {selectedOrder.total_price}</p>
                  </div>
                  <div>
                    <p className="text-sm text-[#86868b]">Status</p>
                    <select
                      value={selectedOrder.status}
                      onChange={(e) => {
                        handleUpdateOrderStatus(selectedOrder.id, e.target.value);
                        setSelectedOrder({ ...selectedOrder, status: e.target.value as Order['status'] });
                      }}
                      className="mt-1 text-sm border border-gray-200 rounded-lg px-3 py-2 w-full"
                    >
                      <option value="pending">Pending</option>
                      <option value="processing">Processing</option>
                      <option value="shipped">Shipped</option>
                      <option value="delivered">Delivered</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Images (Custom Orders Only) */}
              {selectedOrder.is_custom_order && (
                <div className="mb-6">
                  <h3 className="font-semibold mb-4">Order Images</h3>
                  <div className="grid grid-cols-2 gap-6">
                    {/* Original Image */}
                    <div className="text-center">
                      <p className="text-sm text-[#86868b] mb-2">Original Image</p>
                      {selectedOrder.custom_image_url ? (
                        <a 
                          href={getImageUrl(selectedOrder.custom_image_url)} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="block"
                        >
                          <img 
                            src={getImageUrl(selectedOrder.custom_image_url)} 
                            alt="Original" 
                            className="max-h-64 mx-auto rounded-lg border border-gray-200 hover:shadow-lg transition-shadow cursor-pointer"
                          />
                        </a>
                      ) : (
                        <div className="h-48 bg-gray-100 rounded-lg flex items-center justify-center text-[#86868b]">
                          No image
                        </div>
                      )}
                    </div>

                    {/* Processed Image */}
                    <div className="text-center">
                      <p className="text-sm text-[#86868b] mb-2">
                        {selectedOrder.processing_type === 'pencil_sketch' ? 'Pencil Sketch' : 'Background Removed'}
                      </p>
                      {selectedOrder.processed_image_url ? (
                        <a 
                          href={getImageUrl(selectedOrder.processed_image_url)} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="block"
                        >
                          <img 
                            src={getImageUrl(selectedOrder.processed_image_url)} 
                            alt="Processed" 
                            className="max-h-64 mx-auto rounded-lg border border-gray-200 hover:shadow-lg transition-shadow cursor-pointer"
                          />
                        </a>
                      ) : (
                        <div className="h-48 bg-gray-100 rounded-lg flex items-center justify-center text-[#86868b]">
                          Not processed yet
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Notes */}
              {selectedOrder.notes && (
                <div className="mb-6">
                  <h3 className="font-semibold mb-2">Notes</h3>
                  <p className="text-sm text-[#86868b] bg-gray-50 p-3 rounded-lg">{selectedOrder.notes}</p>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-4 border-t border-gray-100">
                <button
                  onClick={() => setShowOrderModal(false)}
                  className="flex-1 py-3 rounded-full border border-gray-300 font-medium hover:bg-gray-50 transition-colors"
                >
                  Close
                </button>
                <button
                  onClick={() => downloadOrderPDF(selectedOrder)}
                  className="flex-1 py-3 rounded-full bg-black text-white font-medium hover:bg-gray-800 transition-colors flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Download PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Helper Components
function StatCard({ title, value, color = 'default' }: { title: string; value: number; color?: string }) {
  const colorClasses = {
    default: 'bg-white',
    yellow: 'bg-yellow-50',
    blue: 'bg-blue-50',
    green: 'bg-green-50',
  };

  return (
    <div className={`${colorClasses[color as keyof typeof colorClasses]} rounded-2xl p-6`}>
      <p className="text-[#86868b] text-sm mb-1">{title}</p>
      <p className="text-3xl font-bold">{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const statusStyles: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-700',
    processing: 'bg-blue-100 text-blue-700',
    shipped: 'bg-purple-100 text-purple-700',
    delivered: 'bg-green-100 text-green-700',
    cancelled: 'bg-red-100 text-red-700',
  };

  return (
    <span className={`text-xs font-medium px-2 py-1 rounded-full capitalize ${statusStyles[status] || 'bg-gray-100'}`}>
      {status}
    </span>
  );
}
