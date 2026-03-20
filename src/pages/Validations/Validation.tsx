import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import PageWrapper from '../../components/PageWrapper';
import { 
  Search, Ticket, CheckCircle2, AlertCircle, 
  Clock, ShieldCheck, History, Tag, ArrowRight 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Modal from '../../components/Modal';

const Validations = () => {
  const [searchPlate, setSearchPlate] = useState('');
  const [activeSession, setActiveSession] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [discountType, setDiscountType] = useState('Full_Waiver');
  const [reason, setReason] = useState('Patient Consultation');

  const API_BASE = '/api';

  // --- Search for the vehicle currently in the lot ---
  const handleLookup = async () => {
    if (!searchPlate) return;
    setLoading(true);
    try {
      const token = sessionStorage.getItem('token');
      // We hit the active-sessions endpoint to see if the car is actually here
      const res = await fetch(`${API_BASE}/checkout/parked-vehicles?plate=${searchPlate}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      // Look for exact match or first result
      const match = data.find((v: any) => v.plateNumber.toUpperCase() === searchPlate.toUpperCase());
      setActiveSession(match || null);
      if (!match) alert("Vehicle not found in the lot.");
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // --- Apply the validation ---
  const applyValidation = async () => {
    if (!activeSession) return;
    try {
      const token = sessionStorage.getItem('token');
      const res = await fetch(`${API_BASE}/validations`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({
          session_id: activeSession.sessionId,
          discount_type: discountType,
          discount_value: discountType === 'Full_Waiver' ? 100 : 50, // Example logic
          reason: reason
        })
      });

      if (res.ok) {
        setShowSuccess(true);
        setActiveSession(null);
        setSearchPlate('');
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <Layout>
      <PageWrapper>
        <div className="w-full pb-12">
          
          <div className="flex items-center gap-4 mb-10">
            <div className="p-4 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-2xl shadow-lg">
              <Ticket className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight">Parking Validation</h1>
              <p className="text-slate-500 font-medium">Apply hospital discounts and waivers to active parking sessions.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* LEFT: Lookup Form */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-200">
                <label className="text-xs font-black uppercase tracking-[0.2em] text-indigo-600 mb-4 block">1. Find Vehicle</label>
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                  <input 
                    type="text" 
                    placeholder="Enter Plate Number..." 
                    value={searchPlate}
                    onChange={(e) => setSearchPlate(e.target.value.toUpperCase())}
                    onKeyDown={(e) => e.key === 'Enter' && handleLookup()}
                    className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-indigo-600 outline-none transition-all font-mono font-black text-xl"
                  />
                </div>
                <button 
                  onClick={handleLookup}
                  disabled={loading || !searchPlate}
                  className="w-full mt-4 py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
                >
                  {loading ? <Loader2 className="animate-spin" /> : <Search size={20} />} Check Status
                </button>
              </div>

              {/* Quick Info Box */}
              <div className="bg-indigo-50 border border-indigo-100 p-6 rounded-[2rem] flex items-start gap-4">
                <AlertCircle className="text-indigo-600 mt-1" size={20} />
                <p className="text-sm text-indigo-800 font-medium leading-relaxed">
                  Validations applied here are instantly reflected at the exit gate. Ensure you verify the patient's medical receipt before applying a waiver.
                </p>
              </div>
            </div>

            {/* RIGHT: Validation Details */}
            <div className="lg:col-span-7">
              <AnimatePresence mode="wait">
                {activeSession ? (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }} 
                    animate={{ opacity: 1, y: 0 }} 
                    exit={{ opacity: 0, y: -20 }}
                    className="bg-white rounded-[2.5rem] shadow-xl border border-slate-200 overflow-hidden"
                  >
                    <div className="bg-slate-900 p-8 text-white flex justify-between items-center">
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Currently Parked</p>
                        <h2 className="text-4xl font-black font-mono mt-1">{activeSession.plateNumber}</h2>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Bay</p>
                        <p className="text-2xl font-black text-indigo-400">{activeSession.slot}</p>
                      </div>
                    </div>

                    <div className="p-10 space-y-8">
                      <div className="grid grid-cols-2 gap-8 border-b border-slate-100 pb-8">
                        <div>
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Discount Type</label>
                          <select 
                            value={discountType}
                            onChange={(e) => setDiscountType(e.target.value)}
                            className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20"
                          >
                            <option value="Full_Waiver">100% - Full Waiver</option>
                            <option value="Flat_Rate">Flat Rate (₱50.00)</option>
                            <option value="Percentage">50% Discount</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Reason for Validation</label>
                          <select 
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20"
                          >
                            <option>Patient Consultation</option>
                            <option>Laboratory/X-Ray</option>
                            <option>Emergency Room</option>
                            <option>Dialysis Treatment</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl"><ShieldCheck size={24} /></div>
                          <div>
                            <p className="font-bold text-slate-900">Verified Session</p>
                            <p className="text-xs text-slate-500">Entered {new Date(activeSession.entryTime).toLocaleTimeString()}</p>
                          </div>
                        </div>
                        <button 
                          onClick={applyValidation}
                          className="px-10 py-4 bg-indigo-600 text-white rounded-2xl font-black text-lg hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 flex items-center gap-2"
                        >
                          Apply Waiver <ArrowRight size={20} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <div className="h-full min-h-[400px] border-4 border-dashed border-slate-100 rounded-[2.5rem] flex flex-col items-center justify-center p-12 text-center">
                    <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mb-6">
                      <Tag className="text-slate-200" size={48} />
                    </div>
                    <h3 className="text-xl font-bold text-slate-400">Awaiting Plate Lookup</h3>
                    <p className="text-slate-300 max-w-[250px] mt-2">Enter a license plate on the left to begin the validation process.</p>
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Success Modal */}
        <Modal isOpen={showSuccess} onClose={() => setShowSuccess(false)} size="sm">
          <div className="text-center p-10">
            <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 size={40} strokeWidth={3} />
            </div>
            <h2 className="text-2xl font-black text-slate-900 mb-2">Discount Applied</h2>
            <p className="text-slate-500 text-sm mb-8">The validation is now linked to this session. The exit gate will reflect the new price.</p>
            <button 
              onClick={() => setShowSuccess(false)} 
              className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold transition-all hover:bg-black"
            >
              Done
            </button>
          </div>
        </Modal>

      </PageWrapper>
    </Layout>
  );
};

const Loader2 = ({ className }: { className?: string }) => (
  <svg className={cn("animate-spin h-5 w-5", className)} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
  </svg>
);

export default Validations;