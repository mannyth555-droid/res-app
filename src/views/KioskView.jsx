import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../contexts/AppContext.jsx';
import { supabase } from '../supabaseClient.js';
import Clock from '../components/Clock.jsx';

// MOVED & EXPORTED: ย้าย Modal ออกมานอก KioskView และ export เพื่อให้ไฟล์อื่นเรียกใช้ได้
export function ItemWithOptionsModal({ item, onAddToCart, onClose }) {
    const [options, setOptions] = useState({});

    const handleOptionQuantityChange = (optionName, change) => {
        setOptions(prev => ({ ...prev, [optionName]: Math.max(0, (prev[optionName] || 0) + change) }));
    };

    const calculateTotalPrice = () => {
        return item.price + (item.options || []).reduce((sum, opt) => sum + (options[opt.name] || 0) * opt.price, 0);
    };

    const handleAddToCartClick = () => {
        const selectedOptions = Object.entries(options)
            .filter(([, quantity]) => quantity > 0)
            .map(([name, quantity]) => ({ ...item.options.find(opt => opt.name === name), quantity }));
        onAddToCart({ ...item, quantity: 1, selectedOptions, finalPrice: calculateTotalPrice(), cartItemId: Date.now() });
    };

    const total = calculateTotalPrice();

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
                <h2 className="text-2xl font-bold p-4 border-b">{item.name}</h2>
                <div className="p-4 overflow-y-auto max-h-[60vh]">
                    {(item.options || []).map(opt => (
                        <div key={opt.name} className="flex items-center justify-between py-2">
                            <div className="flex items-center">
                                <img src={opt.image_url} alt={opt.name} className="w-12 h-12 rounded-md object-cover mr-4"/>
                                <div>
                                    <span className="font-medium">{opt.name}</span>
                                    <span className="text-sm text-gray-500 ml-2">(+฿{opt.price})</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button onClick={() => handleOptionQuantityChange(opt.name, -1)} className="w-8 h-8 bg-gray-200 rounded-full font-bold text-lg">-</button>
                                <span className="text-lg font-bold w-8 text-center">{options[opt.name] || 0}</span>
                                <button onClick={() => handleOptionQuantityChange(opt.name, 1)} className="w-8 h-8 bg-gray-200 rounded-full font-bold text-lg">+</button>
                            </div>
                        </div>
                    ))}
                </div>
                <div className="p-4 grid grid-cols-2 gap-4 border-t bg-gray-50">
                    <button onClick={onClose} className="py-3 bg-gray-200 text-gray-800 rounded-lg font-semibold">ยกเลิก</button>
                    <button onClick={handleAddToCartClick} className="py-3 bg-blue-600 text-white rounded-lg font-semibold flex items-center justify-center gap-4">
                        <span>เพิ่มลงตะกร้า</span>
                        <span className="font-bold">฿{total}</span>
                    </button>
                </div>
            </div>
        </div>
    );
}

// MOVED & EXPORTED: ย้าย Modal ออกมานอก KioskView และ export เพื่อให้ไฟล์อื่นเรียกใช้ได้
export function PaymentModal({ total, onClose, onConfirm }) {
    const [step, setStep] = useState('orderType');
    const [orderType, setOrderType] = useState(null);
    const [countdown, setCountdown] = useState(10);
    const [paymentMethod, setPaymentMethod] = useState(null);

    useEffect(() => {
        let timer;
        if (step === 'success') {
            timer = setInterval(() => {
                setCountdown(prev => {
                    if (prev <= 1) {
                        clearInterval(timer);
                        onClose(); // This will reset the kiosk or close the modal
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => clearInterval(timer);
    }, [step, onClose]);

    const handleConfirm = async (method) => {
        setPaymentMethod(method);
        const orderData = {
            order_type: orderType,
            payment_method: method,
            payment_status: method === 'qr' ? 'paid' : 'unpaid'
        };
        
        await onConfirm(orderData); // This function now handles the async operation

        if (method === 'qr') {
            setStep('qr');
            setTimeout(() => setStep('success'), 3000); // Simulate scanning QR
        } else {
            setStep('success');
        }
    };
    
    const renderContent = () => {
        switch (step) {
            case 'orderType':
                return (
                    <>
                        <h2 className="text-2xl font-bold text-center mb-6">เลือกประเภทออร์เดอร์</h2>
                        <div className="grid grid-cols-2 gap-4">
                            <button onClick={() => { setOrderType('dine-in'); setStep('paymentMethod'); }} className="p-6 bg-blue-100 text-blue-800 rounded-lg font-semibold text-xl">ทานที่ร้าน</button>
                            <button onClick={() => { setOrderType('takeaway'); setStep('paymentMethod'); }} className="p-6 bg-green-100 text-green-800 rounded-lg font-semibold text-xl">ใส่กล่อง</button>
                        </div>
                    </>
                );
            case 'paymentMethod':
                 return (
                    <>
                        <h2 className="text-2xl font-bold text-center mb-2">เลือกวิธีชำระเงิน</h2>
                        <p className="text-center text-gray-500 mb-6">ยอดรวม: ฿{total}</p>
                        <div className="grid grid-cols-2 gap-4">
                            <button onClick={() => handleConfirm('cash')} className="p-6 bg-green-100 text-green-800 rounded-lg font-semibold text-xl">เงินสด</button>
                            <button onClick={() => handleConfirm('qr')} className="p-6 bg-purple-100 text-purple-800 rounded-lg font-semibold text-xl">QR Code</button>
                        </div>
                        <button onClick={() => setStep('orderType')} className="w-full mt-4 text-gray-600">ย้อนกลับ</button>
                    </>
                );
            case 'qr':
                return (
                    <div className="text-center">
                        <h2 className="text-2xl font-bold mb-4">สแกนเพื่อชำระเงิน</h2>
                        <img src="https://placehold.co/300x300/ffffff/000000?text=QR+CODE" alt="QR Code" className="mx-auto mb-4 rounded-lg"/>
                        <p className="animate-pulse text-lg">กำลังรอการชำระเงิน...</p>
                    </div>
                );
            case 'success':
                return (
                    <div className="text-center">
                        <svg className="mx-auto h-16 w-16 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <h2 className="text-3xl font-bold mt-4">สั่งซื้อสำเร็จ!</h2>
                        <p className="text-gray-600 mt-2">{paymentMethod === 'cash' ? 'กรุณาชำระเงินที่เคาน์เตอร์' : 'ชำระเงินเรียบร้อยแล้ว'}</p>
                        <p className="text-sm text-gray-500 mt-6">กลับสู่หน้าหลักใน {countdown} วินาที</p>
                    </div>
                );
            default: return null;
        }
    };
    
    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-8">
                {renderContent()}
            </div>
        </div>
    );
}


function KioskView() {
    const { menu, loading } = useApp();
    const [cart, setCart] = useState([]);
    const [selectedItem, setSelectedItem] = useState(null);
    const [activeCategory, setActiveCategory] = useState('ทั้งหมด');
    const [isPaymentModalOpen, setPaymentModalOpen] = useState(false);

    const menuByCategory = useMemo(() => {
        return menu.reduce((acc, item) => {
            const category = item.category || 'อื่นๆ';
            if (!acc[category]) acc[category] = [];
            acc[category].push(item);
            return acc;
        }, {});
    }, [menu]);
    
    const categories = useMemo(() => ['ทั้งหมด', ...Object.keys(menuByCategory)], [menuByCategory]);
    const total = useMemo(() => cart.reduce((sum, item) => sum + (item.finalPrice * item.quantity), 0), [cart]);

    const addToCart = (cartItem) => {
        setCart(prev => [...prev, cartItem]);
        setSelectedItem(null);
    };
    
    const handleCartQuantityChange = (cartItemId, change) => {
        setCart(current => current.map(item =>
            item.cartItemId === cartItemId ? { ...item, quantity: Math.max(0, item.quantity + change) } : item
        ).filter(item => item.quantity > 0)); // Remove item if quantity is 0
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
            source: 'kiosk',
            ...paymentData
        };
        const { error } = await supabase.from('orders').insert([orderPayload]);
        if (error) {
            console.error("Error placing order:", error);
            alert("ไม่สามารถสั่งอาหารได้ กรุณาลองใหม่อีกครั้ง");
        }
        // The modal will close itself upon success
    };
    
    const resetKiosk = () => {
        setCart([]);
        setPaymentModalOpen(false);
    };

    return (
        <div className="flex h-screen bg-gray-100 font-sans">
            {selectedItem && <ItemWithOptionsModal item={selectedItem} onAddToCart={addToCart} onClose={() => setSelectedItem(null)} />}
            {isPaymentModalOpen && <PaymentModal total={total} onClose={resetKiosk} onConfirm={handleConfirmOrder} />}

            <div className="w-3/5 p-6 flex flex-col h-full">
                 <header className="pb-4 border-b mb-4 flex justify-between items-center">
                    <div>
                        <h1 className="text-5xl font-bold text-gray-800">คิทเส้น</h1>
                        <p className="text-gray-500 mt-1">เลือกเมนูที่ต้องการได้เลยครับ</p>
                    </div>
                    <Clock />
                </header>
                <div className="mb-4 flex-shrink-0">
                    <div className="flex flex-wrap gap-3">
                        {categories.map(category => (
                            <button key={category} onClick={() => setActiveCategory(category)}
                                className={`px-5 py-2 rounded-full font-semibold text-sm transition-all duration-300 shadow-sm ${activeCategory === category ? 'bg-blue-600 text-white shadow-lg' : 'bg-white text-gray-700 hover:bg-gray-200'}`}>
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
            
             <div className="w-2/5 bg-white p-6 shadow-lg flex flex-col">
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
}

export default KioskView;

