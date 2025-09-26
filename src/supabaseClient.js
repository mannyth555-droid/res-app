import { createClient } from '@supabase/supabase-js';

// ดึงค่า URL และ Key จาก Environment Variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// สร้างและ export client สำหรับใช้งานทั่วทั้งแอป
export const supabase = createClient(supabaseUrl, supabaseKey);
