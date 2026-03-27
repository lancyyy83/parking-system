import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import Layout from '../../components/Layout';
import PageWrapper from '../../components/PageWrapper';
import { Car, Printer, Bike, Truck, Check, Camera, ChevronDown, MapPin, ShieldCheck, Loader2, Ticket, Bus, AlertTriangle, ChevronLeft, ChevronRight, UserRoundCheck, Building } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Modal from '../../components/Modal';
import { Button } from "@/components/ui/button";
import PrintingModal from '@/components/PrintingModal';
import PlateDetectionCamera from '../../components/PlateDetectionCamera';
import { ParkingGridView } from '../ParkingMap/ParkingGridView';

interface VehicleInfo {
  vehicleType: string;
  plateNumber: string;
  brand: string;
  model: string;
  color: string;
  // 👉 NEW: Store tenant ownership data
  tenantId: number | null; 
}

interface VehicleTypeObj {
  type_id: number;
  type_name: string;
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

  const [pendingSpecialSpace, setPendingSpecialSpace] = useState<{ id: number, code: string, type: string } | null>(null);

  // 👉 UPDATED: State includes tenantId
  const [vehicleInfo, setVehicleInfo] = useState<VehicleInfo>({
    vehicleType: 'Car', plateNumber: '', brand: '', model: '', color: '', tenantId: null
  });

  const [parkingLots, setParkingLots] = useState<any[]>([]);
  const [vehicleTypesList, setVehicleTypesList] = useState<VehicleTypeObj[]>([]);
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

  // --- TAB SCROLLING LOGIC ---
  const tabsRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = useCallback(() => {
    if (tabsRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = tabsRef.current;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(Math.ceil(scrollLeft + clientWidth) < scrollWidth);
    }
  }, []);

  useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, [checkScroll, parkingLots]);

  const scrollTabs = (direction: 'left' | 'right') => {
    if (tabsRef.current) {
      const scrollAmount = 250; 
      tabsRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
      setTimeout(checkScroll, 350);
    }
  };

  // --- 1. LOAD DATA ---
  const loadData = useCallback(async () => {
    try {
      const token = sessionStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };

      const [lotsRes, spacesRes, typesRes] = await Promise.all([
        fetch(`${MAP_PATH}/parkinglots`, { headers }),
        fetch(`${MAP_PATH}/spaces`, { headers }),
        fetch(`${CHECKIN_PATH}/facility/vehicle-types`, { headers }).catch(() => null)
      ]);

      const lots = lotsRes.ok ? await lotsRes.json() : [];
      const spaces = spacesRes.ok ? await spacesRes.json() : [];

      const merged = Array.isArray(lots) ? lots.map((lot: any) => ({
        ...lot,
        spaces: Array.isArray(spaces) ? spaces.filter((s: any) => s.lot_id === lot.lot_id) : []
      })) : [];

      setParkingLots(merged);
      if (merged.length > 0 && activeLotTab === null) {
        setActiveLotTab(merged[0].lot_id);
      }

      if (typesRes && typesRes.ok) {
        const typesData = await typesRes.json();
        const vData = typesData.data || [];
        setVehicleTypesList(vData);
        if (vData.length > 0) setDynamicVehicleTypes(vData.map((t: any) => t.type_name));
      }
    } catch (err) {
      console.error('Failed to load data', err);
    }
  }, [activeLotTab, CHECKIN_PATH, MAP_PATH]);

  useEffect(() => { loadData(); }, [loadData]);

  // --- 2. FILTERING LOGIC (VISUAL GATE CHECKER) ---
  const processedLotsData = useMemo(() => {
    const selectedTypeId = vehicleTypesList.find(t => t.type_name === vehicleInfo.vehicleType)?.type_id;
    const selectedTypeIdNum = selectedTypeId ? Number(selectedTypeId) : null;

    return parkingLots.map(lot => {
      // 1. VISUAL MAP DATA: Send ALL valid spaces to the map so it can color them Red/Yellow/Orange
      const visualSpaces = (lot.spaces || []).filter((s: any) => {

        if (isReservedFlow) return s.space_id === reservedSpaceId;
        return ['General', 'Reserved', 'EV', 'Physician', 'ADA', 'PWD'].includes(s.space_type);
      });

      // 2. COUNTER LOGIC: Only count spots that this specific vehicle is actually allowed to park in

      const trulyAvailableCount = visualSpaces.filter((s: any) => {
        const isAvailable = (s.status || '').toLowerCase() === 'available';
        const dedicatedIdNum = s.dedicated_vehicle_type_id ? Number(s.dedicated_vehicle_type_id) : null;
        const matchesVehicleConstraint = !dedicatedIdNum || dedicatedIdNum === selectedTypeIdNum;
        const spaceTenantId = s.exclusive_tenant_id ? Number(s.exclusive_tenant_id) : null;
        const isTenantAllowed = !spaceTenantId || spaceTenantId === vehicleInfo.tenantId;
        return isAvailable && matchesVehicleConstraint && isTenantAllowed;
      }).length;
      return {
        ...lot,
        availableSpaces: visualSpaces, // 👉 Send everything to the map
        availableCount: trulyAvailableCount // 👉 Keep the header tab number accurate
      };
    });
  }, [parkingLots, vehicleInfo.vehicleType, vehicleInfo.tenantId, isReservedFlow, reservedSpaceId, vehicleTypesList]);

  const getVehicleIcon = (type: string) => {
    const t = type.toLowerCase();
    if (t.includes('motor') || t.includes('bike')) return <Bike size={24} className="mb-1" />;
    if (t.includes('truck')) return <Truck size={24} className="mb-1" />;
    if (t.includes('van') || t.includes('bus') || t.includes('amb')) return <Bus size={24} className="mb-1" />;
    return <Car size={24} className="mb-1" />;
  };

  // --- 3. AUTO-GRAB LOGIC ---
  const handlePlateLookup = async (plateToSearch?: string) => {
    const plate = plateToSearch || vehicleInfo.plateNumber.trim();
    if (!plate) return;
    setIsLoadingDetails(true);
    try {
      const headers = { 'Authorization': `Bearer ${sessionStorage.getItem('token')}` };

      // 1. Is it parked?
      const activeCheckRes = await fetch(`${CHECKIN_PATH}/active-status?plate=${encodeURIComponent(plate)}`, { headers }).catch(() => null);
      if (activeCheckRes && activeCheckRes.ok) {
        const { isParked, spaceCode } = await activeCheckRes.json();
        if (isParked) {
          setErrorMessage(`Vehicle ${plate} is already inside occupying bay ${spaceCode || 'Unknown'}.`);
          setShowErrorModal(true);
          setVehicleInfo(prev => ({ ...prev, plateNumber: '' }));
          setIsLoadingDetails(false);
          return;
        }
      }

      // 2. Does it have a reservation?
      const resResp = await fetch(`/api/reservations/by-plate?plate=${encodeURIComponent(plate)}`, { headers });
      if (resResp.ok) {
        const data = await resResp.json();
        const r = data?.reservation;

        if (r) {
          const now = new Date();
          const startTime = new Date(r.start_at);
          const endTime = r.end_time ? new Date(r.end_time) : null;
          const earlyBuffer = new Date(startTime.getTime() - 30 * 60000);

          if (now < earlyBuffer) {
            console.log("Future reservation detected. Treating as standard walk-in.");
          } else if (endTime && now > endTime) {
            setErrorMessage(`Reservation expired at ${endTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`);
            setShowErrorModal(true);
            setVehicleInfo(prev => ({ ...prev, plateNumber: '' }));
            setIsLoadingDetails(false);
            return;
          } else {
            setVehicleInfo({
              vehicleType: r.vehicle_type || 'Car',
              plateNumber: r.plate_number,
              brand: r.brand || '',
              model: r.model || '',
              color: r.color || '',
              tenantId: null
            });
            setReservedReservationId(r.reservation_id);
            setReservedSpaceId(r.space_id);
            setSelectedSpaceId(r.space_id);
            setSelectedSlotCode(r.space_code || '');
            setIsLoadingDetails(false);
            return;
          }
        }
      }

      // 3. Load standard vehicle info (and check tenant ownership)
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
            color: v.color || prev.color,
            // 👉 NEW: Save Tenant Ownership state
            tenantId: v.tenant_id ? Number(v.tenant_id) : null
          }));
        }
      }
    } catch (e) {
      console.error("Lookup failed", e);
    } finally {
      setIsLoadingDetails(false);
    }
  };

  useEffect(() => {
    if (!isReservedFlow) { setSelectedSpaceId(null); setSelectedSlotCode(''); }
  }, [vehicleInfo.vehicleType, isReservedFlow]);

  // --- 4. SUBMIT AND REFRESH HANDLER ---
  const confirmCheckIn = async () => {
    if (!isReadyToConfirm) return;
    setIsSubmitting(true);
    try {
      const token = sessionStorage.getItem('token');
      const payload = {
        vehicle: {
          plate_number: vehicleInfo.plateNumber.toUpperCase(),
          vehicle_type: vehicleInfo.vehicleType,
          brand: vehicleInfo.brand,
          model: vehicleInfo.model,
          color: vehicleInfo.color,
        },
        space_id: selectedSpaceId,
        reservation_id: reservedReservationId,
      };

      const res = await fetch(`${CHECKIN_PATH}/event`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to save check-in');
      }

      setShowTicketModal(true);
      await loadData();

    } catch (err: any) {
      setErrorMessage(err.message || 'Server error during check-in.');
      setShowErrorModal(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedLotName = parkingLots.find(l => l.spaces?.some((s: any) => s.space_id === selectedSpaceId))?.name || 'Unknown Lot';
  const currentLot = parkingLots.find(l => l.lot_id === activeLotTab);

  function resetFormFields() {
    setVehicleInfo({ vehicleType: dynamicVehicleTypes[0] || 'Car', plateNumber: '', brand: '', model: '', color: '', tenantId: null });
    setSelectedSpaceId(null); setSelectedSlotCode(''); setReservedReservationId(null); setReservedSpaceId(null); setShowTicketModal(false);
  }

  return (
    <Layout>
      <PageWrapper>
        <div className="w-full h-full flex flex-col pb-8">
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
                      // Allows A-Z, 0-9, spaces, AND hyphens
                      const sanitized = e.target.value.toUpperCase().replace(/[^A-Z0-9 -]/g, '').slice(0, 10);
                      // 👉 NEW: Clear tenantId if the user starts changing the plate
                      setVehicleInfo({ ...vehicleInfo, plateNumber: sanitized, tenantId: null });
                      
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
                
                {/* Status Badges */}
                {isReservedFlow && <div className="mt-4 bg-amber-50 text-amber-800 border border-amber-200 px-4 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2"><ShieldCheck size={18} /> Reservation Found & Locked</div>}
                
                {/* 👉 NEW: Show Tenant Badge */}
                {!isReservedFlow && vehicleInfo.tenantId && (
                    <div className="mt-4 bg-blue-50 text-blue-800 border border-blue-200 px-4 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2">
                        <Building size={18} /> Registered Tenant/Staff Vehicle
                    </div>
                )}
              </div>

              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex-1">
                <label className="text-xs font-bold tracking-widest text-slate-400 uppercase mb-4 block">Vehicle Type</label>
                <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-3 gap-3">
                  {dynamicVehicleTypes.map((type) => (
                    <button
                      key={type} onClick={() => setVehicleInfo({ ...vehicleInfo, vehicleType: type })} disabled={isReservedFlow}
                      className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all ${vehicleInfo.vehicleType === type ? 'bg-primary border-primary text-white shadow-md scale-[1.02]' : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-primary/50 disabled:opacity-50 disabled:hover:scale-100'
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
                  {/* --- SCROLLABLE TABS SECTION --- */}
                  <div className="relative bg-white border-b border-slate-200 shrink-0 flex items-center group">

                    {canScrollLeft && (
                      <button
                        onClick={() => scrollTabs('left')}
                        className="absolute left-0 z-10 p-2 h-full bg-gradient-to-r from-white via-white to-transparent flex items-center text-slate-400 hover:text-primary transition-colors"
                      >
                        <ChevronLeft size={24} className="bg-white rounded-full shadow-sm" />
                      </button>
                    )}

                    <div
                      ref={tabsRef}
                      onScroll={checkScroll}
                      className="flex overflow-x-auto no-scrollbar custom-scroll scroll-smooth flex-1"
                    >
                      {processedLotsData.map(lot => (
                        <button
                          key={lot.lot_id} onClick={() => setActiveLotTab(lot.lot_id)}
                          className={`group px-6 py-4 flex items-center gap-2 whitespace-nowrap border-b-4 transition-all ${activeLotTab === lot.lot_id ? 'border-primary text-primary bg-blue-50/30' : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                            }`}
                        >
                          <span className="font-bold text-sm">{lot.name}</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-black ${activeLotTab === lot.lot_id ? 'bg-primary text-white' : 'bg-slate-200 text-slate-600'
                            }`}>
                            {lot.availableCount}
                          </span>
                        </button>
                      ))}
                    </div>

                    {canScrollRight && (
                      <button
                        onClick={() => scrollTabs('right')}
                        className="absolute right-0 z-10 p-2 h-full bg-gradient-to-l from-white via-white to-transparent flex items-center text-slate-400 hover:text-primary transition-colors"
                      >
                        <ChevronRight size={24} className="bg-white rounded-full shadow-sm" />
                      </button>
                    )}
                  </div>

                  <div className="flex-1 relative overflow-hidden">
                    {parkingLots.find(l => l.lot_id === activeLotTab) && (
                      <ParkingGridView
                        lot={currentLot}
                        slots={currentLot?.spaces || []}
                        selectedSpaceId={selectedSpaceId}
                        handleSlotClick={(slot) => {
                          // 1. STRICT OCCUPIED CHECK
                          if (slot.status?.toLowerCase() !== 'available') {
                            setErrorMessage(`Bay ${slot.space_code} is currently ${slot.status || 'Occupied'}. Please select an empty bay.`);
                            setShowErrorModal(true);
                            return;
                          }

                          // 2. STRICT VEHICLE TYPE CONSTRAINT CHECK
                          const selectedTypeId = vehicleTypesList?.find(t => t.type_name === vehicleInfo.vehicleType)?.type_id;
                          const dedicatedId = slot.dedicated_vehicle_type_id ? Number(slot.dedicated_vehicle_type_id) : null;
                          const currentId = selectedTypeId ? Number(selectedTypeId) : null;

                          if (dedicatedId !== null && dedicatedId !== currentId) {
                            const requiredTypeName = vehicleTypesList?.find(t => t.type_id === dedicatedId)?.type_name || 'another vehicle class';
                            setErrorMessage(`Vehicle mismatch! Bay ${slot.space_code} is explicitly reserved for ${requiredTypeName}s. You are trying to park a ${vehicleInfo.vehicleType}.`);
                            setShowErrorModal(true);
                            return;
                          }

                          // 👉 3. HARD GATE CHECKER: STRICT TENANT CHECK
                          const spaceTenantId = slot.exclusive_tenant_id ? Number(slot.exclusive_tenant_id) : null;
                          if (spaceTenantId && spaceTenantId !== vehicleInfo.tenantId) {
                              setErrorMessage(`Access Denied! Bay ${slot.space_code} is exclusively assigned to a specific Clinic or Staff department. You cannot park a general vehicle here.`);
                              setShowErrorModal(true);
                              return;
                          }

                          // 4. ADA / PHYSICIAN CUSTOM MODAL
                          if (slot.space_type === 'ADA' || slot.space_type === 'PWD' || slot.space_type === 'Physician') {
                            setPendingSpecialSpace({
                              id: slot.space_id,
                              code: slot.space_code,
                              type: slot.space_type
                            });
                            return; // Stop here, wait for Modal confirmation
                          }

                          // 5. SUCCESSFUL NORMAL SELECTION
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

          {/* BOTTOM ACTION BAR */}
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
              disabled={!isReadyToConfirm || isSubmitting || isLoadingDetails}
              className="w-full sm:w-auto px-12 py-4 rounded-2xl font-black text-lg transition-all flex items-center justify-center gap-3 disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200 disabled:shadow-none bg-emerald-500 hover:bg-emerald-600 text-white shadow-xl shadow-emerald-500/20 active:scale-95"
            >
              {isSubmitting ? <Loader2 className="animate-spin" size={24} /> : <Check size={24} strokeWidth={3} />}
              {isSubmitting ? 'PROCESSING...' : 'CONFIRM ENTRY'}
            </button>
          </div>

        </div>

        {/* --- MODALS --- */}

        {/* 1. ADA / PHYSICIAN CONFIRMATION MODAL */}
        <Modal isOpen={!!pendingSpecialSpace} onClose={() => setPendingSpecialSpace(null)} size="sm">
          <div className="p-6 text-center">
            <div className="w-16 h-16 bg-amber-100 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-inner">
              <UserRoundCheck size={32} />
            </div>
            <h3 className="text-xl font-black text-slate-800 mb-2 uppercase tracking-wide">
              {pendingSpecialSpace?.type === 'Physician' ? 'Physician' : 'ADA'} Space Selected
            </h3>
            <p className="text-slate-600 mb-6 text-sm font-medium">
              Bay <span className="font-black text-slate-800 bg-slate-100 px-2 py-0.5 rounded">{pendingSpecialSpace?.code}</span> is strictly reserved for {pendingSpecialSpace?.type === 'Physician' ? 'Authorized Medical Personnel' : 'Persons with Disabilities'}.<br /><br />
              Has the driver presented a valid {pendingSpecialSpace?.type === 'Physician' ? 'Medical ID' : 'PWD ID'}?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setPendingSpecialSpace(null)}
                className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (pendingSpecialSpace) {
                    setSelectedSpaceId(pendingSpecialSpace.id);
                    setSelectedSlotCode(pendingSpecialSpace.code);
                  }
                  setPendingSpecialSpace(null);
                }}
                className="flex-1 py-3 bg-amber-500 text-white rounded-xl font-bold hover:bg-amber-600 shadow-md shadow-amber-500/20 transition-colors"
              >
                Verify & Assign
              </button>
            </div>
          </div>
        </Modal>

        {/* 2. TICKET / SUCCESS MODAL */}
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

              <div className="space-y-4 border-t-2 border-dashed border-slate-100 pt-6 text-left">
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
                  <span className="font-bold text-slate-700">{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              </div>
            </div>

            <div className="p-6 bg-slate-50 flex gap-4 border-t border-slate-200">
              <button
                onClick={() => setShowPrintModal(true)}
                className="flex-1 py-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-700 hover:border-slate-300 hover:bg-slate-100 flex items-center justify-center gap-2 transition-colors"
              >
                <Printer size={18} /> Print Ticket
              </button>
              <button onClick={resetFormFields} className="flex-1 py-3 bg-slate-800 text-white rounded-xl font-bold hover:bg-slate-900 transition-colors">Next Vehicle</button>
            </div>
          </div>
        </Modal>

        {/* 3. ERROR MODAL */}
        <Modal isOpen={showErrorModal} onClose={() => setShowErrorModal(false)} size="sm">
          <div className="p-6 text-center">
            <div className="w-16 h-16 bg-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4"><AlertTriangle size={32} /></div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">Notice</h3>
            <p className="text-slate-600 mb-6">{errorMessage}</p>
            <Button onClick={() => setShowErrorModal(false)} className="w-full">Close</Button>
          </div>
        </Modal>

        <PlateDetectionCamera isOpen={showCamera} onClose={() => setShowCamera(false)} onPlateDetected={(plate) => {
          setVehicleInfo(prev => ({ ...prev, plateNumber: plate, tenantId: null })); setShowCamera(false); handlePlateLookup(plate);
        }} />
        <PrintingModal
          isOpen={showPrintModal}
          onClose={() => {
            setShowPrintModal(false);
          }}
          plateNumber={vehicleInfo.plateNumber}
          vehicleType={vehicleInfo.vehicleType}
          spaceCode={selectedSlotCode}
          lotName={selectedLotName}
        />
      </PageWrapper>
    </Layout>
  );
};

export default CheckIn;