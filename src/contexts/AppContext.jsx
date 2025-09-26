import React, { useState, useEffect, useContext, createContext } from 'react';
import { supabase } from '../supabaseClient';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
    const [menu, setMenu] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchMenu = async () => {
            setLoading(true);
            const { data, error } = await supabase.from('menu_items').select('*').order('id');
            if (error) {
                console.error("Error fetching menu:", error);
            } else {
                setMenu(data);
            }
            setLoading(false);
        };
        fetchMenu();
    }, []);

    const toggleMenuItemAvailability = async (itemId, currentState) => {
        const { data, error } = await supabase
            .from('menu_items')
            .update({ is_available: !currentState })
            .eq('id', itemId)
            .select();
        
        if (error) {
            console.error("Error updating menu item:", error);
        } else if (data) {
            setMenu(currentMenu =>
                currentMenu.map(item => (item.id === itemId ? data[0] : item))
            );
        }
    };

    const value = { menu, loading, toggleMenuItemAvailability, setMenu };

    return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => useContext(AppContext);
