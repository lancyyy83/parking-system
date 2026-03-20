import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import PageWrapper from '../../components/PageWrapper';
import { Car, Printer, Motorbike, Truck, Van, Check, ArrowLeft, ArrowRight, Camera, ChevronDown, MapPin, Receipt, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Modal from '../../components/Modal';
import { Button } from "@/components/ui/button";
import PrintingModal from '@/components/PrintingModal';
import PlateDetectionCamera from '../../components/PlateDetectionCamera';

type VehicleType = 'Motorcycle' | 'Car' | 'Van' | 'Truck';
type Step = 1 | 2 | 3;

interface VehicleInfo {
  vehicleType: VehicleType;
  plateNumber: string;
  brand: string;
  model: string;
  color: string;
}

const CheckIn = () => {
  const [showCamera, setShowCamera] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false); // Toggle for Brand/Model/Color

  const navigate = useNavigate();
  
  
  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [vehicleInfo, setVehicleInfo] = useState<VehicleInfo>({
    vehicleType: 'Car',
    plateNumber: '',
    brand: '',
    model: '',
    color: '',
  });

  const [parkingLots, setParkingLots] = useState<any[]>([]);
  const [selectedSpaceId, setSelectedSpaceId] = useState<number | null>(null);
  const [selectedSlotCode, setSelectedSlotCode] = useState<string>('');
  const [remarks, setRemarks] = useState('');
  const [plateError, setPlateError] = useState('');
  
  const [reservedReservationId, setReservedReservationId] = useState<number | null>(null);
  const [reservedSpaceId, setReservedSpaceId] = useState<number | null>(null);
  const isReservedFlow = reservedReservationId != null && reservedSpaceId != null;

  const isPlateValid = vehicleInfo.plateNumber.trim().length > 0 && !plateError;
  const API_BASE = "/api";

  const vehicleTypes: { type: VehicleType; icon: typeof Car; label: string }[] = [
    { type: 'Motorcycle', icon: Motorbike, label: 'Motorcycle' },
    { type: 'Car', icon: Car, label: 'Car' },
    { type: 'Van', icon: Van, label: 'Van' },
    { type: 'Truck', icon: Truck, label: 'Truck' },
  ];

  const getAllowedSpaceTypes = (vt: VehicleType) => {
    switch (vt) {
      case 'Motorcycle': return ['General'];
      case 'Car': return ['General', 'Reserved', 'EV', 'Physician'];
      case 'Van':
      case 'Truck': return ['General', 'Reserved'];
      default: return ['General'];
    }
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        const token = sessionStorage.getItem('token');
        const res = await fetch(`${API_BASE}/parkinglots`, { headers: { 'Authorization': `Bearer ${token}` } });
        setParkingLots(await res.json() || []);
      } catch (err) { console.error('Failed to load parking lots', err); }
    };
    loadData();
  }, []);

  const filteredLots = useMemo(() => {
    const allowedCategories = getAllowedSpaceTypes(vehicleInfo.vehicleType);
    return parkingLots.map(lot => {
      let validSpaces = isReservedFlow 
        ? (lot.spaces || []).filter((s: any) => s.space_id === reservedSpaceId)
        : (lot.spaces || []).filter((s: any) => (s.status || '').toLowerCase() === 'available' && allowedCategories.includes(s.space_type));
      return { ...lot, spaces: validSpaces };
    }).filter(lot => lot.spaces.length > 0);
  }, [parkingLots, vehicleInfo.vehicleType, isReservedFlow, reservedSpaceId]);

  const totalAvailable = filteredLots.reduce((acc, lot) => acc + lot.spaces.length, 0);

  useEffect(() => {
    if (!isReservedFlow) {
      setSelectedSpaceId(null);
      setSelectedSlotCode('');
    }
  }, [vehicleInfo.vehicleType, isReservedFlow]);

  const handleNext = () => {
    if (currentStep === 1) {
      if (!isPlateValid) {
        setErrorMessage(plateError || 'Please enter a valid plate number.');
        setShowErrorModal(true);
        return;
      }
      if (isReservedFlow) {
        setSelectedSpaceId(reservedSpaceId);
        setCurrentStep(2);
        return;
      }
      setCurrentStep(2);
    } else if (currentStep === 2) {
      if (!selectedSpaceId) {
        setErrorMessage('Please assign a parking bay before continuing.');
        setShowErrorModal(true);
        return;
      }
      setCurrentStep(3);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) setCurrentStep((prev) => (prev - 1) as Step);
  };

  const confirmCheckIn = async () => {
    try {
      const token = sessionStorage.getItem('token'); 
      const payload = {
        vehicle: {
          plate_number: vehicleInfo.plateNumber,
          vehicle_type: vehicleInfo.vehicleType,
          brand: vehicleInfo.brand,
          model: vehicleInfo.model,
          color: vehicleInfo.color,
        },
        space_id: selectedSpaceId,
        reservation_id: reservedReservationId,
      };

      const res = await fetch(`${API_BASE}/checkinevent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': token ? `Bearer ${token}` : '' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save check-in');

      checkIn(vehicleInfo, selectedSlotCode || '', remarks); 
      setVehicleInfo({ vehicleType: 'Car', plateNumber: '', brand: '', model: '', color: '' });
      setSelectedSpaceId(null); setSelectedSlotCode(''); setReservedReservationId(null); setReservedSpaceId(null); setRemarks('');
      
      setShowSuccessModal(true);
    } catch (err: any) {
      setErrorMessage(err.message || 'Server error during check-in.');
      setShowErrorModal(true);
    }
  };

  return (
    <Layout>
      <PageWrapper>
      <div className="w-full  pb-12">

        {/* --- COMPACT STEPPER --- */}
        <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-slate-200 mb-8">
          {[1, 2, 3].map((step, idx) => (
            <div key={step} className="flex items-center flex-1">
              <div className={`flex items-center gap-3 ${step === currentStep ? 'opacity-100' : 'opacity-50'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-colors ${
                  step < currentStep ? 'bg-emerald-500 text-white' : step === currentStep ? 'bg-primary text-white ring-4 ring-primary/20' : 'bg-slate-100 text-slate-500'
                }`}>
                  {step < currentStep ? <Check size={16} strokeWidth={3} /> : step}
                </div>
                <span className={`font-semibold hidden sm:block ${step === currentStep ? 'text-primary' : 'text-slate-600'}`}>
                  {step === 1 ? 'Vehicle Entry' : step === 2 ? 'Assign Bay' : 'Print & Confirm'}
                </span>
              </div>
              {idx < 2 && <div className={`h-[2px] flex-1 mx-4 rounded-full ${step < currentStep ? 'bg-emerald-500' : 'bg-slate-100'}`} />}
            </div>
          ))}
        </div>

        {/* --- MAIN WIZARD CARD --- */}
        <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-200 overflow-hidden relative">
          
          {/* Subtle top gradient bar */}
          <div className="h-2 w-full bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />

          <div className="pt-10 px-8 sm:px-12 pb-6">
            
            {/* --- STEP 1: VEHICLE INFO --- */}
            <AnimatePresence mode="wait">
            {currentStep === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-8">
                
                {/* Plate Number HERO Input */}
                <div className="flex flex-col items-center">
                  <label className="text-sm font-bold tracking-widest text-slate-400 uppercase mb-4">License Plate</label>
                  <div className="relative w-full max-w-lg">
                    <input
                      type="text"
                      autoFocus
                      value={vehicleInfo.plateNumber}
                      placeholder="ABC 1234"
                      className="w-full text-center text-5xl sm:text-6xl font-black font-mono tracking-wider text-slate-800 border-b-4 border-slate-200 focus:border-primary pb-4 bg-transparent outline-none transition-colors uppercase placeholder:text-slate-200"
                      onChange={(e) => {
                        const sanitized = e.target.value.toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 10);
                        setVehicleInfo({ ...vehicleInfo, plateNumber: sanitized });
                        if (reservedReservationId) { setReservedReservationId(null); setReservedSpaceId(null); setSelectedSlotCode(''); }
                        if (!sanitized) setPlateError(''); else if (!/\d/.test(sanitized)) setPlateError('Requires a number'); else setPlateError('');
                      }}
                      onBlur={async () => {
                        const plate = vehicleInfo.plateNumber.trim();
                        if (!plate) return;
                        try {
                          const headers = { 'Authorization': `Bearer ${sessionStorage.getItem('token')}` };
                          const resResp = await fetch(`${API_BASE}/reservations/by-plate?plate=${encodeURIComponent(plate)}`, { headers });
                          if (resResp.ok) {
                            const { reservation: r } = await resResp.json();
                            if (r) {
                              setVehicleInfo(prev => ({ ...prev, vehicleType: r.vehicle_type || prev.vehicleType, brand: r.brand || prev.brand, model: r.model || prev.model, color: r.color || prev.color }));
                              setReservedReservationId(r.reservation_id); setReservedSpaceId(r.space_id); setSelectedSlotCode(r.space_code || '');
                              return;
                            }
                          }
                          const vehResp = await fetch(`${API_BASE}/vehicles?plate=${encodeURIComponent(plate)}`, { headers });
                          if (vehResp.ok) {
                            const vehData = await vehResp.json();
                            if (vehData?.length > 0) {
                              const v = vehData[0];
                              setVehicleInfo(prev => ({ ...prev, vehicleType: v.vehicle_type || prev.vehicleType, brand: v.brand || prev.brand, model: v.model || prev.model, color: v.color || prev.color }));
                            }
                          }
                        } catch (e) {}
                      }}
                    />
                    <button
                      onClick={() => setShowCamera(true)}
                      className="absolute right-0 top-1/2 -translate-y-1/2 -mt-2 p-3 bg-slate-100 text-slate-600 rounded-full hover:bg-primary hover:text-white transition-all"
                      title="Use LPR Camera"
                    >
                      <Camera size={24} />
                    </button>
                  </div>
                  {plateError && <p className="text-red-500 font-medium mt-4">{plateError}</p>}
                  {isReservedFlow && <span className="mt-4 inline-flex items-center gap-2 px-4 py-1.5 bg-amber-100 text-amber-800 rounded-full text-sm font-bold"><ShieldCheck size={16}/> Reservation Found</span>}
                </div>

                {/* Vehicle Type Selection */}
                <div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {vehicleTypes.map(({ type, icon: Icon, label }) => (
                      <button
                        key={type}
                        onClick={() => setVehicleInfo({ ...vehicleInfo, vehicleType: type })}
                        className={`flex flex-col items-center justify-center p-5 rounded-2xl border-2 transition-all cursor-pointer ${
                          vehicleInfo.vehicleType === type ? 'bg-blue-50/50 border-primary text-primary shadow-sm ring-1 ring-primary/20' : 'bg-white border-slate-100 text-slate-500 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <Icon size={32} className="mb-2" />
                        <span className="font-bold text-sm">{label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Expandable Details */}
                <div className="border-t border-slate-100 pt-6">
                  <button onClick={() => setShowAdvanced(!showAdvanced)} className="flex items-center gap-2 text-sm font-bold text-slate-400 hover:text-slate-600 transition-colors mx-auto">
                    {showAdvanced ? 'Hide' : 'Add'} Optional Details <ChevronDown size={16} className={`transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
                  </button>
                  
                  <AnimatePresence>
                    {showAdvanced && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-6">
                          <div>
                            <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">Brand</label>
                            <input type="text" value={vehicleInfo.brand} onChange={(e) => setVehicleInfo({ ...vehicleInfo, brand: e.target.value })} placeholder="Toyota" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all" />
                          </div>
                          <div>
                            <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">Model</label>
                            <input type="text" value={vehicleInfo.model} onChange={(e) => setVehicleInfo({ ...vehicleInfo, model: e.target.value })} placeholder="Vios" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all" />
                          </div>
                          <div>
                            <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">Color</label>
                            <input type="text" value={vehicleInfo.color} onChange={(e) => setVehicleInfo({ ...vehicleInfo, color: e.target.value })} placeholder="Silver" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all" />
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )}

            {/* --- STEP 2: SLOT ASSIGNMENT --- */}
            {currentStep === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-8">
                
                <div className="flex items-center justify-between bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-white rounded-lg border border-slate-200 flex items-center justify-center font-bold text-xl text-slate-800">
                      {vehicleInfo.plateNumber.slice(0,3)}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800">Assign Bay for {vehicleInfo.vehicleType}</h3>
                      <p className="text-sm text-slate-500">{totalAvailable} slots open</p>
                    </div>
                  </div>
                  <MapPin className="text-slate-300" size={32} />
                </div>

                {filteredLots.length === 0 ? (
                  <div className="py-12 text-center">
                    <div className="w-20 h-20 mx-auto bg-red-50 text-red-500 rounded-full flex items-center justify-center mb-4"><ShieldCheck size={40} /></div>
                    <h3 className="text-2xl font-black text-slate-800">Capacity Reached</h3>
                    <p className="text-slate-500 mt-2">No allowed bays available for this vehicle type.</p>
                  </div>
                ) : (
                  <div className="space-y-8 max-h-[50vh] overflow-y-auto custom-scroll pr-4">
                    {filteredLots.map((lot) => (
                      <div key={lot.lot_id}>
                        <h4 className="text-sm font-bold tracking-widest text-slate-400 uppercase mb-4 sticky top-0 bg-white py-2 z-10">{lot.name}</h4>
                        <div className="grid gap-3 grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
                          {lot.spaces.map((slot: any) => {
                            const isSelected = selectedSpaceId === slot.space_id;
                            return (
                              <button
                                key={slot.space_id}
                                onClick={() => { if (!isReservedFlow) { setSelectedSpaceId(slot.space_id); setSelectedSlotCode(slot.space_code); } }}
                                className={`relative aspect-[4/3] flex flex-col items-center justify-center rounded-lg border-2 transition-all ${
                                  isSelected 
                                    ? 'bg-primary border-primary text-white shadow-lg shadow-primary/30 scale-105 z-10' 
                                    : 'bg-white border-dashed border-slate-300 text-slate-600 hover:border-primary hover:text-primary hover:bg-blue-50'
                                }`}
                              >
                                <span className={`text-[10px] font-bold uppercase tracking-wider mb-1 ${isSelected ? 'text-blue-200' : 'text-slate-400'}`}>{slot.space_type}</span>
                                <span className="text-lg font-black">{slot.space_code}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {/* --- STEP 3: TICKET CONFIRMATION --- */}
            {currentStep === 3 && (
              <motion.div key="step3" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col md:flex-row gap-12 items-center justify-center">
                
                {/* The Physical Ticket UI */}
                <div className="w-full max-w-sm bg-white rounded-t-3xl rounded-b-md shadow-2xl relative border border-slate-200">
                  {/* Ticket Header */}
                  <div className="bg-slate-900 text-white p-8 rounded-t-3xl text-center relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl -mr-10 -mt-10"></div>
                    <Receipt className="mx-auto mb-3 text-emerald-400" size={32} />
                    <h2 className="text-2xl font-black tracking-widest uppercase">Entry Pass</h2>
                    <p className="text-slate-400 text-sm mt-1">{new Date().toLocaleDateString()} • {new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                  </div>
                  
                  {/* Perforated Edge Divider */}
                  <div className="relative flex items-center justify-between -mt-3 -mb-3 z-10 px-[-10px]">
                    <div className="w-6 h-6 bg-slate-50 rounded-full border-r border-slate-200 -ml-3"></div>
                    <div className="flex-1 border-t-2 border-dashed border-slate-200 mx-2"></div>
                    <div className="w-6 h-6 bg-slate-50 rounded-full border-l border-slate-200 -mr-3"></div>
                  </div>

                  {/* Ticket Body */}
                  <div className="p-8 bg-white/50 space-y-6">
                    <div className="text-center mb-8">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Plate Number</p>
                      <p className="text-4xl font-black font-mono text-slate-900">{vehicleInfo.plateNumber}</p>
                    </div>

                    <div className="flex justify-between items-center border-b border-slate-100 pb-4">
                      <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Assigned Bay</p>
                        <p className="text-2xl font-black text-primary">{selectedSlotCode}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Type</p>
                        <p className="text-lg font-bold text-slate-700">{vehicleInfo.vehicleType}</p>
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">Operator Remarks</label>
                      <input type="text" value={remarks} onChange={(e)=>setRemarks(e.target.value)} placeholder="Note damages, VIP, etc." className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-primary outline-none" />
                    </div>
                  </div>
                </div>

                {/* Big Action Buttons */}
                <div className="w-full max-w-sm space-y-4">
                  <h3 className="text-2xl font-black text-slate-900 mb-2">Final Step</h3>
                  <p className="text-slate-500 mb-8">Review the ticket. Printing will issue the receipt and lift the entry barrier.</p>
                  
                  <button onClick={() => setShowPrintModal(true)} className="w-full py-4 border-2 border-slate-200 text-slate-700 rounded-2xl font-bold text-lg hover:border-slate-300 hover:bg-slate-50 transition-all flex items-center justify-center gap-2">
                     <Printer size={20} /> Preview Receipt
                  </button>
                  <button onClick={confirmCheckIn} className="w-full py-4 bg-emerald-500 text-white rounded-2xl font-black text-xl hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/30 active:scale-95 flex items-center justify-center gap-2">
                     <ShieldCheck size={24} /> Confirm & Enter
                  </button>
                </div>

              </motion.div>
            )}
            </AnimatePresence>

          </div>

          {/* --- WIZARD FOOTER CONTROLS --- */}
          <div className="bg-slate-50 p-6 border-t border-slate-200 flex justify-between items-center">
            {currentStep > 1 ? (
              <button onClick={handleBack} className="px-6 py-2.5 rounded-xl font-bold text-slate-500 hover:bg-slate-200 transition-colors flex items-center gap-2">
                <ArrowLeft size={18} /> Back
              </button>
            ) : <div />}

            {currentStep < 3 && (
              <button
                onClick={handleNext}
                disabled={(currentStep === 1 && !isPlateValid) || (currentStep === 2 && !selectedSpaceId)}
                className="px-8 py-2.5 rounded-xl font-bold text-white bg-primary hover:bg-primary/90 disabled:bg-slate-300 disabled:text-slate-500 transition-all shadow-md disabled:shadow-none flex items-center gap-2"
              >
                Continue <ArrowRight size={18} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* --- MODALS --- */}
      <Modal isOpen={showErrorModal} onClose={() => setShowErrorModal(false)} size="sm">
        <div className="text-center p-8">
          <div className="w-16 h-16 mx-auto bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4"><span className="text-3xl font-black">!</span></div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">Attention Needed</h2>
          <p className="text-slate-600 mb-8">{errorMessage}</p>
          <Button onClick={() => setShowErrorModal(false)} className="w-full py-6 text-lg">Acknowledge</Button>
        </div>
      </Modal>

      <PrintingModal isOpen={showPrintModal} onClose={() => setShowPrintModal(false)} />

      <Modal isOpen={showSuccessModal} onClose={() => { setShowSuccessModal(false); setCurrentStep(1); }} size="sm">
        <div className="text-center p-8">
          <div className="w-20 h-20 mx-auto bg-emerald-100 rounded-full flex items-center justify-center mb-6">
            <Check size={40} className="text-emerald-600" strokeWidth={4} />
          </div>
          <h2 className="text-2xl font-black text-slate-800 mb-2">Gate Opened</h2>
          <p className="text-slate-500 mb-8">Vehicle logged successfully. The system map is now updated.</p>
          <button onClick={() => { setShowSuccessModal(false); setCurrentStep(1); }} className="w-full py-4 bg-emerald-500 text-white rounded-xl font-bold text-lg hover:bg-emerald-600 transition-colors">
            New Check-In
          </button>
        </div>
      </Modal>

      <PlateDetectionCamera isOpen={showCamera} onClose={() => setShowCamera(false)} onPlateDetected={(plate) => { setVehicleInfo(prev => ({ ...prev, plateNumber: plate })); setPlateError(''); setShowCamera(false); }} />
      </PageWrapper>
    </Layout>
  );
};

export default CheckIn;