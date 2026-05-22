import { motion } from "framer-motion";
import { CheckCircle2, Zap, Brain, ArrowRight, ShieldCheck, Sparkles, Landmark } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useEffect, useState } from "react";

const Subscription = () => {
  const navigate = useNavigate();
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState<{plan: string, amount: number} | null>(null);
  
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

  useEffect(() => {
    const savedBank = localStorage.getItem("biz_admin_bank_details");
    if (savedBank) setBankDetails(JSON.parse(savedBank));

    const savedPlans = localStorage.getItem("biz_admin_plans");
    if (savedPlans) setPlans(JSON.parse(savedPlans));
  }, []);

  const hasStartedTrial = !!localStorage.getItem("biz_ai_trial_start");
  const isPaid = localStorage.getItem("biz_ai_paid") === "true";

  // When they select a plan, we mock a checkout and redirect to Home
  const handleSelectPlan = (plan: string, isActualPayment = false) => {
    setLoadingPlan(plan);
    setTimeout(() => {
      localStorage.setItem("biz_ai_plan", plan);
      if (!hasStartedTrial) {
        localStorage.setItem("biz_ai_trial_start", Date.now().toString());
        toast.success(`Welcome to the ${plan} Plan! 🎉 Your 2-month free trial starts now.`);
      } else {
        localStorage.setItem("biz_ai_paid", "true");
        toast.success(`Payment successful! You are now fully subscribed to the ${plan} Plan. 🎉`);
        setShowPaymentModal(null);
      }
      navigate("/");
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-background pb-12 overflow-hidden relative">
      {/* Decorative background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-32 -right-32 w-96 h-96 bg-primary/20 rounded-full blur-3xl" />
        <div className="absolute top-1/2 -left-32 w-64 h-64 bg-secondary/30 rounded-full blur-3xl" />
      </div>

      <div className="relative p-6 pt-12 max-w-lg mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-4">
            <Sparkles className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl font-black text-foreground tracking-tight mb-2">Choose Your Plan</h1>
          <p className="text-sm text-muted-foreground">
            Special Launch Offer: <strong className="text-foreground">First 2 Months Completely Free!</strong>
          </p>
        </motion.div>

        <div className="space-y-6">
          {plans.map((plan, index) => {
            const isPopular = plan.isAi || index === 0;
            const featuresList = plan.features.split(',').map(f => f.trim());

            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.1 + index * 0.1 }}
                className={isPopular 
                  ? "gradient-primary rounded-[2rem] p-1 relative overflow-hidden shadow-2xl shadow-primary/20" 
                  : "bg-card rounded-[2rem] p-6 border border-border shadow-xl relative overflow-hidden"}
              >
                {isPopular && (
                  <div className="absolute top-0 right-0 bg-yellow-400 text-yellow-900 text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-bl-xl z-10">
                    Most Popular
                  </div>
                )}
                
                <div className={isPopular ? "bg-card/95 backdrop-blur-sm rounded-[1.8rem] p-6 h-full border border-white/10" : "h-full"}>
                  <div className="flex items-center gap-3 mb-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isPopular ? 'bg-primary/10' : 'bg-secondary'}`}>
                      {plan.isAi ? <Brain className="w-5 h-5 text-primary" /> : <Zap className={`w-5 h-5 ${isPopular ? 'text-primary' : 'text-foreground/70'}`} />}
                    </div>
                    <div>
                      <h3 className="text-lg font-black text-foreground leading-none">{plan.name}</h3>
                      <p className={`text-[10px] font-bold uppercase tracking-widest mt-1 ${isPopular ? 'text-primary' : 'text-muted-foreground'}`}>
                        {plan.isAi ? 'With AI Support' : 'Without AI'}
                      </p>
                    </div>
                  </div>

                  <div className="mb-6">
                    <span className="text-3xl font-black text-foreground">₹{plan.price}</span>
                    <span className="text-sm text-muted-foreground font-medium"> / year</span>
                  </div>

                  <ul className="space-y-3 mb-8">
                    {featuresList.map((feature, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm font-medium text-foreground/80">
                        <CheckCircle2 className={`w-5 h-5 shrink-0 ${isPopular ? 'text-primary' : 'text-success'}`} />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    onClick={() => {
                      if (!hasStartedTrial) {
                        handleSelectPlan(plan.name);
                      } else if (!isPaid) {
                        setShowPaymentModal({ plan: plan.name, amount: plan.price });
                      }
                    }}
                    disabled={loadingPlan !== null}
                    className={`w-full font-black uppercase tracking-widest py-4 rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-70 ${
                      isPopular 
                        ? 'gradient-primary text-white shadow-lg shadow-primary/30' 
                        : 'bg-secondary hover:bg-secondary/80 text-foreground'
                    }`}
                  >
                    {loadingPlan === plan.name 
                      ? "Processing..." 
                      : (!hasStartedTrial ? `Start ${plan.name} Free Trial` : (isPaid ? "Current Plan" : `Pay ₹${plan.price} Now`))}
                  </button>
                </div>
              </motion.div>
            );
          })}

          <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground font-medium pt-4">
            <ShieldCheck className="w-4 h-4" />
            <span>Secure payment. Cancel anytime within 60 days.</span>
          </div>

          {/* Payment Details Section */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-8 bg-card border border-border/50 rounded-2xl p-5 shadow-lg"
          >
            <h3 className="text-sm font-black text-foreground mb-3 flex items-center gap-2">
              <Landmark className="w-4 h-4 text-primary" /> Payment Details
            </h3>
            <p className="text-xs text-muted-foreground mb-4">Please make payments for subscriptions after your free trial to the following account:</p>
            
            <div className="space-y-2 text-xs font-medium">
              <div className="flex justify-between border-b border-border/50 pb-2">
                <span className="text-muted-foreground">Bank Name</span>
                <span className="text-foreground">{bankDetails.bankName}</span>
              </div>
              <div className="flex justify-between border-b border-border/50 pb-2">
                <span className="text-muted-foreground">Account Name</span>
                <span className="text-foreground">{bankDetails.accountName}</span>
              </div>
              <div className="flex justify-between border-b border-border/50 pb-2">
                <span className="text-muted-foreground">Account No.</span>
                <span className="text-foreground">{bankDetails.accountNumber}</span>
              </div>
              <div className="flex justify-between border-b border-border/50 pb-2">
                <span className="text-muted-foreground">IFSC Code</span>
                <span className="text-foreground">{bankDetails.ifsc}</span>
              </div>
              <div className="flex justify-between pt-1">
                <span className="text-muted-foreground">UPI ID</span>
                <span className="text-foreground font-bold text-primary">{bankDetails.upiId}</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-card border border-border p-6 rounded-3xl shadow-2xl max-w-sm w-full relative"
          >
            <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Zap className="w-8 h-8 text-primary" />
            </div>
            <h2 className="text-xl font-black text-center text-foreground mb-2">Complete Payment</h2>
            <p className="text-sm text-center text-muted-foreground mb-6">
              Pay <strong className="text-foreground">₹{showPaymentModal.amount}</strong> for the {showPaymentModal.plan} Plan.
            </p>

            <div className="space-y-3">
              <a 
                href={`upi://pay?pa=${bankDetails.upiId}&pn=${encodeURIComponent(bankDetails.accountName)}&am=${showPaymentModal.amount}&cu=INR`}
                className="w-full gradient-primary text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 active:scale-95 transition-transform"
              >
                Pay with UPI Apps (GPay, PhonePe)
              </a>
              
              <button 
                onClick={() => handleSelectPlan(showPaymentModal.plan, true)}
                className="w-full bg-secondary hover:bg-secondary/80 text-foreground font-bold py-3.5 rounded-xl active:scale-95 transition-transform"
              >
                I have completed the payment
              </button>

              <button 
                onClick={() => setShowPaymentModal(null)}
                className="w-full text-muted-foreground text-sm font-medium py-2 hover:text-foreground transition-colors"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default Subscription;
