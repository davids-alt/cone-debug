export type UserType = 'customer' | 'courier' | 'vendor' | 'admin';

export interface UserProfile {
  id: string;
  user_type: UserType;
  phone_number: string;
  full_name: string;
  email?: string | null;
  clerk_user_id?: string | null;
  avatar_url?: string;
  language_preference: string;
  created_at: string;
  updated_at: string;
}

export interface Vendor {
  id: string;
  user_id: string;
  slug?: string;
  business_name: string;
  description?: string;
  latitude: number;
  longitude: number;
  address: string;
  phone_number: string;
  logo_url?: string;
  delivery_radius_km: number;
  operating_hours: Record<string, { open: string; close: string }>;
  is_active: boolean;
  commission_rate: number;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface MenuItem {
  id: string;
  vendor_id: string;
  category_id?: string;
  name: string;
  description?: string;
  price_cve: number;
  image_url?: string;
  is_available: boolean;
  preparation_time_minutes: number;
  created_at: string;
  updated_at: string;
}

export interface MenuCategory {
  id: string;
  vendor_id: string;
  name: string;
  description?: string;
  sort_order: number;
  created_at: string;
}

export interface Courier {
  id: string;
  user_id: string;
  delivery_mode: 'foot' | 'bike' | 'moto' | 'car';
  vehicle_plate?: string;
  is_verified: boolean;
  id_verification_url?: string;
  is_active: boolean;
  current_latitude?: number;
  current_longitude?: number;
  total_deliveries: number;
  total_earnings_cve: number;
  rating_avg: number;
  rating_count: number;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  customer_id: string;
  vendor_id: string;
  courier_id?: string;
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'in_delivery' | 'completed' | 'cancelled';
  order_type: 'pickup' | 'delivery';
  delivery_address?: string;
  delivery_latitude?: number;
  delivery_longitude?: number;
  special_notes?: string;
  subtotal_cve: number;
  delivery_fee_cve: number;
  total_cve: number;
  payment_method: 'cash' | 'vinti4' | 'credit';
  payment_status: 'pending' | 'completed' | 'failed';
  created_at: string;
  pickup_time?: string;
  delivery_time?: string;
  completed_at?: string;
  updated_at: string;
}
