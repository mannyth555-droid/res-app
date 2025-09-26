import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useApp } from '../contexts/AppContext.jsx';
import { supabase } from '../supabaseClient.js';
import Clock from '../components/Clock.jsx';
import { ItemWithOptionsModal, PaymentModal } from './KioskView.jsx';

// --- Sub-component for taking new orders (Kitchen POS) ---
// RE-STYLED: ปรับ Style ทั้งหมดให้เหมือน KioskView
const NewOrderView = ({ onOrderPlaced }) => {
    const { menu, loading } = useApp();
    const [cart, setCart] = useState([]);
    const [selectedItem, setSelectedItem] = useState(null);
    const [activeCategory, setActiveCategory] = useState('ทั้งหมด');
    const [isPaymentModalOpen, setPaymentModalOpen] = useState(false);

    const menuByCategory = useMemo(() => menu.reduce((acc, item) => {
        const category = item.category || 'อื่นๆ';
        if (!acc[category]) acc[category] = [];
        acc[category].push(item);
        return acc;
    }, {}), [menu]);
    
    const categories = useMemo(() => ['ทั้งหมด', ...Object.keys(menuByCategory)], [menuByCategory]);
    const total = useMemo(() => cart.reduce((sum, item) => sum + (item.finalPrice * item.quantity), 0), [cart]);

    const addToCart = (cartItem) => {
        setCart(prevCart => [...prevCart, cartItem]);
        setSelectedItem(null);
    };
    
    const handleCartQuantityChange = (cartItemId, change) => {
        setCart(currentCart => currentCart.map(item => 
            item.cartItemId === cartItemId ? { ...item, quantity: Math.max(0, item.quantity + change) } : item
        ).filter(item => item.quantity > 0));
    };
    
    const handleItemClick = (item) => {
        if (!item.is_available) return;
        if (item.options && item.options.length > 0) {
            setSelectedItem(item);
        } else {
            const existInCart = cart.find(i => i.id === item.id && (!i.selectedOptions || i.selectedOptions.length === 0));
            if (existInCart) {
                handleCartQuantityChange(existInCart.cartItemId, 1);
            } else {
                addToCart({ ...item, quantity: 1, selectedOptions: [], finalPrice: item.price, cartItemId: Date.now() });
            }
        }
    };

    const handleConfirmOrder = async (paymentData) => {
        const orderPayload = {
            items: cart,
            total_price: total,
            status: 'pending',
            source: 'kitchen',
            ...paymentData
        };
        const { error } = await supabase.from('orders').insert([orderPayload]);
        if(error) {
            alert("เกิดข้อผิดพลาดในการสร้างออร์เดอร์: " + error.message);
        } else {
            onOrderPlaced();
            setCart([]);
            setPaymentModalOpen(false);
        }
    };

    return (
        <div className="flex h-[calc(100vh-150px)] bg-gray-100 font-sans text-gray-800 rounded-lg">
            {selectedItem && <ItemWithOptionsModal item={selectedItem} onAddToCart={addToCart} onClose={() => setSelectedItem(null)} />}
            {isPaymentModalOpen && <PaymentModal total={total} onClose={() => setPaymentModalOpen(false)} onConfirm={handleConfirmOrder} />}

            {/* Left Column: Menu */}
            <div className="w-3/5 p-6 flex flex-col h-full">
                <div className="mb-4 flex-shrink-0">
                    <div className="flex flex-wrap gap-3">
                        {categories.map(category => (
                            <button key={category} onClick={() => setActiveCategory(category)}
                                className={`px-5 py-2 rounded-full font-semibold text-sm transition-all duration-300 shadow-sm ${
                                    activeCategory === category
                                        ? 'bg-blue-600 text-white shadow-lg'
                                        : 'bg-white text-gray-700 hover:bg-gray-200'
                                }`}>
                                {category}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="overflow-y-auto flex-grow">
                     {loading ? <p className="text-center mt-10">กำลังโหลดเมนู...</p> : 
                        Object.entries(menuByCategory)
                            .filter(([category]) => activeCategory === 'ทั้งหมด' || category === activeCategory)
                            .map(([category, items]) => (
                            <div key={category} className="mb-8">
                                {activeCategory === 'ทั้งหมด' && <h2 className="text-3xl font-bold mb-4 text-gray-800 capitalize">{category}</h2>}
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {items.map(item => (
                                        <div key={item.id} className={`bg-white rounded-lg shadow-md relative ${item.is_available ? 'cursor-pointer transform hover:scale-105 transition-transform' : 'opacity-50'}`} onClick={() => handleItemClick(item)}>
                                            {!item.is_available && (
                                                <div className="absolute inset-0 bg-black bg-opacity-60 flex items-center justify-center rounded-lg z-10">
                                                    <span className="text-white text-2xl font-bold">หมด</span>
                                                </div>
                                            )}
                                            <img src={item.image_url} onError={(e) => { e.target.onerror = null; e.target.src='https://placehold.co/300x200/cccccc/ffffff?text=Image+Not+Found'; }} alt={item.name} className="w-full h-40 object-cover rounded-t-lg"/>
                                            <div className="p-4">
                                                <h3 className="text-xl font-semibold">{item.name}</h3>
                                                <p className="text-gray-600 mt-1">{item.price} บาท</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                </div>
            </div>
            
            {/* Right Column: Cart */}
            <div className="w-2/5 bg-white p-6 shadow-lg flex flex-col rounded-r-lg">
                <h2 className="text-3xl font-bold mb-4 border-b pb-4">รายการสั่งซื้อ</h2>
                <div className="flex-grow overflow-y-auto">
                    {cart.length === 0 
                        ? <p className="text-gray-500 text-center mt-10">ตะกร้าของคุณว่าง</p> 
                        : cart.map(item => (
                            <div key={item.cartItemId} className="mb-3 pb-3 border-b last:border-b-0">
                                <div className="flex justify-between items-start mb-1">
                                    <div>
                                        <p className="font-semibold">{item.name}</p>
                                         {item.selectedOptions && item.selectedOptions.length > 0 && (
                                            <p className="text-sm text-gray-500">
                                                ({item.selectedOptions.map(opt => `${opt.name} x${opt.quantity}`).join(', ')})
                                            </p>
                                        )}
                                        <p className="text-gray-600 font-medium">฿{item.finalPrice}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button onClick={() => handleCartQuantityChange(item.cartItemId, -1)} className="w-7 h-7 bg-gray-200 rounded-full font-bold text-base">-</button>
                                        <span className="text-base font-bold w-6 text-center">{item.quantity}</span>
                                        <button onClick={() => handleCartQuantityChange(item.cartItemId, 1)} className="w-7 h-7 bg-gray-200 rounded-full font-bold text-base">+</button>
                                    </div>
                                </div>
                            </div>
                        ))
                    }
                </div>
                <div className="border-t pt-6">
                    <div className="text-2xl font-bold mb-6 flex justify-between">
                        <span>ยอดรวม:</span>
                        <span>฿{total}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                         <button onClick={() => setCart([])} disabled={cart.length === 0} className="w-full bg-red-500 text-white py-3 rounded-lg text-lg font-semibold hover:bg-red-600 disabled:bg-gray-400">
                            ยกเลิก
                        </button>
                        <button onClick={() => setPaymentModalOpen(true)} disabled={cart.length === 0} className="w-full bg-green-500 text-white py-3 rounded-lg text-lg font-semibold hover:bg-green-600 disabled:bg-gray-400">
                            ชำระเงิน
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};


// --- Sub-component for managing payments ---
const PaymentView = ({ orders, onUpdate }) => {
    const ordersToPay = orders.filter(o => o.payment_status === 'unpaid');

    const handleConfirmPayment = async (orderId) => {
        const { error } = await supabase
            .from('orders')
            .update({ payment_status: 'paid', paid_at: new Date().toISOString() })
            .eq('id', orderId);
        if (error) alert("Error confirming payment: " + error.message);
        else {
             alert(`ยืนยันการชำระเงิน (Order #${orderId}) และพิมพ์ใบเสร็จ...`);
             onUpdate();
        }
    };

    return (
        <div className="bg-gray-900 rounded-lg p-4">
            <h3 className="text-xl font-bold mb-4 text-white">รายการรอชำระ</h3>
            <div className="space-y-3">
                {ordersToPay.length > 0 ? ordersToPay.map(order => (
                    <div key={order.id} className="flex flex-wrap justify-between items-center p-3 bg-gray-700 rounded-md">
                        <div>
                            <p className="font-bold">Order #{order.id}</p>
                            <p className="text-sm text-gray-400">วิธีชำระ: {order.payment_method}</p>
                        </div>
                        <div className="font-semibold text-lg">฿{order.total_price}</div>
                        <div className="flex gap-2">
                             <button onClick={() => handleConfirmPayment(order.id)} className="bg-green-500 px-4 py-2 rounded-md text-sm">ยืนยันชำระเงิน</button>
                        </div>
                    </div>
                )) : <p className="text-gray-400">ไม่มีรายการที่ต้องชำระเงิน</p>}
            </div>
        </div>
    );
};


// --- Sub-component for managing active orders ---
const OrderManagementView = ({ orders, onUpdate }) => {
    const activeOrders = orders.filter(o => o.status !== 'completed' && o.status !== 'cancelled').sort((a,b) => new Date(a.created_at) - new Date(b.created_at));

    const updateStatus = async (orderId, newStatus) => {
        const { error } = await supabase.from('orders').update({ status: newStatus }).eq('id', orderId);
        if (error) alert("Error updating status: " + error.message);
        else onUpdate();
    };

    const getStatusButton = (order) => {
        switch (order.status) {
            case 'pending': return <button onClick={() => updateStatus(order.id, 'preparing')} className="w-full bg-blue-500 py-2 rounded">รับออร์เดอร์</button>;
            case 'preparing': return <button onClick={() => updateStatus(order.id, 'ready')} className="w-full bg-yellow-500 py-2 rounded text-black">พร้อมเสิร์ฟ</button>;
            case 'ready': return <button onClick={() => updateStatus(order.id, 'completed')} className="w-full bg-green-500 py-2 rounded">เสิร์ฟแล้ว</button>;
            default: return null;
        }
    };

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {activeOrders.length > 0 ? activeOrders.map((order) => (
                <div key={order.id} className="bg-gray-700 rounded-lg shadow-xl p-4 flex flex-col">
                    <div className="flex justify-between items-center mb-2">
                        <h3 className="text-lg font-bold">Order #{order.id}</h3>
                        <span className={`px-2 py-1 text-xs rounded-full ${order.payment_status === 'paid' ? 'bg-green-500' : 'bg-yellow-500 text-black'}`}>{order.payment_status}</span>
                    </div>
                    <div className="text-xs text-gray-400 mb-3">{new Date(order.created_at).toLocaleTimeString('th-TH')}</div>
                    <div className="border-t border-gray-600 pt-2 text-sm space-y-1 flex-grow">
                        {order.items.map((item, index) => <div key={index} className="flex justify-between"><span>{item.name}</span><span>x{item.quantity}</span></div>)}
                    </div>
                    <div className="mt-4 pt-2 border-t border-gray-600">
                        {getStatusButton(order)}
                    </div>
                </div>
            )) : <p className="text-gray-400 col-span-4 text-center">ไม่มีออร์เดอร์ปัจจุบัน</p>}
        </div>
    );
};

// --- Sub-component for managing stock (menu availability) ---
const KitchenStockManagementView = () => {
    const { menu, toggleMenuItemAvailability } = useApp();
    return (
        <div className="bg-gray-900 rounded-lg p-4">
            <h2 className="text-2xl font-bold mb-4 text-white">จัดการสถานะเมนู</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {menu.map(item => (
                    <div key={item.id} className="bg-gray-700 rounded-lg p-4 text-center">
                        <p className="font-semibold mb-3 h-10">{item.name}</p>
                        <button 
                            onClick={() => toggleMenuItemAvailability(item.id, item.is_available)}
                            className={`w-full py-2 rounded-lg font-semibold ${item.is_available ? 'bg-green-500 hover:bg-green-600' : 'bg-red-500 hover:bg-red-600'}`}
                        >
                            {item.is_available ? 'เปิดขาย' : 'ปิดการขาย'}
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
};


// --- Main KitchenView Component ---
function KitchenView() {
    const { logout } = useAuth();
    const [activeTab, setActiveTab] = useState('orders');
    const [orders, setOrders] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchOrders = async () => {
        // Only fetch orders if not on the new_order tab initially
        if (activeTab !== 'new_order') {
            setIsLoading(true);
        }
        const { data, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false });
        if (error) {
            console.error("Error fetching orders:", error);
            alert("ไม่สามารถโหลดข้อมูลออร์เดอร์ได้");
        } else {
            setOrders(data || []);
        }
        setIsLoading(false);
    };

    useEffect(() => {
        fetchOrders();
        const channel = supabase.channel('public:orders')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, 
            (payload) => {
                console.log('Change received!', payload);
                fetchOrders();
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    const renderContent = () => {
        if (isLoading && activeTab !== 'new_order') return <p className="text-center">กำลังโหลดข้อมูล...</p>;
        
        switch(activeTab) {
            case 'orders': return <OrderManagementView orders={orders} onUpdate={fetchOrders} />;
            case 'payment': return <PaymentView orders={orders} onUpdate={fetchOrders} />;
            case 'new_order': return <NewOrderView onOrderPlaced={fetchOrders} />;
            case 'stock': return <KitchenStockManagementView />;
            default: return null;
        }
    };

    return (
       <div className="bg-gray-800 min-h-screen p-6 text-white">
            <header className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-4xl font-bold">ห้องครัว</h1>
                    <p className="text-gray-400">{new Date().toLocaleDateString('th-TH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                </div>
                <div className="text-right">
                    <Clock />
                    <button onClick={logout} className="mt-2 bg-red-500 px-4 py-2 rounded-lg hover:bg-red-600 text-sm">ออกจากระบบ</button>
                </div>
            </header>
            
            <div className="flex flex-wrap gap-2 border-b border-gray-700 mb-6">
                <button onClick={() => setActiveTab('orders')} className={`py-2 px-4 ${activeTab === 'orders' ? 'border-b-2 border-blue-500 text-white' : 'text-gray-400'}`}>จัดการออเดอร์</button>
                <button onClick={() => setActiveTab('payment')} className={`py-2 px-4 ${activeTab === 'payment' ? 'border-b-2 border-blue-500 text-white' : 'text-gray-400'}`}>จัดการชำระเงิน</button>
                <button onClick={() => setActiveTab('new_order')} className={`py-2 px-4 ${activeTab === 'new_order' ? 'border-b-2 border-blue-500 text-white' : 'text-gray-400'}`}>สั่งอาหาร</button>
                <button onClick={() => setActiveTab('stock')} className={`py-2 px-4 ${activeTab === 'stock' ? 'border-b-2 border-blue-500 text-white' : 'text-gray-400'}`}>จัดการสต็อก</button>
            </div>

            <div>
              {renderContent()}
            </div>
        </div>
    );
}

export default KitchenView;

