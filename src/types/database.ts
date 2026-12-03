export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          created_at: string;
          updated_at: string;
          email: string;
          full_name: string | null;
          phone: string | null;
          role: 'customer' | 'admin';
        };
        Insert: {
          id: string;
          created_at?: string;
          updated_at?: string;
          email: string;
          full_name?: string | null;
          phone?: string | null;
          role?: 'customer' | 'admin';
        };
        Update: {
          updated_at?: string;
          email?: string;
          full_name?: string | null;
          phone?: string | null;
          role?: 'customer' | 'admin';
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          created_at: string;
          updated_at: string;
          name: string;
          slug: string;
          description: string | null;
          icon_name: string | null;
          image_url: string | null;
          display_order: number;
          is_featured: boolean;
          is_active: boolean;
        };
        Insert: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          name: string;
          slug: string;
          description?: string | null;
          icon_name?: string | null;
          image_url?: string | null;
          display_order?: number;
          is_featured?: boolean;
          is_active?: boolean;
        };
        Update: {
          updated_at?: string;
          name?: string;
          slug?: string;
          description?: string | null;
          icon_name?: string | null;
          image_url?: string | null;
          display_order?: number;
          is_featured?: boolean;
          is_active?: boolean;
        };
        Relationships: [];
      };
      customization_templates: {
        Row: {
          id: string;
          created_at: string;
          name: string;
          field_key: string;
          field_label: string;
          field_type: 'text' | 'textarea' | 'select' | 'color' | 'image_upload' | 'checkbox';
          placeholder: string | null;
          helper_text: string | null;
          options: Json;
          max_length: number | null;
          price_delta: number;
          is_required: boolean;
          is_active: boolean;
        };
        Insert: {
          id?: string;
          created_at?: string;
          name: string;
          field_key: string;
          field_label: string;
          field_type: 'text' | 'textarea' | 'select' | 'color' | 'image_upload' | 'checkbox';
          placeholder?: string | null;
          helper_text?: string | null;
          options?: Json;
          max_length?: number | null;
          price_delta?: number;
          is_required?: boolean;
          is_active?: boolean;
        };
        Update: {
          name?: string;
          field_key?: string;
          field_label?: string;
          field_type?: 'text' | 'textarea' | 'select' | 'color' | 'image_upload' | 'checkbox';
          placeholder?: string | null;
          helper_text?: string | null;
          options?: Json;
          max_length?: number | null;
          price_delta?: number;
          is_required?: boolean;
          is_active?: boolean;
        };
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          created_at: string;
          updated_at: string;
          category_id: string;
          name: string;
          slug: string;
          description: string;
          base_price: number;
          compare_at_price: number | null;
          sku: string | null;
          stock_quantity: number;
          low_stock_threshold: number;
          images: string[];
          variants: Json;
          badge: string | null;
          features: string[];
          is_active: boolean;
          is_featured: boolean;
          is_customizable: boolean;
          customization_fields: Json;
          is_hamper_eligible: boolean;
        };
        Insert: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          category_id: string;
          name: string;
          slug: string;
          description: string;
          base_price: number;
          compare_at_price?: number | null;
          sku?: string | null;
          stock_quantity?: number;
          low_stock_threshold?: number;
          images?: string[];
          variants?: Json;
          badge?: string | null;
          features?: string[];
          is_active?: boolean;
          is_featured?: boolean;
          is_customizable?: boolean;
          customization_fields?: Json;
          is_hamper_eligible?: boolean;
        };
        Update: {
          updated_at?: string;
          category_id?: string;
          name?: string;
          slug?: string;
          description?: string;
          base_price?: number;
          compare_at_price?: number | null;
          sku?: string | null;
          stock_quantity?: number;
          low_stock_threshold?: number;
          images?: string[];
          variants?: Json;
          badge?: string | null;
          features?: string[];
          is_active?: boolean;
          is_featured?: boolean;
          is_customizable?: boolean;
          customization_fields?: Json;
          is_hamper_eligible?: boolean;
        };
        Relationships: [];
      };
      promotional_banners: {
        Row: {
          id: string;
          created_at: string;
          title: string;
          subtitle: string | null;
          cta_label: string | null;
          cta_link: string | null;
          badge_text: string | null;
          theme: 'flamingo' | 'rose' | 'soft';
          display_order: number;
          is_active: boolean;
        };
        Insert: {
          id?: string;
          created_at?: string;
          title: string;
          subtitle?: string | null;
          cta_label?: string | null;
          cta_link?: string | null;
          badge_text?: string | null;
          theme?: 'flamingo' | 'rose' | 'soft';
          display_order?: number;
          is_active?: boolean;
        };
        Update: {
          title?: string;
          subtitle?: string | null;
          cta_label?: string | null;
          cta_link?: string | null;
          badge_text?: string | null;
          theme?: 'flamingo' | 'rose' | 'soft';
          display_order?: number;
          is_active?: boolean;
        };
        Relationships: [];
      };
      discount_codes: {
        Row: {
          id: string;
          created_at: string;
          code: string;
          description: string | null;
          discount_type: 'percentage' | 'fixed';
          discount_value: number;
          min_order_amount: number;
          max_discount_amount: number | null;
          is_active: boolean;
          expires_at: string | null;
        };
        Insert: {
          id?: string;
          created_at?: string;
          code: string;
          description?: string | null;
          discount_type: 'percentage' | 'fixed';
          discount_value: number;
          min_order_amount?: number;
          max_discount_amount?: number | null;
          is_active?: boolean;
          expires_at?: string | null;
        };
        Update: {
          code?: string;
          description?: string | null;
          discount_type?: 'percentage' | 'fixed';
          discount_value?: number;
          min_order_amount?: number;
          max_discount_amount?: number | null;
          is_active?: boolean;
          expires_at?: string | null;
        };
        Relationships: [];
      };
      store_settings: {
        Row: {
          id: string;
          updated_at: string;
          store_name: string;
          tagline: string;
          support_email: string;
          whatsapp_number: string;
          free_shipping_threshold: number;
          standard_delivery_charge: number;
          payment_methods: Json;
        };
        Insert: {
          id?: string;
          updated_at?: string;
          store_name?: string;
          tagline?: string;
          support_email?: string;
          whatsapp_number?: string;
          free_shipping_threshold?: number;
          standard_delivery_charge?: number;
          payment_methods?: Json;
        };
        Update: {
          updated_at?: string;
          store_name?: string;
          tagline?: string;
          support_email?: string;
          whatsapp_number?: string;
          free_shipping_threshold?: number;
          standard_delivery_charge?: number;
          payment_methods?: Json;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          id: string;
          created_at: string;
          order_number: string;
          customer_id: string | null;
          customer_email: string;
          customer_phone: string;
          customer_name: string;
          shipping_address: Json;
          subtotal: number;
          discount_amount: number;
          customization_charges: number;
          delivery_charge: number;
          total_amount: number;
          discount_code: string | null;
          payment_method: 'cod' | 'manual_upi' | 'bank_transfer' | 'whatsapp';
          payment_status: 'pending_verification' | 'verified_paid' | 'failed' | 'cod_pending';
          payment_reference: string | null;
          payment_proof_path: string | null;
          order_status: 'placed' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
          admin_notes: string | null;
        };
        Insert: {
          id?: string;
          created_at?: string;
          order_number: string;
          customer_id?: string | null;
          customer_email: string;
          customer_phone: string;
          customer_name: string;
          shipping_address: Json;
          subtotal: number;
          discount_amount?: number;
          customization_charges?: number;
          delivery_charge?: number;
          total_amount: number;
          discount_code?: string | null;
          payment_method: 'cod' | 'manual_upi' | 'bank_transfer' | 'whatsapp';
          payment_status?: 'pending_verification' | 'verified_paid' | 'failed' | 'cod_pending';
          payment_reference?: string | null;
          payment_proof_path?: string | null;
          order_status?: 'placed' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
          admin_notes?: string | null;
        };
        Update: {
          order_number?: string;
          customer_id?: string | null;
          customer_email?: string;
          customer_phone?: string;
          customer_name?: string;
          shipping_address?: Json;
          subtotal?: number;
          discount_amount?: number;
          customization_charges?: number;
          delivery_charge?: number;
          total_amount?: number;
          discount_code?: string | null;
          payment_method?: 'cod' | 'manual_upi' | 'bank_transfer' | 'whatsapp';
          payment_status?: 'pending_verification' | 'verified_paid' | 'failed' | 'cod_pending';
          payment_reference?: string | null;
          payment_proof_path?: string | null;
          order_status?: 'placed' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
          admin_notes?: string | null;
        };
        Relationships: [];
      };
      hamper_boxes: {
        Row: {
          id: string;
          created_at: string;
          updated_at: string;
          name: string;
          slug: string;
          description: string;
          image_url: string | null;
          price: number;
          max_items: number;
          dimensions: string | null;
          badge: string | null;
          stock_quantity: number;
          display_order: number;
          is_active: boolean;
        };
        Insert: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          name: string;
          slug: string;
          description?: string;
          image_url?: string | null;
          price: number;
          max_items?: number;
          dimensions?: string | null;
          badge?: string | null;
          stock_quantity?: number;
          display_order?: number;
          is_active?: boolean;
        };
        Update: {
          updated_at?: string;
          name?: string;
          slug?: string;
          description?: string;
          image_url?: string | null;
          price?: number;
          max_items?: number;
          dimensions?: string | null;
          badge?: string | null;
          stock_quantity?: number;
          display_order?: number;
          is_active?: boolean;
        };
        Relationships: [];
      };
      hamper_addons: {
        Row: {
          id: string;
          created_at: string;
          updated_at: string;
          name: string;
          description: string;
          image_url: string | null;
          price: number;
          addon_type: 'ribbon' | 'card' | 'wrap' | 'filler_decor';
          display_order: number;
          is_active: boolean;
        };
        Insert: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          name: string;
          description?: string;
          image_url?: string | null;
          price?: number;
          addon_type?: 'ribbon' | 'card' | 'wrap' | 'filler_decor';
          display_order?: number;
          is_active?: boolean;
        };
        Update: {
          updated_at?: string;
          name?: string;
          description?: string;
          image_url?: string | null;
          price?: number;
          addon_type?: 'ribbon' | 'card' | 'wrap' | 'filler_decor';
          display_order?: number;
          is_active?: boolean;
        };
        Relationships: [];
      };
      saved_hampers: {
        Row: {
          id: string;
          created_at: string;
          updated_at: string;
          customer_id: string;
          name: string;
          box_id: string;
          filler_items: Json;
          addon_ids: string[];
          greeting_note: string | null;
          estimated_total: number;
        };
        Insert: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          customer_id: string;
          name?: string;
          box_id: string;
          filler_items?: Json;
          addon_ids?: string[];
          greeting_note?: string | null;
          estimated_total?: number;
        };
        Update: {
          updated_at?: string;
          customer_id?: string;
          name?: string;
          box_id?: string;
          filler_items?: Json;
          addon_ids?: string[];
          greeting_note?: string | null;
          estimated_total?: number;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
  };
}
