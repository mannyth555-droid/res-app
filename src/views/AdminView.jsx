import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { supabase } from '../supabaseClient.js';

// --- Sub-component for Dashboard ---
const Dashboard = ({ orders, expenses }) => {
    const totalIncome = orders.reduce((sum, order) => sum + (order.total_price || 0), 0);
    const totalExpense = expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
    const today = new Date().toISOString().slice(0, 10);
    const ordersToday = orders.filter(o => o.created_at.slice(0, 10) === today).length;

    return (
        <div>
            <h2 className="text-3xl font-bold mb-6">Dashboard</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-6 bg-white rounded-lg shadow-md">
                    <h3 className="text-gray-500">ออร์เดอร์วันนี้</h3>
                    <p className="text-4xl font-bold">{ordersToday}</p>
                </div>
                <div className="p-6 bg-white rounded-lg shadow-md">
                    <h3 className="text-gray-500">รายรับรวม</h3>
                    <p className="text-4xl font-bold text-green-500">{totalIncome.toLocaleString()} บาท</p>
                </div>
                 <div className="p-6 bg-white rounded-lg shadow-md">
                    <h3 className="text-gray-500">รายจ่ายรวม</h3>
                    <p className="text-4xl font-bold text-red-500">{totalExpense.toLocaleString()} บาท</p>
                </div>
            </div>
        </div>
    );
}

// --- Sub-component for Stock Management ---
const StockManagement = ({ stock, onUpdate }) => {
    // This would contain forms for adding/updating stock items
    return (
        <div>
            <h2 className="text-3xl font-bold mb-6">จัดการสต็อกวัตถุดิบ</h2>
             <table className="w-full bg-white rounded-lg shadow-md">
                <thead>
                    <tr className="border-b">
                        <th className="p-4 text-left">วัตถุดิบ</th>
                        <th className="p-4 text-left">จำนวนคงเหลือ</th>
                        <th className="p-4 text-left">หน่วย</th>
                    </tr>
                </thead>
                <tbody>
                    {stock.map(item => (
                        <tr key={item.id} className="border-b hover:bg-gray-50">
                            <td className="p-4">{item.name}</td>
                            <td className="p-4">{item.quantity}</td>
                            <td className="p-4">{item.unit}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

// --- Sub-component for Finance Management ---
const FinanceManagement = ({ orders, expenses }) => {
     const totalIncome = orders.reduce((sum, order) => sum + order.total_price, 0);
     const totalExpense = expenses.reduce((sum, exp) => sum + exp.amount, 0);

     return (
        <div>
            <h2 className="text-3xl font-bold mb-6">รายรับ - รายจ่าย</h2>
            <div className="p-6 bg-white rounded-lg shadow-md">
                <h3 className="text-xl font-bold mb-4">สรุปยอด</h3>
                <div className="flex justify-between items-center mb-2">
                    <span className="text-green-600">รายรับทั้งหมด:</span>
                    <span className="font-bold text-green-600">{totalIncome.toLocaleString()} บาท</span>
                </div>
                <div className="flex justify-between items-center mb-4">
                    <span className="text-red-600">รายจ่ายทั้งหมด:</span>
                    <span className="font-bold text-red-600">{totalExpense.toLocaleString()} บาท</span>
                </div>
                <div className="border-t pt-4 flex justify-between items-center text-2xl font-bold">
                    <span>คงเหลือ:</span>
                    <span>{(totalIncome - totalExpense).toLocaleString()} บาท</span>
                </div>
            </div>
            {/* Add tables for detailed income/expense logs here */}
        </div>
     )
}


// --- Main AdminView Component ---
function AdminView() {
    const { logout } = useAuth();
    const [activeTab, setActiveTab] = useState('dashboard');
    const [orders, setOrders] = useState([]);
    const [expenses, setExpenses] = useState([]);
    const [stock, setStock] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    
    const fetchData = async () => {
        setIsLoading(true);
        const { data: ordersData } = await supabase.from('orders').select('*');
        const { data: expensesData } = await supabase.from('expenses').select('*');
        const { data: stockData } = await supabase.from('stock_items').select('*');
        setOrders(ordersData || []);
        setExpenses(expensesData || []);
        setStock(stockData || []);
        setIsLoading(false);
    };

    useEffect(() => {
        fetchData();
    }, []);

    const renderContent = () => {
        if(isLoading) return <p>กำลังโหลดข้อมูลผู้ดูแล...</p>
        switch(activeTab) {
            case 'stock': return <StockManagement stock={stock} onUpdate={fetchData} />;
            case 'menu': return <p>ส่วนจัดการเมนู (ยังไม่ถูกสร้าง)</p>;
            case 'finance': return <FinanceManagement orders={orders} expenses={expenses} />;
            default: return <Dashboard orders={orders} expenses={expenses} />;
        }
    }

    return (
        <div className="flex min-h-screen bg-gray-100">
            <aside className="w-64 bg-gray-800 text-white p-4 flex flex-col">
                <h1 className="text-2xl font-bold mb-8">Admin Panel</h1>
                <nav className="flex flex-col gap-4">
                    <button onClick={() => setActiveTab('dashboard')} className={`text-left p-2 rounded ${activeTab === 'dashboard' ? 'bg-gray-700' : ''}`}>Dashboard</button>
                    <button onClick={() => setActiveTab('stock')} className={`text-left p-2 rounded ${activeTab === 'stock' ? 'bg-gray-700' : ''}`}>จัดการสต็อก</button>
                    <button onClick={() => setActiveTab('menu')} className={`text-left p-2 rounded ${activeTab === 'menu' ? 'bg-gray-700' : ''}`}>จัดการเมนู</button>
                    <button onClick={() => setActiveTab('finance')} className={`text-left p-2 rounded ${activeTab === 'finance' ? 'bg-gray-700' : ''}`}>รายรับ-รายจ่าย</button>
                </nav>
                <button onClick={logout} className="text-left p-2 rounded mt-auto bg-red-500 hover:bg-red-600">ออกจากระบบ</button>
            </aside>
            <main className="flex-1 p-8">
                {renderContent()}
            </main>
        </div>
    );
}

export default AdminView;

