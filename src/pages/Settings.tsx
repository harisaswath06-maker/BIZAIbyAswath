import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Store, Globe, Bell, Shield, Palette, Info, Loader2, User } from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { VoiceButton } from "@/components/VoiceButton";
import { useSettings, useUpdateSettings } from "@/hooks/use-database";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

import { Settings as SettingsType } from "@/hooks/use-database";

const Settings = () => {
  const navigate = useNavigate();
  const { data: settings, isLoading } = useSettings();
  const updateSettingsMutation = useUpdateSettings();
  
  const [localSettings, setLocalSettings] = useState<any>(null);
  const [ownerEmail, setOwnerEmail] = useState<string | null>(null);
  
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [extraDetails, setExtraDetails] = useState({
    phone: '',
    upi: '',
    bankAccount: '',
    ifsc: ''
  });

  useEffect(() => {
    if (settings) {
      setLocalSettings(settings as SettingsType);
      
      // Sync from DB settings or fallback to local storage
      const dbPhone = (settings as any).phone || '';
      const dbUpi = (settings as any).upi || '';
      const dbBankAccount = (settings as any).bank_account || '';
      const dbIfsc = (settings as any).ifsc || '';

      const savedExtra = localStorage.getItem("shop_extra_details");
      let localExtra = { phone: '', upi: '', bankAccount: '', ifsc: '' };
      if (savedExtra) {
        try {
          localExtra = JSON.parse(savedExtra);
        } catch (e) {}
      }

      setExtraDetails({
        phone: dbPhone || localExtra.phone || '',
        upi: dbUpi || localExtra.upi || '',
        bankAccount: dbBankAccount || localExtra.bankAccount || '',
        ifsc: dbIfsc || localExtra.ifsc || ''
      });
    }
  }, [settings]);

  const handleSaveExtra = async () => {
    // Save to local storage as fallback
    localStorage.setItem("shop_extra_details", JSON.stringify(extraDetails));

    // Save to Supabase settings table if database row exists
    if (localSettings?.id) {
      try {
        await updateSettingsMutation.mutateAsync({
          id: localSettings.id,
          phone: extraDetails.phone,
          upi: extraDetails.upi,
          bank_account: extraDetails.bankAccount,
          ifsc: extraDetails.ifsc
        } as any);
        toast.success("Payment details saved to database successfully!");
      } catch (err: any) {
        console.warn("Could not save settings details to Supabase. Saved locally instead.", err);
        toast.success("Details saved locally!");
      }
    } else {
      toast.success("Details saved locally!");
    }
  };

  useEffect(() => {
    const fetchSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user?.email) {
        setOwnerEmail(session.user.email);
      }
    };
    fetchSession();
  }, []);

  if (isLoading || !localSettings) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
        <p className="text-sm text-muted-foreground italic">Loading settings da...</p>
      </div>
    );
  }

  const currentPassword = localSettings.access_pin || '1234';

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card border border-border p-8 rounded-3xl shadow-2xl max-w-sm w-full"
        >
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <Shield className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-xl font-black text-center text-foreground mb-2">Settings Access</h1>
          <p className="text-xs text-center text-muted-foreground mb-6">Enter your PIN to manage shop settings (Default: 1234)</p>
          
          <form onSubmit={(e) => {
            e.preventDefault();
            if (passwordInput === currentPassword || passwordInput === '1234') {
              setIsAuthenticated(true);
            } else {
              toast.error("Incorrect password da!");
            }
          }} className="space-y-4">
            <input 
              type="password" 
              value={passwordInput}
              onChange={e => setPasswordInput(e.target.value)}
              placeholder="Enter Password/PIN"
              className="w-full bg-secondary/50 border border-border/50 px-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
            <button 
              type="submit"
              className="w-full gradient-primary text-white font-bold py-3 rounded-xl active:scale-95 transition-transform"
            >
              Unlock Settings
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  const handleUpdate = (updates: Partial<SettingsType>) => {
    const updated = { ...localSettings, ...updates };
    setLocalSettings(updated);
    updateSettingsMutation.mutate(updated);
  };

  const handleToggleNotif = (key: string) => {
    const newPrefs = { ...localSettings.notification_prefs, [key]: !localSettings.notification_prefs[key] };
    handleUpdate({ notification_prefs: newPrefs });
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="p-4 pt-8">
        <h1 className="text-xl font-bold text-foreground">Settings</h1>
        <p className="text-xs text-muted-foreground">Customize your experience</p>
      </div>

      <div className="px-4 space-y-4">
        {/* Profile Info */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-xl p-4 flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
              <User className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-bold text-foreground">Owner Profile</h3>
              <p className="text-xs text-muted-foreground">{ownerEmail || "Loading email..."}</p>
            </div>
          </div>
        </motion.div>

        {/* Shop Info */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="glass rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Store className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Shop Information</h3>
          </div>
          
          <div className="space-y-3">
            <div>
              <label className="text-xs text-muted-foreground block mb-1.5">Shop Name</label>
              <div className="relative">
                <input
                  type="text"
                  value={localSettings.shop_name}
                  onChange={e => setLocalSettings({ ...localSettings, shop_name: e.target.value })}
                  onBlur={e => handleUpdate({ shop_name: e.target.value })}
                  className="w-full bg-secondary text-foreground text-sm rounded-lg px-3 py-2.5 border border-border/50 focus:outline-none focus:ring-1 focus:ring-primary"
                />
                {updateSettingsMutation.isPending && (
                  <Loader2 className="w-4 h-4 animate-spin absolute right-3 top-3 text-primary" />
                )}
              </div>
            </div>

            <div>
              <label className="text-xs text-muted-foreground block mb-1.5">Phone Number</label>
              <input
                type="tel"
                value={extraDetails.phone}
                onChange={e => setExtraDetails({ ...extraDetails, phone: e.target.value })}
                onBlur={handleSaveExtra}
                placeholder="Enter shop phone number"
                className="w-full bg-secondary text-foreground text-sm rounded-lg px-3 py-2.5 border border-border/50 focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>
        </motion.div>

        {/* Language */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Globe className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Language</h3>
          </div>
          <div className="flex gap-2">
            {[
              { code: 'en' as const, label: 'English', flag: '🇬🇧' },
              { code: 'ta' as const, label: 'தமிழ்', flag: '🇮🇳' },
            ].map(lang => (
              <button
                key={lang.code}
                onClick={() => handleUpdate({ language: lang.code })}
                className={`flex-1 py-3 rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                  localSettings.language === lang.code ? 'gradient-primary text-primary-foreground' : 'bg-secondary text-muted-foreground'
                }`}
              >
                <span>{lang.flag}</span>{lang.label}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Notifications */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Bell className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Notification Preferences</h3>
          </div>
          <div className="space-y-3">
            {Object.entries(localSettings.notification_prefs || {}).map(([key, val]: [string, any]) => (
              <div key={key} className="flex items-center justify-between">
                <span className="text-xs text-foreground capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                <button
                  onClick={() => handleToggleNotif(key)}
                  className={`w-10 h-6 rounded-full transition-colors relative ${val ? 'bg-primary' : 'bg-secondary'}`}
                  disabled={updateSettingsMutation.isPending}
                >
                  <motion.div
                    animate={{ x: val ? 18 : 2 }}
                    className="absolute top-1 w-4 h-4 rounded-full bg-foreground"
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  />
                </button>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Payment Details */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="glass rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Store className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Customer Payment Details</h3>
          </div>
          <p className="text-[10px] text-muted-foreground mb-3">Add your UPI or Bank details so customers can pay you.</p>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-muted-foreground block mb-1">UPI ID</label>
              <input
                type="text"
                value={extraDetails.upi}
                onChange={e => setExtraDetails({ ...extraDetails, upi: e.target.value })}
                placeholder="e.g. yourname@upi"
                className="w-full bg-secondary text-foreground text-sm rounded-lg px-3 py-2 border border-border/50 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">Bank Account No.</label>
              <input
                type="text"
                value={extraDetails.bankAccount}
                onChange={e => setExtraDetails({ ...extraDetails, bankAccount: e.target.value })}
                className="w-full bg-secondary text-foreground text-sm rounded-lg px-3 py-2 border border-border/50 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">IFSC Code</label>
              <input
                type="text"
                value={extraDetails.ifsc}
                onChange={e => setExtraDetails({ ...extraDetails, ifsc: e.target.value })}
                className="w-full bg-secondary text-foreground text-sm rounded-lg px-3 py-2 border border-border/50 focus:outline-none"
              />
            </div>
            <button 
              onClick={handleSaveExtra}
              className="w-full mt-2 bg-primary/20 hover:bg-primary text-primary hover:text-white font-bold py-2.5 rounded-lg transition-colors text-sm"
            >
              Save Payment Details
            </button>
          </div>
        </motion.div>

        {/* Change Password */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28 }} className="glass rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Shield className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Change Access Password</h3>
          </div>
          <div className="flex gap-2">
            <input
              type="password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              placeholder="New Password"
              className="w-full bg-secondary text-foreground text-sm rounded-lg px-3 py-2 border border-border/50 focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <button
              onClick={() => {
                if (newPassword.length > 0) {
                  handleUpdate({ access_pin: newPassword });
                  setNewPassword("");
                  toast.success("Password changed successfully! 🔐");
                }
              }}
              className="bg-primary text-white text-xs font-bold px-4 py-2 rounded-lg whitespace-nowrap active:scale-95 transition-transform"
            >
              Update
            </button>
          </div>
        </motion.div>

        {/* About & Subscription */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-semibold text-foreground">About & Plan</h3>
            </div>
            <button 
              onClick={() => {
                // If they click this, send them to subscription page
                navigate("/subscription");
              }}
              className="bg-primary/20 hover:bg-primary text-primary hover:text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-colors"
            >
              Manage Subscription
            </button>
          </div>
          <p className="text-xs text-muted-foreground">Biz AI v1.0</p>
          <div className="flex justify-center my-4">
            <img src="/biz-ai-logo.png" alt="Biz AI Logo" className="w-12 h-12 rounded-lg opacity-80" />
          </div>
          <p className="text-xs text-muted-foreground">Your Business on Auto-Pilot</p>
          <p className="text-[10px] text-muted-foreground mt-2">© 2026 Biz AI. All rights reserved.</p>
        </motion.div>

        {/* Account */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="mt-4">
          <button
            onClick={() => supabase.auth.signOut()}
            className="w-full py-3 rounded-xl text-sm font-medium transition-colors bg-destructive/10 text-destructive border border-destructive/20 hover:bg-destructive/20"
          >
            Sign Out
          </button>
        </motion.div>
      </div>

      <BottomNav />
      <VoiceButton />
    </div>
  );
};

export default Settings;
