import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext.jsx';
import { AppProvider } from './contexts/AppContext.jsx';

import LoginView from './views/LoginView.jsx';
import KioskView from './views/KioskView.jsx';
import AdminView from './views/AdminView.jsx';
import KitchenView from './views/KitchenView.jsx';

function App() {
    const [appMode, setAppMode] = useState('login');
        
    const AppWrapper = () => {
        const { user, role, loading } = useAuth();
        
        if (loading) {
            return <div className="flex items-center justify-center min-h-screen">กำลังโหลดข้อมูลผู้ใช้...</div>
        }
        
        if (appMode === 'kiosk') {
            return <KioskView />;
        }
        
        if (!user || !role) {
            return <LoginViewWrapper setAppMode={setAppMode} />;
        }

        if (role === 'admin') return <AdminView />;
        if (role === 'kitchen') return <KitchenView />;
        
        return <p>Invalid role.</p>;
    }
    
    const LoginViewWrapper = ({ setAppMode }) => {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-sky-50 to-indigo-200 font-sans">
                <div className="p-10 bg-white rounded-2xl shadow-2xl w-full max-w-md">
                    <LoginView />
                    <div className="relative my-6">
                        <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-300" /></div>
                        <div className="relative flex justify-center text-sm"><span className="px-2 bg-white text-gray-500">หรือ</span></div>
                    </div>
                    <button 
                        onClick={() => setAppMode('kiosk')} 
                        className="w-full p-3 bg-white border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
                    >
                        เปิดหน้า Kiosk สำหรับลูกค้า
                    </button>
                </div>
            </div>
        );
    }
    
    return (
        <AuthProvider>
            <AppProvider>
                <AppWrapper />
            </AppProvider>
        </AuthProvider>
    );
}

export default App;

