import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import PageWrapper from '../../components/PageWrapper';
import { Car, Printer, Bike, Truck, Caravan, Check, Camera, ChevronDown, MapPin, ShieldCheck, Loader2, CalendarDays, Clock, Ticket, Bus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Modal from '../../components/Modal';
import { Button } from "@/components/ui/button";
import PrintingModal from '@/components/PrintingModal';
import PlateDetectionCamera from '../../components/PlateDetectionCamera';
import  { ParkingGridView } from '../ParkingMap/ParkingGridView';

interface VehicleInfo {
  vehicleType: string;
  plateNumber: string;
  brand: string;
  model: string;
  color: string;
}

const CheckIn = () => {
  // --- CONFIGURATION ---
  const API_BASE = "/api";
  const MAP_PATH = `${API_BASE}/parking-map`;
  const CHECKIN_PATH = `${API_BASE}`;

  const [showCamera, setShowCamera] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [vehicleInfo, setVehicleInfo] = useState<VehicleInfo>({
    vehicleType: 'Car', plateNumber: '', brand: '', model: '', color: '',
  });

  const [parkingLots, setParkingLots] = useState<any[]>([]);
  const [dynamicVehicleTypes, setDynamicVehicleTypes] = useState<string[]>(['Motorcycle', 'Car', 'Van', 'Truck', 'Ambulance']);
  const [selectedSpaceId, setSelectedSpaceId] = useState<number | null>(null);
  const [selectedSlotCode, setSelectedSlotCode] = useState<string>('');
  const [plateError, setPlateError] = useState('');
  
  const [activeLotTab, setActiveLotTab] = useState<number | null>(null);
  const [reservedReservationId, setReservedReservationId] = useState<number | null>(null);
  const [reservedSpaceId, setReservedSpaceId] = useState<number | null>(null);
  const isReservedFlow = reservedReservationId != null && reservedSpaceId != null;

  const isPlateValid = vehicleInfo.plateNumber.trim().length > 0 && !plateError;
  const isReadyToConfirm = isPlateValid && selectedSpaceId !== null;

  // 1. LOAD DATA
  useEffect(() => {
    const loadData = async () => {
      try {
        const token = sessionStorage.getItem('token');
        const headers = { 'Authorization': `Bearer ${token}` };
        const [lotsRes, spacesRes, typesRes] = await Promise.all([
          fetch(`${MAP_PATH}/parkinglots`, { headers }),
          fetch(`${MAP_PATH}/spaces`, { headers }),
          fetch(`${CHECKIN_PATH}/vehicle-types`, { headers }).catch(() => null)
        ]);

        const lots = await lotsRes.json();
        const spaces = await spacesRes.json();
        const merged = lots.map((lot: any) => ({
          ...lot, spaces: spaces.filter((s: any) => s.lot_id === lot.lot_id)
        }));
        
        setParkingLots(merged || []);
        if (merged.length > 0) setActiveLotTab(merged[0].lot_id);

        if (typesRes && typesRes.ok) {
          const typesData = await typesRes.json();
          if (typesData.length > 0) setDynamicVehicleTypes(typesData.map((t: any) => t.name || t.vehicle_type));
        }
      } catch (err) { console.error('Failed to load data', err); }
    };
    loadData();
  }, []);

  const getVehicleIcon = (type: string) => {
    const t = type.toLowerCase();
    if (t.includes('motor') || t.includes('bike')) return <Bike size={24} className="mb-1" />;
    if (t.includes('truck')) return <Truck size={24} className="mb-1" />;
    if (t.includes('van') || t.includes('bus') || t.includes('amb')) return <Bus size={24} className="mb-1" />;
    return <Car size={24} className="mb-1" />;
  };

  // 2. AUTO-GRAB LOGIC
  const handlePlateLookup = async (plateToSearch?: string) => {
    const plate = plateToSearch || vehicleInfo.plateNumber.trim();
    if (!plate) return;
    setIsLoadingDetails(true);
    try {
      const headers = { 'Authorization': `Bearer ${sessionStorage.getItem('token')}` };
      
      // 1. Check for Active Reservations first
      const resResp = await fetch(`/api/reservations/by-plate?plate=${encodeURIComponent(plate)}`, { headers });
      
      if (resResp.ok) {
        const { reservation: r } = await resResp.json();
        if (r) {
          setVehicleInfo({
            vehicleType: r.vehicle_type || 'Car',
            plateNumber: r.plate_number,
            brand: r.brand || '',
            model: r.model || '',
            color: r.color || '',
          });
          setReservedReservationId(r.reservation_id);
          setReservedSpaceId(r.space_id);
          setSelectedSpaceId(r.space_id);
          setSelectedSlotCode(r.space_code || '');
          setIsLoadingDetails(false);
          return; // Stop here if reservation found
        }
      }

      // 2. If no reservation, lookup vehicle history to auto-fill details
      const vehResp = await fetch(`${CHECKIN_PATH}/vehicles?plate=${encodeURIComponent(plate)}`, { headers });
      if (vehResp.ok) {
        const vehData = await vehResp.json();
        if (vehData?.length > 0) {
          const v = vehData[0];
          setVehicleInfo(prev => ({ 
            ...prev, 
            vehicleType: v.vehicle_type || prev.vehicleType, 
            brand: v.brand || prev.brand, 
            model: v.model || prev.model, 
            color: v.color || prev.color 
          }));
        }
      }
    } catch (e) { 
      console.error("Lookup failed", e); 
    } finally { 
      setIsLoadingDetails(false); 
    }
  };

  // 3. FILTER LOTS
  const filteredLots = useMemo(() => {
    const isMoto = vehicleInfo.vehicleType.toLowerCase().includes('motor');
    const allowedCategories = isMoto ? ['General'] : ['General', 'Reserved', 'EV', 'Physician', 'PWD'];
    return parkingLots.map(lot => {
      let validSpaces = isReservedFlow 
        ? (lot.spaces || []).filter((s: any) => s.space_id === reservedSpaceId)
        : (lot.spaces || []).filter((s: any) => (s.status || '').toLowerCase() === 'available' && allowedCategories.includes(s.space_type));
      return { ...lot, spaces: validSpaces };
    }).filter(lot => lot.spaces.length > 0);
  }, [parkingLots, vehicleInfo.vehicleType, isReservedFlow, reservedSpaceId]);

  const selectedLotName = parkingLots.find(l => l.spaces?.some((s:any) => s.space_id === selectedSpaceId))?.name || 'Unknown Lot';

  // 4. RESET BAY IF TYPE CHANGES
  useEffect(() => {
    if (!isReservedFlow) { setSelectedSpaceId(null); setSelectedSlotCode(''); }
  }, [vehicleInfo.vehicleType, isReservedFlow]);

  // 5. SUBMIT HANDLER
  const confirmCheckIn = async () => {
    if (!isReadyToConfirm) return;
    setIsSubmitting(true);
    try {
      const token = sessionStorage.getItem('token'); 
      const payload = {
        vehicle: {
          plate_number: vehicleInfo.plateNumber.toUpperCase(), vehicle_type: vehicleInfo.vehicleType, brand: vehicleInfo.brand, model: vehicleInfo.model, color: vehicleInfo.color,
        },
        space_id: selectedSpaceId, reservation_id: reservedReservationId,
      };

      const res = await fetch(`${CHECKIN_PATH}/event`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': token ? `Bearer ${token}` : '' }, body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save check-in');
      setShowTicketModal(true);
    } catch (err: any) {
      setErrorMessage(err.message || 'Server error during check-in.');
      setShowErrorModal(true);
    } finally { setIsSubmitting(false); }
  };

  function resetFormFields() {
    setVehicleInfo({ vehicleType: dynamicVehicleTypes[0] || 'Car', plateNumber: '', brand: '', model: '', color: '' });
    setSelectedSpaceId(null); setSelectedSlotCode(''); setReservedReservationId(null); setReservedSpaceId(null); setShowTicketModal(false);
  }

  return (
    <Layout>
      <PageWrapper>
      {/* Removed the large pb-24 since we no longer have a sticky footer covering content */}
      <div className="w-full h-full flex flex-col pb-8">

        {/* SPLIT DASHBOARD LAYOUT */}
        <div className="flex flex-col lg:flex-row gap-6">
          
          {/* LEFT PANEL: DATA ENTRY */}
          <div className="w-full lg:w-[400px] xl:w-[480px] flex flex-col gap-6">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
              <label className="text-xs font-bold tracking-widest text-slate-400 uppercase mb-3 block">License Plate</label>
              <div className="relative">
                <input
                  type="text" autoFocus value={vehicleInfo.plateNumber} placeholder="ABC 1234"
                  className="w-full text-center text-5xl font-black font-mono tracking-wider text-slate-900 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:border-primary focus:bg-white py-6 outline-none transition-all uppercase placeholder:text-slate-300 shadow-inner"
                  onChange={(e) => {
                    const sanitized = e.target.value.toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 10);
                    setVehicleInfo({ ...vehicleInfo, plateNumber: sanitized });
                    if (reservedReservationId) { setReservedReservationId(null); setReservedSpaceId(null); setSelectedSpaceId(null); setSelectedSlotCode(''); }
                    if (!sanitized) setPlateError(''); else if (!/\d/.test(sanitized)) setPlateError('Requires a number'); else setPlateError('');
                  }}
                  onBlur={() => handlePlateLookup()}
                />
                <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
                  {isLoadingDetails && <Loader2 className="animate-spin text-primary" size={24} />}
                  <button onClick={() => setShowCamera(true)} className="p-3 bg-white text-slate-600 rounded-xl shadow-sm border border-slate-200 hover:border-primary hover:text-primary transition-all"><Camera size={24} /></button>
                </div>
              </div>
              {plateError && <p className="text-red-500 font-medium text-sm mt-3 text-center">{plateError}</p>}
              {isReservedFlow && <div className="mt-4 bg-amber-50 text-amber-800 border border-amber-200 px-4 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2"><ShieldCheck size={18}/> Reservation Found & Locked</div>}
            </div>

            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex-1">
              <label className="text-xs font-bold tracking-widest text-slate-400 uppercase mb-4 block">Vehicle Type</label>
              <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-3 gap-3">
                {dynamicVehicleTypes.map((type) => (
                  <button
                    key={type} onClick={() => setVehicleInfo({ ...vehicleInfo, vehicleType: type })} disabled={isReservedFlow}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all ${
                      vehicleInfo.vehicleType === type ? 'bg-primary border-primary text-white shadow-md scale-[1.02]' : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-primary/50 disabled:opacity-50 disabled:hover:scale-100'
                    }`}
                  >
                    {getVehicleIcon(type)}
                    <span className="font-bold text-[10px] uppercase tracking-wider text-center">{type}</span>
                  </button>
                ))}
              </div>

              <div className="mt-8 border-t border-slate-100 pt-6">
                <button onClick={() => setShowAdvanced(!showAdvanced)} className="flex items-center justify-between w-full text-sm font-bold text-slate-500 hover:text-slate-800 transition-colors">
                  <span>Additional Details (Optional)</span>
                  <ChevronDown size={18} className={`transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
                </button>
                <AnimatePresence>
                  {showAdvanced && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <div className="space-y-3 pt-4">
                        <input type="text" value={vehicleInfo.brand} onChange={(e) => setVehicleInfo({ ...vehicleInfo, brand: e.target.value })} placeholder="Brand (e.g. Toyota)" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium focus:border-primary focus:bg-white transition-all" />
                        <div className="grid grid-cols-2 gap-3">
                          <input type="text" value={vehicleInfo.model} onChange={(e) => setVehicleInfo({ ...vehicleInfo, model: e.target.value })} placeholder="Model" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium focus:border-primary focus:bg-white transition-all" />
                          <input type="text" value={vehicleInfo.color} onChange={(e) => setVehicleInfo({ ...vehicleInfo, color: e.target.value })} placeholder="Color" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium focus:border-primary focus:bg-white transition-all" />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* RIGHT PANEL: BAY SELECTION */}
          <div className="flex-1 bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden flex flex-col relative min-h-0">
            
            {/* Right Panel Header */}
            <div className="bg-slate-900 text-white p-6 flex items-center justify-between z-20 shrink-0 shadow-md">
               <div className="flex items-center gap-3">
                 <MapPin className="text-emerald-400" size={24} />
                 <div>
                   <h2 className="font-bold text-lg leading-tight">Assign Parking Bay</h2>
                   <p className="text-slate-400 text-xs font-medium">Select an available spot on the map below.</p>
                 </div>
               </div>
               {selectedSlotCode && (
                 <div className="bg-white/10 px-4 py-2 rounded-lg border border-white/20 text-right">
                   <p className="text-[10px] uppercase tracking-widest text-slate-300 font-bold mb-0.5">Selected</p>
                   <p className="text-2xl font-black text-emerald-400 leading-none">{selectedSlotCode}</p>
                 </div>
               )}
            </div>

            {isReservedFlow ? (
              <div className="flex-1 flex flex-col items-center justify-center p-12 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-amber-50 to-white">
                <ShieldCheck size={80} className="text-amber-500 mb-6 drop-shadow-md" />
                <h3 className="text-3xl font-black text-amber-900 mb-2">Reserved Slot Locked</h3>
                <p className="text-amber-700 font-medium text-lg text-center max-w-md">This vehicle must park in its pre-booked location: <span className="font-black bg-amber-200 px-2 py-1 rounded">{selectedSlotCode}</span> in {selectedLotName}.</p>
              </div>
            ) : (
              <div className="flex-1 flex flex-col bg-slate-50 min-h-0">
                {/* Horizontal Tabs for Lots */}
                <div className="flex overflow-x-auto bg-white border-b border-slate-200 custom-scroll shadow-sm z-10 shrink-0">
                  {parkingLots.map(lot => (
                    <button
                      key={lot.lot_id} onClick={() => setActiveLotTab(lot.lot_id)}
                      className={`px-6 py-4 font-bold text-sm whitespace-nowrap border-b-4 transition-all ${
                        activeLotTab === lot.lot_id ? 'border-primary text-primary bg-blue-50/50' : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      {lot.name} <span className="ml-2 bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full text-[10px]">{lot.spaces?.length || 0}</span>
                    </button>
                  ))}
                </div>

                {/* THE NEW SHARED MAP COMPONENT */}
                <div className="flex-1 relative overflow-hidden">
                  {parkingLots.find(l => l.lot_id === activeLotTab) && (
                    <ParkingGridView 
                      lot={parkingLots.find(l => l.lot_id === activeLotTab)}
                      slots={parkingLots.find(l => l.lot_id === activeLotTab)?.spaces || []}
                      selectedSpaceId={selectedSpaceId}
                      handleSlotClick={(slot) => {
                         // Validation: Prevent clicking occupied spaces
                         if (slot.status?.toLowerCase() !== 'available') {
                            setErrorMessage(`Bay ${slot.space_code} is currently ${slot.status}. Please select an Available bay.`);
                            setShowErrorModal(true);
                            return;
                         }

                         // Validation: Prevent clicking invalid space types for the vehicle
                         const isMoto = vehicleInfo.vehicleType.toLowerCase().includes('motor');
                         const allowedCategories = isMoto ? ['General'] : ['General', 'Reserved', 'EV', 'Physician', 'PWD'];
                         if (!allowedCategories.includes(slot.space_type)) {
                            setErrorMessage(`A ${vehicleInfo.vehicleType} cannot be parked in a ${slot.space_type} bay.`);
                            setShowErrorModal(true);
                            return;
                         }

                         setSelectedSpaceId(slot.space_id); 
                         setSelectedSlotCode(slot.space_code);
                      }}
                    />
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* BOTTOM ACTION BAR (Now part of the document flow, sitting cleanly below the panels) */}
        <div className="mt-6 bg-white border border-slate-200 p-6 rounded-3xl shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-6">
             <div className="hidden sm:block">
               <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Target Vehicle</p>
               <p className="text-xl font-black font-mono text-slate-800">{vehicleInfo.plateNumber || 'WAITING...'}</p>
             </div>
             <div className="hidden sm:block w-px h-8 bg-slate-200"></div>
             <div>
               <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Target Bay</p>
               <p className={`text-xl font-black ${selectedSlotCode ? 'text-primary' : 'text-slate-300'}`}>{selectedSlotCode || 'UNASSIGNED'}</p>
             </div>
          </div>
          
          <button 
             onClick={confirmCheckIn} 
             disabled={!isReadyToConfirm || isSubmitting}
             className="w-full sm:w-auto px-12 py-4 rounded-2xl font-black text-lg transition-all flex items-center justify-center gap-3 disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200 disabled:shadow-none bg-emerald-500 hover:bg-emerald-600 text-white shadow-xl shadow-emerald-500/20 active:scale-95"
          >
             {isSubmitting ? <Loader2 className="animate-spin" size={24} /> : <Check size={24} strokeWidth={3} />}
             {isSubmitting ? 'PROCESSING...' : 'CONFIRM ENTRY'}
          </button>
        </div>

      </div>

      {/* TICKET / SUCCESS MODAL */}
      <Modal isOpen={showTicketModal} onClose={resetFormFields} size="md">
        <div className="bg-slate-50 rounded-2xl overflow-hidden">
          <div className="bg-emerald-500 p-6 text-center text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-10 rounded-full -mr-10 -mt-10 blur-2xl"></div>
            <Ticket size={48} className="mx-auto mb-3 text-emerald-100 drop-shadow-md" />
            <h2 className="text-3xl font-black tracking-tight drop-shadow-sm">Check-In Complete</h2>
            <p className="text-emerald-100 font-medium mt-1">Barrier lifted. Map updated.</p>
          </div>

          <div className="p-8 bg-white border-x border-slate-200 relative">
             <div className="absolute -left-3 top-1/2 w-6 h-6 bg-slate-50 rounded-full shadow-inner border-r border-slate-200"></div>
             <div className="absolute -right-3 top-1/2 w-6 h-6 bg-slate-50 rounded-full shadow-inner border-l border-slate-200"></div>
             
             <div className="text-center mb-8">
               <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Assigned Bay</p>
               <p className="text-6xl font-black text-primary tracking-tighter">{selectedSlotCode}</p>
               <p className="text-sm font-bold text-slate-500 mt-2 uppercase">{selectedLotName}</p>
             </div>

             <div className="space-y-4 border-t-2 border-dashed border-slate-100 pt-6">
                <div className="flex justify-between items-end">
                  <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">License Plate</span>
                  <span className="font-black font-mono text-xl text-slate-800">{vehicleInfo.plateNumber}</span>
                </div>
                <div className="flex justify-between items-end">
                  <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Type</span>
                  <span className="font-bold text-slate-700">{vehicleInfo.vehicleType}</span>
                </div>
                <div className="flex justify-between items-end">
                  <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Time</span>
                  <span className="font-bold text-slate-700">{new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                </div>
             </div>
          </div>

          <div className="p-6 bg-slate-50 flex gap-4 border-t border-slate-200">
             <button onClick={() => setShowPrintModal(true)} className="flex-1 py-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-700 hover:border-slate-300 hover:bg-slate-100 flex items-center justify-center gap-2 transition-colors"><Printer size={18}/> Print Ticket</button>
             <button onClick={resetFormFields} className="flex-1 py-3 bg-slate-800 text-white rounded-xl font-bold hover:bg-slate-900 transition-colors">Next Vehicle</button>
          </div>
        </div>
      </Modal>

      {/* ERROR MODAL */}
      <Modal isOpen={showErrorModal} onClose={() => setShowErrorModal(false)} size="sm">
        <div className="p-6 text-center">
          <div className="w-16 h-16 bg-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4"><ShieldCheck size={32} /></div>
          <h3 className="text-xl font-bold text-slate-800 mb-2">Notice</h3>
          <p className="text-slate-600 mb-6">{errorMessage}</p>
          <Button onClick={() => setShowErrorModal(false)} className="w-full">Close</Button>
        </div>
      </Modal>

      <PlateDetectionCamera isOpen={showCamera} onClose={() => setShowCamera(false)} onPlateDetected={(plate) => { 
        setVehicleInfo(prev => ({ ...prev, plateNumber: plate })); setShowCamera(false); handlePlateLookup(plate); 
      }} />
      <PrintingModal isOpen={showPrintModal} onClose={() => setShowPrintModal(false)} />
      </PageWrapper>
    </Layout>
  );
};

export default CheckIn;