-- SQL script to create admin database functions for shop owner management.
-- Execute this script in your Supabase project's SQL Editor to connect the admin dashboard to real accounts.

-- Add payment columns to settings table in case they don't exist
ALTER TABLE public.settings ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.settings ADD COLUMN IF NOT EXISTS upi TEXT;
ALTER TABLE public.settings ADD COLUMN IF NOT EXISTS bank_account TEXT;
ALTER TABLE public.settings ADD COLUMN IF NOT EXISTS ifsc TEXT;

-- 1. Function to list all registered shop owners (joining settings and auth.users)
CREATE OR REPLACE FUNCTION public.get_all_shop_owners()
RETURNS TABLE (
    user_id UUID,
    shop_name TEXT,
    email TEXT,
    created_at TIMESTAMPTZ
) SECURITY DEFINER AS $$
BEGIN
    RETURN QUERY
    SELECT 
        u.id AS user_id,
        COALESCE(s.shop_name, 'New Shop') AS shop_name,
        u.email,
        u.created_at
    FROM auth.users u
    LEFT JOIN public.settings s ON s.user_id = u.id;
END;
$$ LANGUAGE plpgsql;

-- 2. Function to delete a shop owner and all their isolated tenant data
CREATE OR REPLACE FUNCTION public.delete_shop_owner(owner_user_id UUID)
RETURNS VOID SECURITY DEFINER AS $$
BEGIN
    -- Delete from tables in correct child-to-parent order to avoid foreign key violations
    DELETE FROM public.bill_items WHERE user_id = owner_user_id;
    DELETE FROM public.bills WHERE user_id = owner_user_id;
    DELETE FROM public.credit_entries WHERE user_id = owner_user_id;
    
    -- Delete rest of tenant tables
    DELETE FROM public.products WHERE user_id = owner_user_id;
    DELETE FROM public.customers WHERE user_id = owner_user_id;
    DELETE FROM public.sales_summary WHERE user_id = owner_user_id;
    DELETE FROM public.events WHERE user_id = owner_user_id;
    DELETE FROM public.offers WHERE user_id = owner_user_id;
    DELETE FROM public.notifications WHERE user_id = owner_user_id;
    DELETE FROM public.ai_insights WHERE user_id = owner_user_id;
    DELETE FROM public.settings WHERE user_id = owner_user_id;
    
    -- Finally, delete the user from authentication table
    DELETE FROM auth.users WHERE id = owner_user_id;
END;
$$ LANGUAGE plpgsql;
