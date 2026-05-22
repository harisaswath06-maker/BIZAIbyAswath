import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { sendStockAlertEmail } from "@/lib/emailService";

export interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
  max_stock?: number;
  category: string;
  total_sold?: number;
  expiry_date?: string;
  created_at?: string;
}

export interface BillItem {
  id?: string;
  bill_id?: string;
  product_id: string;
  productId?: string; // For frontend compatibility
  name: string;
  quantity: number;
  price: number;
  total: number;
}

export interface Bill {
  id: string;
  customer_id?: string;
  total: number;
  discount?: number;
  payment_mode: string;
  date: string;
  created_at?: string;
  items?: BillItem[];
}

export interface SalesSummary {
  date: string;
  revenue: number;
  profit: number;
  orders: number;
}

export interface Settings {
  id: string;
  shop_name: string;
  currency: string;
  language: string;
  [key: string]: unknown; // Allow for other fields
}

export const useProducts = () => {
  return useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("name");
      if (error) throw error;
      return (data || []) as Product[];
    },
  });
};

export const useUpdateProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Product> }) => {
      const { data, error } = await supabase
        .from("products")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data as Product;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("Product updated successfully");
    },
    onError: (err: Error) => {
      toast.error(`Failed to update product: ${err.message}`);
    }
  });
};

export const useCustomers = () => {
  return useQuery({
    queryKey: ["customers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("customers")
        .select("*")
        .order("name");
      if (error) throw error;
      return data;
    },
  });
};

export const useAIInsights = () => {
  return useQuery({
    queryKey: ['ai_insights'],
    queryFn: async () => {
      const { data: dbInsights, error } = await supabase
        .from('ai_insights')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      
      const dynamicInsights = [];
      const { data: products } = await supabase.from('products').select('*');
      
      if (products) {
        const lowStock = products.filter(p => p.stock > 0 && p.stock <= 5);
        if (lowStock.length > 0) {
          dynamicInsights.push({
            id: 'dyn-1',
            type: 'alert',
            priority: 'high',
            title: 'Critical Restock Needed',
            message: `${lowStock.length} item(s) are critically low on stock. Restock them before you lose sales.`,
            actionable: '/inventory',
            created_at: new Date().toISOString()
          });
        }
        
        const outOfStock = products.filter(p => p.stock === 0);
        if (outOfStock.length > 0) {
          dynamicInsights.push({
            id: 'dyn-2',
            type: 'decision',
            priority: 'high',
            title: 'Lost Sales Alert',
            message: `${outOfStock.length} item(s) are completely out of stock. You are losing money!`,
            actionable: '/inventory',
            created_at: new Date().toISOString()
          });
        }

        const highSellers = products.filter(p => p.total_sold > 50).sort((a,b) => (b.total_sold || 0) - (a.total_sold || 0));
        if (highSellers.length > 0) {
           const top = highSellers[0];
           dynamicInsights.push({
             id: 'dyn-3',
             type: 'prediction',
             priority: 'medium',
             title: 'High Demand Predicted',
             message: `${top.name} is selling really fast (${top.total_sold} sold). Based on recent trends, expect demand to surge. Ensure you have enough stock.`,
             actionable: '/inventory',
             created_at: new Date().toISOString()
           });
        }
        
        const currentMonth = new Date().toLocaleString('default', { month: 'long' });
        dynamicInsights.push({
           id: 'dyn-4',
           type: 'tip',
           priority: 'low',
           title: `${currentMonth} Sales Strategy`,
           message: `Customers are looking for value. Try bundling your slow-moving items with high-sellers like ${highSellers.length > 0 ? highSellers[0].name : 'Everyday Essentials'} to boost revenue.`,
           actionable: '/marketing',
           created_at: new Date().toISOString()
        });
      }
      
      // Filter out outdated/broken seed insights (older than 14 days)
      const validDbInsights = (dbInsights || []).filter(insight => {
        if (!insight.created_at) return false;
        const daysOld = (Date.now() - new Date(insight.created_at).getTime()) / (1000 * 60 * 60 * 24);
        return daysOld < 14;
      });

      return [...dynamicInsights, ...validDbInsights];
    },
    staleTime: 5 * 60 * 1000,
  });
};

export const useSalesSummary = () => {
  return useQuery({
    queryKey: ['sales_summary'],
    queryFn: async () => {
      const [summaryRes, billsRes] = await Promise.all([
        supabase.from('sales_summary').select('*').order('date', { ascending: false }).limit(30),
        supabase.from('bills').select('*')
      ]);

      if (summaryRes.error) throw summaryRes.error;
      if (billsRes.error) throw billsRes.error;

      const summaryMap = new Map<string, SalesSummary>();

      // Load existing summaries
      (summaryRes.data || []).forEach(s => {
        summaryMap.set(s.date, { ...s });
      });

      // Calculate from bills (overwrite or merge)
      // Since our new useCreateBill updates sales_summary, we don't want to double count.
      // But for past bills that failed to update sales_summary, we can just compute a fresh map from bills
      // for any dates that exist in bills, overriding the sales_summary table to ensure accuracy based on actual bills.
      const billDates = new Set<string>();
      
      (billsRes.data || []).forEach(bill => {
        const d = bill.date || new Date(bill.created_at).toISOString().split('T')[0];
        if (!billDates.has(d)) {
          billDates.add(d);
          summaryMap.set(d, { date: d, revenue: 0, profit: 0, orders: 0 });
        }
        const s = summaryMap.get(d)!;
        s.revenue += Number(bill.total || 0);
        s.orders += 1;
      });

      // Ensure today is always present
      const today = new Date().toISOString().split('T')[0];
      if (!summaryMap.has(today)) {
          summaryMap.set(today, { date: today, revenue: 0, profit: 0, orders: 0 });
      }

      const summaryArray = Array.from(summaryMap.values()).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      return summaryArray.slice(0, 14);
    },
  });
};

export const useNotifications = () => {
  return useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
};

export const useCreateBill = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (billData: { items: BillItem[] } & Partial<Bill>) => {
      const { items, ...billInfo } = billData;

      // 1. Create the bill header
      const { data: bill, error: billError } = await supabase
        .from("bills")
        .insert([billInfo])
        .select()
        .single();

      if (billError) throw billError;

      // 2. Create bill items
      const billItems = items.map((item) => ({
        bill_id: bill.id,
        product_id: item.productId || item.product_id,
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        total: item.total,
      }));

      const { error: itemsError } = await supabase
        .from("bill_items")
        .insert(billItems);

      if (itemsError) throw itemsError;

      // 3. Deduct stock from products
      for (const item of items) {
        const productId = item.productId || item.product_id;
        const { error: stockError } = await supabase.rpc("deduct_stock", {
          p_id: productId,
          p_qty: item.quantity,
        });
        // If RPC fails (e.g. not created yet), fallback to manual update
        if (stockError) {
            const { data: product } = await supabase.from('products').select('stock').eq('id', productId).single();
            if (product) {
                await supabase.from('products').update({ stock: product.stock - item.quantity }).eq('id', productId);
            }
        }
        
        // Check if stock hit threshold and send alerts dynamically
        const { data: updatedProduct } = await supabase.from('products').select('*').eq('id', productId).single();
        if (updatedProduct) {
            if (updatedProduct.stock === 0) {
                // Email Alert
                await sendStockAlertEmail('zero_stock', [updatedProduct as Product]);
                
                // In-App Notification
                await supabase.from('notifications').insert([{
                    type: 'stock',
                    title: 'Stock Depleted!',
                    message: `${updatedProduct.name} has run out of stock. Please reorder immediately.`
                }]);
                
                // AI Insight
                await supabase.from('ai_insights').insert([{
                    type: 'alert',
                    priority: 'high',
                    title: 'Critical Restock Needed',
                    message: `You just sold the last ${updatedProduct.name}. Restocking now will prevent lost sales.`,
                    actionable: '/inventory'
                }]);
            } else if (updatedProduct.stock <= 5) {
                // Low stock threshold
                await supabase.from('notifications').insert([{
                    type: 'stock',
                    title: 'Low Stock Warning',
                    message: `${updatedProduct.name} is running low (${updatedProduct.stock} left).`
                }]);
                
                await supabase.from('ai_insights').insert([{
                    type: 'prediction',
                    priority: 'medium',
                    title: 'Upcoming Stockout',
                    message: `${updatedProduct.name} is selling fast. Only ${updatedProduct.stock} remaining. Consider ordering a new batch to meet demand.`,
                    actionable: '/inventory'
                }]);
            }
        }
      }

      // 4. Update Customer Balances
      if (billInfo.customer_id) {
          const { data: customer } = await supabase.from('customers').select('*').eq('id', billInfo.customer_id).single();
          if (customer) {
              const newTotalPurchases = (Number(customer.total_purchases) || 0) + (billInfo.total || 0);
              let newCreditBalance = Number(customer.credit_balance) || 0;
              let newAdvanceBalance = Number(customer.advance_balance) || 0;
              
              if (billInfo.payment_mode === 'credit') {
                  let billTotal = billInfo.total || 0;

                  // First deduct from advance balance if any
                  if (newAdvanceBalance > 0) {
                      if (newAdvanceBalance >= billTotal) {
                          newAdvanceBalance -= billTotal;
                          billTotal = 0;
                      } else {
                          billTotal -= newAdvanceBalance;
                          newAdvanceBalance = 0;
                      }
                  }

                  // Any remaining bill total goes to credit
                  if (billTotal > 0) {
                      newCreditBalance += billTotal;
                  }
                  
                  // Log credit entry
                  await supabase.from('credit_entries').insert([{
                      customer_id: customer.id,
                      customer_name: customer.name,
                      type: 'credit',
                      amount: billInfo.total,
                      note: `Bill #${billInfo.bill_number || 'Auto'}`,
                      balance: newCreditBalance
                  }]);
              }
              
              await supabase.from('customers').update({
                  total_purchases: newTotalPurchases,
                  credit_balance: newCreditBalance,
                  advance_balance: newAdvanceBalance,
                  last_visit: new Date().toISOString().split('T')[0]
              }).eq('id', customer.id);
          }
      }

      // 5. Update Sales Summary
      const todayDate = new Date().toISOString().split('T')[0];
      const { data: summary } = await supabase.from('sales_summary').select('*').eq('date', todayDate).maybeSingle();
      
      if (summary) {
          await supabase.from('sales_summary').update({
              revenue: Number(summary.revenue) + (billInfo.total || 0),
              orders: Number(summary.orders) + 1
          }).eq('id', summary.id);
      } else {
          await supabase.from('sales_summary').insert([{
              date: todayDate,
              revenue: billInfo.total || 0,
              orders: 1
          }]);
      }

      return bill as Bill;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["bills"] });
      queryClient.invalidateQueries({ queryKey: ["sales_summary"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["ai_insights"] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["credit_entries"] });
      toast.success("Bill created and stock updated!");
    },
    onError: (error: Error) => {
      console.error("Billing error:", error);
      toast.error("Failed to create bill: " + error.message);
    },
  });
};

export const useBills = (customerId?: string) => {
  return useQuery({
    queryKey: ['bills', customerId],
    queryFn: async () => {
      let query = supabase.from('bills').select('*, items:bill_items(*)').order('created_at', { ascending: false });
      if (customerId) {
        query = query.eq('customer_id', customerId);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data as Bill[];
    },
  });
};

export const useCreditEntries = (customerId?: string) => {
  return useQuery({
    queryKey: ['credit_entries', customerId],
    queryFn: async () => {
      let query = supabase.from('credit_entries').select('*').order('date', { ascending: false });
      if (customerId) {
        query = query.eq('customer_id', customerId);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
};

export const useEvents = () => {
  return useQuery({
    queryKey: ['events'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .order('date');
      if (error) throw error;
      return data;
    },
  });
};

export const useOffers = () => {
  return useQuery({
    queryKey: ['offers'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('offers')
        .select('*')
        .order('start_date', { ascending: false });
      if (error) throw error;
      return data;
    },
  });
};

export const useSettings = () => {
  return useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('settings')
        .select('*')
        .maybeSingle();
      if (error) throw error;
      
      if (!data) {
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData?.session?.user) {
          const defaultSettings = {
            shop_name: 'My Shop',
            language: 'en',
            notification_prefs: { orderAlerts: true, stockAlerts: true, dailyReports: true }
          };
          
          const { data: newData, error: insertError } = await supabase
            .from('settings')
            .insert(defaultSettings)
            .select()
            .single();
            
          if (!insertError && newData) {
            return newData as Settings;
          }
        }
        // Fallback if we can't create or not logged in
        return {
            id: 'temp',
            shop_name: 'My Shop',
            currency: 'INR',
            language: 'en',
            notification_prefs: {}
        } as Settings;
      }
      
      return data as Settings;
    },
  });
};

export const useUpdateSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (settings: Partial<Settings> & { id: string }) => {
      const { id, ...updateData } = settings;
      const { data, error } = await supabase
        .from('settings')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as Settings;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      toast.success("Settings updated successfully! ✨");
    },
    onError: (error: Error) => {
      toast.error(`Error: ${error.message}`);
    }
  });
};

export const useManageBalance = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ customerId, amount, type, note }: { customerId: string, amount: number, type: 'payment' | 'advance', note: string }) => {
      const { data: customer } = await supabase.from('customers').select('*').eq('id', customerId).single();
      if (!customer) throw new Error("Customer not found");

      let newCreditBalance = Number(customer.credit_balance) || 0;
      let newAdvanceBalance = Number(customer.advance_balance) || 0;

      let remainingAmount = amount;

      if (type === 'payment' || type === 'advance') {
        // First pay off any existing credit
        if (newCreditBalance > 0) {
          if (remainingAmount >= newCreditBalance) {
            remainingAmount -= newCreditBalance;
            newCreditBalance = 0;
          } else {
            newCreditBalance -= remainingAmount;
            remainingAmount = 0;
          }
        }
        
        // Any remaining amount goes to advance balance
        if (remainingAmount > 0) {
          newAdvanceBalance += remainingAmount;
        }
      }

      // Log entry
      const { error: entryError } = await supabase.from('credit_entries').insert([{
        customer_id: customer.id,
        customer_name: customer.name,
        type: type,
        amount: amount,
        note: note,
        balance: newCreditBalance > 0 ? newCreditBalance : newAdvanceBalance
      }]);

      if (entryError) throw entryError;

      const { data, error } = await supabase.from('customers').update({
        credit_balance: newCreditBalance,
        advance_balance: newAdvanceBalance
      }).eq('id', customer.id).select().single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["credit_entries"] });
      toast.success("Balance updated successfully!");
    },
    onError: (error: Error) => {
      toast.error(`Error: ${error.message}`);
    }
  });
};
