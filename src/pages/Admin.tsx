import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Lock, Landmark, CheckCircle2, ArrowLeft, Users, TrendingUp, Settings2, Trash2, Plus, Brain, Zap, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

export default function Admin() {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [activeTab, setActiveTab] = useState<'subscription' | 'shop_owners' | 'growth'>('subscription');
  const [ownerToDelete, setOwnerToDelete] = useState<string | number | null>(null);
  const [loadingRealOwners, setLoadingRealOwners] = useState(false);
  const [isUsingDb, setIsUsingDb] = useState(false);
  
  const [bankDetails, setBankDetails] = useState({
    bankName: "State Bank of India",
    accountName: "Biz AI Solutions",
    accountNumber: "0000123456789",
    ifsc: "SBIN0001234",
    upiId: "bizai@sbi"
  });

  const [plans, setPlans] = useState([
    { 
      id: 'Pro', 
      name: 'Pro Plan', 
      price: 300, 
      isAi: true, 
      features: "Everything in Basic, Smart AI Insights & Predictions, Automated Stock Restock Alerts, AI Dynamic Pricing & Offers, Priority WhatsApp Support"
    },
    { 
      id: 'Basic', 
      name: 'Basic Plan', 
      price: 250, 
      isAi: false, 
      features: "Unlimited Billing, Basic Inventory Management, Customer Credit Ledger, Daily Sales Reports"
    }
  ]);

  const defaultShopOwners = [
    { id: 1, name: "Annachi Kadai", email: "admin@annachi.com", joined: "2026-01-15", status: "Active" },
    { id: 2, name: "Raja Stores", email: "raja@example.com", joined: "2026-03-10", status: "Trial" },
    { id: 3, name: "Kumaran Supermarket", email: "kumaran@example.com", joined: "2026-04-22", status: "Active" }
  ];

  const [shopOwners, setShopOwners] = useState<any[]>([]);

  const fetchShopOwners = async () => {
    setLoadingRealOwners(true);
    try {
      const { data, error } = await supabase.rpc('get_all_shop_owners');
      if (error) throw error;
      if (data && Array.isArray(data)) {
        const formatted = data.map((owner: any) => ({
          id: owner.user_id,
          name: owner.shop_name || "Untitled Shop",
          email: owner.email || "No Email",
          joined: owner.created_at ? new Date(owner.created_at).toISOString().split('T')[0] : "2026-01-01",
          status: "Active"
        }));
        setShopOwners(formatted);
        setIsUsingDb(true);
      } else {
        throw new Error("No data returned");
      }
    } catch (err) {
      console.warn("Could not fetch real shop owners from DB (RPC 'get_all_shop_owners' not found). Using local storage fallback.", err);
      const saved = localStorage.getItem("biz_admin_shop_owners");
      setShopOwners(saved ? JSON.parse(saved) : defaultShopOwners);
      setIsUsingDb(false);
    } finally {
      setLoadingRealOwners(false);
    }
  };

  useEffect(() => {
    const savedBank = localStorage.getItem("biz_admin_bank_details");
    if (savedBank) setBankDetails(JSON.parse(savedBank));

    const savedPlans = localStorage.getItem("biz_admin_plans");
    if (savedPlans) setPlans(JSON.parse(savedPlans));

    const savedOwners = localStorage.getItem("biz_admin_shop_owners");
    if (!savedOwners) {
      localStorage.setItem("biz_admin_shop_owners", JSON.stringify(defaultShopOwners));
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchShopOwners();
    }
  }, [isAuthenticated]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === "1234") {
      setIsAuthenticated(true);
      toast.success("Welcome Admin!");
    } else {
      toast.error("Incorrect password da!");
    }
  };

  const handleSaveBank = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem("biz_admin_bank_details", JSON.stringify(bankDetails));
    toast.success("Bank details updated successfully!");
  };

  const handleSavePlans = () => {
    localStorage.setItem("biz_admin_plans", JSON.stringify(plans));
    toast.success("Subscription plans updated successfully!");
  };

  const handleUpdatePlan = (index: number, field: string, value: string | number | boolean) => {
    const newPlans = [...plans];
    newPlans[index] = { ...newPlans[index], [field]: value };
    setPlans(newPlans);
  };

  const handleAddPlan = () => {
    const newPlan = {
      id: `Plan-${Date.now()}`,
      name: 'New Subscription Plan',
      price: 199,
      isAi: false,
      features: 'Feature 1, Feature 2'
    };
    setPlans([...plans, newPlan]);
    toast.success("New subscription plan added to layout! Don't forget to click 'Save All Plans' at the bottom.");
  };

  const handleDeletePlan = (planId: string) => {
    const updatedPlans = plans.filter(p => p.id !== planId);
    setPlans(updatedPlans);
    toast.success("Plan removed from layout. Click 'Save All Plans' at the bottom to commit.");
  };

  const handleDeleteOwner = (id: string | number) => {
    setOwnerToDelete(id);
  };

  const confirmDelete = async () => {
    if (ownerToDelete !== null) {
      if (isUsingDb) {
        try {
          const { error } = await supabase.rpc('delete_shop_owner', { owner_user_id: ownerToDelete });
          if (error) throw error;
          toast.success("Shop owner account and tenant data deleted from database.");
          await fetchShopOwners();
        } catch (err: any) {
          toast.error(`Database deletion failed: ${err.message}. Removing locally instead.`);
          const updatedOwners = shopOwners.filter((o: any) => o.id !== ownerToDelete);
          setShopOwners(updatedOwners);
          localStorage.setItem("biz_admin_shop_owners", JSON.stringify(updatedOwners));
        }
      } else {
        const updatedOwners = shopOwners.filter((o: any) => o.id !== ownerToDelete);
        setShopOwners(updatedOwners);
        localStorage.setItem("biz_admin_shop_owners", JSON.stringify(updatedOwners));
        toast.success("Shop owner account deleted from local list.");
      }
      setOwnerToDelete(null);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card border border-border p-8 rounded-3xl shadow-2xl max-w-sm w-full"
        >
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <Lock className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-xl font-black text-center text-foreground mb-2">Web Owner Access</h1>
          <p className="text-xs text-center text-muted-foreground mb-6">Enter password to manage system</p>
          
          <form onSubmit={handleLogin} className="space-y-4">
            <input 
              type="password" 
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Admin Password"
              className="w-full bg-secondary/50 border border-border/50 px-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
            <button 
              type="submit"
              className="w-full gradient-primary text-white font-bold py-3 rounded-xl active:scale-95 transition-transform"
            >
              Unlock
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="p-4 pt-8 sticky top-0 bg-background/80 backdrop-blur-md z-20 border-b border-border/50">
        <div className="flex items-center gap-4 mb-4">
          <button 
            onClick={() => navigate("/")} 
            className="w-10 h-10 rounded-full glass flex items-center justify-center shadow-lg active:scale-90 transition-transform"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <div>
            <h1 className="text-xl font-black text-foreground tracking-tight">Admin Dashboard</h1>
            <p className="text-[10px] text-muted-foreground uppercase tracking-[0.2em] font-black">System Configuration</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          <button
            onClick={() => setActiveTab('subscription')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${activeTab === 'subscription' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-secondary text-muted-foreground hover:bg-secondary/80'}`}
          >
            <Settings2 className="w-4 h-4" /> Subscription Management
          </button>
          <button
            onClick={() => setActiveTab('shop_owners')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${activeTab === 'shop_owners' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-secondary text-muted-foreground hover:bg-secondary/80'}`}
          >
            <Users className="w-4 h-4" /> Shop Owner Management
          </button>
          <button
            onClick={() => setActiveTab('growth')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${activeTab === 'growth' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-secondary text-muted-foreground hover:bg-secondary/80'}`}
          >
            <TrendingUp className="w-4 h-4" /> App's Growth
          </button>
        </div>
      </div>

      <div className="p-4">
        <AnimatePresence mode="wait">
          {/* TAB 1: SUBSCRIPTION MANAGEMENT */}
          {activeTab === 'subscription' && (
            <motion.div key="sub" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
              
              {/* Bank Details */}
              <div className="glass rounded-3xl p-6 border border-white/5 shadow-xl">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Landmark className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black text-foreground">Payment Details</h2>
                    <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">For Subscription Collection</p>
                  </div>
                </div>

                <form onSubmit={handleSaveBank} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider pl-1 mb-1 block">Bank Name</label>
                      <input 
                        type="text" value={bankDetails.bankName} onChange={e => setBankDetails({...bankDetails, bankName: e.target.value})}
                        className="w-full bg-secondary/50 border border-border/50 px-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider pl-1 mb-1 block">Account Name</label>
                      <input 
                        type="text" value={bankDetails.accountName} onChange={e => setBankDetails({...bankDetails, accountName: e.target.value})}
                        className="w-full bg-secondary/50 border border-border/50 px-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider pl-1 mb-1 block">Account Number</label>
                    <input 
                      type="text" value={bankDetails.accountNumber} onChange={e => setBankDetails({...bankDetails, accountNumber: e.target.value})}
                      className="w-full bg-secondary/50 border border-border/50 px-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider pl-1 mb-1 block">IFSC Code</label>
                      <input 
                        type="text" value={bankDetails.ifsc} onChange={e => setBankDetails({...bankDetails, ifsc: e.target.value})}
                        className="w-full bg-secondary/50 border border-border/50 px-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider pl-1 mb-1 block">UPI ID</label>
                      <input 
                        type="text" value={bankDetails.upiId} onChange={e => setBankDetails({...bankDetails, upiId: e.target.value})}
                        className="w-full bg-secondary/50 border border-border/50 px-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground"
                      />
                    </div>
                  </div>
                  <button type="submit" className="w-full mt-4 bg-primary/20 hover:bg-primary text-primary hover:text-white font-bold py-3 rounded-xl transition-all">Save Payment Details</button>
                </form>
              </div>

              {/* Plans Configuration */}
              <div className="glass rounded-3xl p-6 border border-white/5 shadow-xl">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                      <Settings2 className="w-5 h-5 text-accent" />
                    </div>
                    <div>
                      <h2 className="text-sm font-black text-foreground">Manage Plans</h2>
                      <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Update Pricing & Features</p>
                    </div>
                  </div>
                  <button 
                    onClick={handleAddPlan}
                    className="text-xs font-black text-primary bg-primary/10 hover:bg-primary/20 px-3 py-2 rounded-xl flex items-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-4 h-4" /> Add Plan
                  </button>
                </div>

                <div className="space-y-6">
                  {plans.map((plan, i) => (
                    <div key={plan.id || i} className="bg-secondary/30 p-4 rounded-2xl border border-border/50 space-y-3 relative">
                      <div className="flex items-center justify-between">
                        <input 
                          type="text" value={plan.name} onChange={e => handleUpdatePlan(i, 'name', e.target.value)}
                          className="font-black text-foreground bg-transparent border-b border-border/50 focus:outline-none focus:border-primary px-1 w-1/2 text-sm"
                        />
                        <div className="flex items-center gap-1">
                          <span className="text-muted-foreground font-bold text-xs">₹</span>
                          <input 
                            type="number" value={plan.price} onChange={e => handleUpdatePlan(i, 'price', parseInt(e.target.value) || 0)}
                            className="w-16 bg-background rounded p-1 text-center font-bold text-xs text-foreground border border-border/20"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-[9px] text-muted-foreground uppercase font-bold mb-1 block">Features (comma separated)</label>
                        <textarea 
                          value={plan.features} onChange={e => handleUpdatePlan(i, 'features', e.target.value)}
                          className="w-full bg-background text-foreground border border-border/20 rounded-lg p-2 text-xs h-16 focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                        />
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-border/20">
                        <div className="flex items-center gap-2">
                          <input 
                            type="checkbox" 
                            checked={plan.isAi} 
                            onChange={e => handleUpdatePlan(i, 'isAi', e.target.checked)} 
                            id={`ai-${i}`} 
                            className="rounded border-border/50 text-primary focus:ring-primary/30"
                          />
                          <label htmlFor={`ai-${i}`} className="text-xs font-bold text-muted-foreground flex items-center gap-1 cursor-pointer select-none">
                            <Brain className="w-3.5 h-3.5 text-primary" /> Includes AI Features
                          </label>
                        </div>
                        <button
                          onClick={() => handleDeletePlan(plan.id)}
                          className="text-[10px] font-bold text-destructive hover:text-destructive/80 flex items-center gap-1 p-1 hover:bg-destructive/5 rounded transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove Plan
                        </button>
                      </div>
                    </div>
                  ))}
                  <button onClick={handleSavePlans} className="w-full gradient-primary text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 active:scale-95 transition-transform shadow-lg">
                    <CheckCircle2 className="w-5 h-5" /> Save All Plans
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* TAB 2: SHOP OWNER MANAGEMENT */}
          {activeTab === 'shop_owners' && (
            <motion.div key="owners" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
              <div className="flex items-center justify-between px-2 mb-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-black text-foreground">Registered Shop Owners</h2>
                  <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${isUsingDb ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'}`}>
                    {isUsingDb ? 'Live Database' : 'Mock Data'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {isUsingDb && (
                    <button 
                      onClick={fetchShopOwners} 
                      className="text-xs font-bold text-primary hover:underline px-2 py-1"
                      disabled={loadingRealOwners}
                    >
                      {loadingRealOwners ? 'Refreshing...' : 'Refresh'}
                    </button>
                  )}
                  <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-1 rounded-md">{shopOwners.length} Total</span>
                </div>
              </div>
              
              {loadingRealOwners ? (
                <div className="text-center py-10 flex flex-col items-center justify-center gap-2">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  <p className="text-xs text-muted-foreground italic">Fetching shop owner accounts...</p>
                </div>
              ) : (
                <>
                  {shopOwners.map(owner => (
                    <div key={owner.id} className="glass p-4 rounded-2xl flex items-center justify-between gap-4 border border-border/50">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-sm text-foreground truncate">{owner.name}</h3>
                        <p className="text-xs text-muted-foreground truncate">{owner.email}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-[9px] uppercase font-bold bg-secondary px-2 py-0.5 rounded text-muted-foreground">Joined {owner.joined}</span>
                          <span className={`text-[9px] uppercase font-bold px-2 py-0.5 rounded ${owner.status === 'Active' ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'}`}>
                            {owner.status}
                          </span>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleDeleteOwner(owner.id)}
                        className="w-10 h-10 rounded-full bg-destructive/10 text-destructive flex items-center justify-center hover:bg-destructive hover:text-white transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  {shopOwners.length === 0 && (
                    <div className="text-center py-10 text-muted-foreground text-sm italic">No shop owners found.</div>
                  )}

                  {!isUsingDb && (
                    <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 mt-4">
                      <h4 className="text-xs font-bold text-amber-500 mb-1">Database Sync Notice</h4>
                      <p className="text-[10px] text-muted-foreground leading-normal">
                        To fetch actual registered users instead of mock data, execute the SQL queries in <span className="font-mono bg-secondary px-1 py-0.5 rounded text-foreground">supabase/admin_functions.sql</span> in your Supabase SQL Editor.
                      </p>
                    </div>
                  )}
                </>
              )}
            </motion.div>
          )}

          {/* TAB 3: APP'S GROWTH */}
          {activeTab === 'growth' && (
            <motion.div key="growth" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
              
              <div className="grid grid-cols-2 gap-4">
                <div className="gradient-primary p-4 rounded-3xl shadow-xl shadow-primary/20 text-white relative overflow-hidden">
                  <div className="relative z-10">
                    <h3 className="text-xs font-bold text-white/80 uppercase tracking-wider mb-1">Total Revenue</h3>
                    <div className="text-2xl font-black">₹4,500</div>
                  </div>
                  <div className="absolute -right-4 -bottom-4 w-16 h-16 bg-white/10 rounded-full blur-xl" />
                </div>
                
                <div className="bg-card border border-border/50 p-4 rounded-3xl shadow-lg relative overflow-hidden">
                  <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Active Shops</h3>
                  <div className="text-2xl font-black text-foreground">{shopOwners.length || 3}</div>
                </div>

                <div className="bg-card border border-border/50 p-4 rounded-3xl shadow-lg relative overflow-hidden">
                  <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Invoices Gen</h3>
                  <div className="text-2xl font-black text-foreground">142</div>
                </div>

                <div className="bg-card border border-border/50 p-4 rounded-3xl shadow-lg relative overflow-hidden">
                  <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">AI Queries</h3>
                  <div className="text-2xl font-black text-primary">89</div>
                </div>
              </div>

              <div className="glass p-6 rounded-3xl border border-white/5 mt-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-success" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black text-foreground">Growth Insights</h2>
                    <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Monthly Analysis</p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  The application has seen a <strong className="text-success">+15%</strong> increase in daily active shop owners this month. 
                  The Pro Plan adoption rate is currently at 66%. Consider adding a referral program to boost organic acquisition.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Custom Confirm Delete Modal */}
      <AnimatePresence>
        {ownerToDelete !== null && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-card border border-border p-6 rounded-3xl shadow-2xl max-w-xs w-full"
            >
              <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trash2 className="w-8 h-8 text-destructive" />
              </div>
              <h2 className="text-lg font-black text-center text-foreground mb-2">Delete Account?</h2>
              <p className="text-xs text-center text-muted-foreground mb-6">
                Are you sure you want to delete this shop owner? This action cannot be undone.
              </p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setOwnerToDelete(null)}
                  className="flex-1 bg-secondary hover:bg-secondary/80 text-foreground font-bold py-3 rounded-xl transition-colors text-sm"
                >
                  Cancel
                </button>
                <button 
                  onClick={confirmDelete}
                  className="flex-1 bg-destructive hover:bg-destructive/95 text-white font-bold py-3 rounded-xl transition-colors text-sm shadow-lg shadow-destructive/20"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
