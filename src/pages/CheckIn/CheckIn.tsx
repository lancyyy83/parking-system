import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import { Car, Printer, Motorbike, Truck, Van, Check, ArrowLeft, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { useParking } from '../../context/ParkingContext';
import Modal from '../../components/Modal';
import { Button } from "@/components/ui/button"
import PageWrapper from '../../components/PageWrapper';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

// Defined locally to prevent Vite import errors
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
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [showPrintSuccess, setShowPrintSuccess] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const navigate = useNavigate();
  const { slots, checkIn } = useParking(); 
  
  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [vehicleInfo, setVehicleInfo] = useState<VehicleInfo>({
    vehicleType: 'Car',
    plateNumber: '',
    brand: '',
    model: '',
    color: '',
  });
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [spaces, setSpaces] = useState<any[]>([]);
  const [parkingLots, setParkingLots] = useState<any[]>([]);
  const [selectedLotId, setSelectedLotId] = useState<number | null>(null);
  const [selectedSpaceId, setSelectedSpaceId] = useState<number | null>(null);
  const [selectedSlotCode, setSelectedSlotCode] = useState<string>('');
  const [remarks, setRemarks] = useState('');
  const [plateError, setPlateError] = useState('');
  const isPlateValid = vehicleInfo.plateNumber.trim().length > 0 && !plateError;
  const isDetailsFilled = vehicleInfo.brand.trim().length > 0 && vehicleInfo.model.trim().length > 0 && vehicleInfo.color.trim().length > 0;
  const [reservedReservationId, setReservedReservationId] = useState<number | null>(null);
  const [reservedSpaceId, setReservedSpaceId] = useState<number | null>(null);

  // Port changed from 3000 to 5000 to match backend
  const API_BASE = "http://localhost:5000/api";

  const vehicleTypes: { type: VehicleType; icon: typeof Car; label: string }[] = [
    { type: 'Motorcycle', icon: Motorbike, label: 'Motorcycle' },
    { type: 'Car', icon: Car, label: 'Car' },
    { type: 'Van', icon: Van, label: 'Van' },
    { type: 'Truck', icon: Truck, label: 'Truck' },
  ];

  const getAllowedSpaceTypes = (vt: VehicleType) => {
    switch (vt) {
      case 'Motorcycle': return ['General'];
      case 'Car': return ['General', 'Reserved', 'EV'];
      case 'Van':
      case 'Truck': return ['General', 'Reserved'];
      default: return ['General'];
    }
  };

  const containerVariants = {
    hidden: {},
    show: { transition: { staggerChildren: 0.03 } }
  };

  const slotVariants = {
    hidden: { opacity: 0, scale: 0.6, y: 10 },
    show: { opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 18 } }
  };

  const getSlotStatusColor = (status: string) => {
    switch ((status || '').toLowerCase()) {
      case 'available': return 'bg-green-400 hover:bg-green-500';
      case 'occupied': return 'bg-red-500 hover:bg-red-600';
      case 'reserved': return 'bg-orange-500 hover:bg-orange-600';
      case 'maintenance': return 'bg-gray-700 hover:bg-gray-800';
      default: return 'bg-gray-300';
    }
  };

  const getSlotIcon = (space_type: string) => {
    switch (space_type) {
      case 'ADA': return <Motorbike size={18} />; 
      case 'EV': return <Car size={18} />;
      case 'Reserved': return <Car size={18} />;
      case 'General': return <Car size={18} />;
      default: return <Car size={18} />;
    }
  };

  const handlePrintReceipt = () => {
    const printContent = document.getElementById("receipt-content")?.innerHTML;
    if (!printContent) return;
    const originalContent = document.body.innerHTML;

    document.body.innerHTML = printContent;
    window.print();
    document.body.innerHTML = originalContent;
    window.location.reload();

    setShowPrintSuccess(true);
  };

  // 1. Fetch parking lots (with nested spaces)
  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${API_BASE}/parkinglots`);
        const data = await res.json();
        setParkingLots(data || []);
        setSpaces([]);
      } catch (err) {
        console.error('Failed to load parking lots', err);
      }
    };
    load();
  }, []);

  // 2. STRICT FILTERING: Only show the lot that matches the vehicle type exactly
  useEffect(() => {
    const matchingLot = parkingLots.find(
      (l) => String(l.vehicle_type).trim().toLowerCase() === String(vehicleInfo.vehicleType).trim().toLowerCase()
    );

    if (matchingLot) {
      setSelectedLotId(Number(matchingLot.lot_id));
      
      const allowedCategories = getAllowedSpaceTypes(vehicleInfo.vehicleType);
      const filteredSpaces = (matchingLot.spaces || []).filter((s: any) => {
        const status = String(s.status || '').toLowerCase();
        const isAvailable = status === 'available';
        const isReservedSelected = reservedSpaceId != null && Number(s.space_id) === Number(reservedSpaceId);
        // Show the reserved space if it’s the one assigned to the reservation
        return (isAvailable || isReservedSelected) && allowedCategories.includes(s.space_type);
      });
      
      setSpaces(filteredSpaces);
    } else {
      setSelectedLotId(null);
      setSpaces([]);
    }

    // Clear local selection if vehicle type changes,
    // but keep it if we're autofilling a reserved vehicle's assigned slot.
    if (reservedSpaceId == null) {
      setSelectedSpaceId(null);
      setSelectedSlotCode('');
      setSelectedSlot('');
    }
  }, [vehicleInfo.vehicleType, parkingLots]);

  const availableSlots = useMemo(() => {
    return spaces.map(s => ({
      id: s.space_id,
      code: s.space_code,
      type: s.space_type,
      status: s.status,
      raw: s,
    }));
  }, [spaces]);

  const handleNext = () => {
    if (currentStep === 1) {
      if (!vehicleInfo.plateNumber.trim()) {
        setErrorMessage('Please enter a plate number');
        setShowErrorModal(true);
        return;
      }
      // Prevent proceeding if plate validation failed
      if (plateError) {
        setErrorMessage(plateError);
        setShowErrorModal(true);
        return;
      }
      setCurrentStep(2);
      // auto-select first available slot for convenience
      if (!selectedSpaceId) {
        const firstAvailable = availableSlots.find(s => (s.status || '').toLowerCase() === 'available');
        if (firstAvailable) {
          setSelectedSpaceId(firstAvailable.id);
          setSelectedSlotCode(firstAvailable.code);
          setSelectedSlot(firstAvailable.code);
        }
      }
      // Reserved vehicle already has an assigned slot — skip slot selection.
      if (reservedReservationId != null && reservedSpaceId != null && selectedSlotCode) {
        setCurrentStep(3);
      } else {
        setCurrentStep(2);
      }
    } else if (currentStep === 2) {
      if (!selectedSpaceId) {
        setErrorMessage('Please select a parking slot');
        setShowErrorModal(true);
        return;
      }
      setCurrentStep(3);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      if (currentStep === 2 && selectedSpaceId) {
        // Just clear the visual selection. DO NOT touch the database!
        setSelectedSpaceId(null);
        setSelectedSlot('');
        setSelectedSlotCode('');
      }
      setCurrentStep((prev) => (prev - 1) as Step);
    }
  };

  const handleCheckIn = () => {
    setShowSummaryModal(true);
  };

  const confirmCheckIn = async () => {
    try {
      const payload = {
        vehicle: {
          plate_number: vehicleInfo.plateNumber,
          vehicle_type: vehicleInfo.vehicleType,
          brand: vehicleInfo.brand,
          model: vehicleInfo.model,
          color: vehicleInfo.color,
        },
        space_id: selectedSpaceId,
        event_type: 'Entry',
        occurred_at: new Date().toISOString(),
        reservation_id: reservedReservationId,
      };

      const res = await fetch(`${API_BASE}/checkinevent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      // Safely parse the response
      let data;
      try {
        data = await res.json();
      } catch (e) {
        data = { error: "Server error occurred. Please check your connection." };
      }

      if (!res.ok) {
        // Throw the exact error sent by Express (e.g., "Vehicle is already parked")
        throw new Error(data.error || 'Failed to save checkin');
      }

      // --- SUCCESS LOGIC ---
      checkIn(vehicleInfo, selectedSlotCode || '', remarks); 
      setShowSummaryModal(false);
      setSelectedSpaceId(null);
      setSelectedSlot('');
      setSelectedSlotCode('');
      setReservedReservationId(null);
      setReservedSpaceId(null);
      
      setVehicleInfo({
        vehicleType: 'Car',
        plateNumber: '',
        brand: '',
        model: '',
        color: '',
      });
      setCurrentStep(1); 
      
      setShowSuccessModal(true);

    } catch (err: any) {
      console.error(err);
      
      // Close summary, show the error
      setShowSummaryModal(false); 
      setErrorMessage(err.message || 'Failed to save check-in');
      setShowErrorModal(true);
      
      // Auto-reset to Step 1 and clear the slot so they can't force it through
      setSelectedSpaceId(null);
      setSelectedSlot('');
      setSelectedSlotCode('');
      setReservedReservationId(null);
      setReservedSpaceId(null);
      setCurrentStep(1);
    }
  };

  return (
    <Layout>
      <Breadcrumb className="mb-4">
        <BreadcrumbList className="text-sm">
          <BreadcrumbItem>
            <BreadcrumbLink 
              href="/dashboard"
              className="text-blue-500/80 hover:text-blue-600 transition-colors"
            >
              Dashboard
            </BreadcrumbLink>
          </BreadcrumbItem>

          <BreadcrumbSeparator className="text-blue-600" />

          <BreadcrumbItem>
            <BreadcrumbPage className="font-medium text-blue-600">
              Check-In
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <PageWrapper>
      <div className="w-full max-w-8xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Vehicle Check-In</h1>
          <p className="text-gray-600">Register a new vehicle entry</p>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center gap-8 mb-8">
          {[1, 2, 3].map((step) => (
            <div key={step} className="flex items-center">
              <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                  step < currentStep ? 'bg-green-500 border-green-500 text-white' : step === currentStep ? 'bg-gray-900 border-gray-900 text-white' : 'bg-white border-gray-300 text-gray-400'
                }`}>
                {step < currentStep ? <Check size={20} /> : step}
              </div>
              <span className={`ml-2 font-medium ${step <= currentStep ? 'text-gray-900' : 'text-gray-400'}`}>
                {step === 1 ? 'Vehicle Info' : step === 2 ? 'Select Slot' : 'Confirm'}
              </span>
              {step < 3 && (
                <div className={`w-16 h-0.5 mx-4 ${step < currentStep ? 'bg-green-500' : 'bg-gray-300'}`} />
              )}
            </div>
          ))}
        </div>

        <div>
          {currentStep === 1 && (
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-6">Vehicle Information</h2>
              <div className="mb-6">
                <label className="block text-base font-medium text-gray-700 mb-3">Vehicle Type *</label>
                <div className="grid grid-cols-4 gap-4">
                  {vehicleTypes.map(({ type, icon: Icon, label }) => (
                    <button key={type} onClick={() => setVehicleInfo({ ...vehicleInfo, vehicleType: type })}
                      className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all cursor-pointer ${
                        vehicleInfo.vehicleType === type ? 'border-gray-900 bg-gray-50' : 'border-gray-200 hover:border-gray-300'
                      }`}>
                      <Icon size={24} className="text-gray-700" />
                      <span className="text-base font-medium text-gray-700">{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-4">
                <label className="block text-base font-medium text-gray-700 mb-2">Plate Number *</label>
                <input type="text" value={vehicleInfo.plateNumber}
                  onChange={(e) => {
                    // sanitize: uppercase, allow letters, numbers and spaces, limit to 10 chars
                    const raw = e.target.value.toUpperCase();
                    const sanitized = raw.replace(/[^A-Z0-9 ]/g, '').slice(0, 10);
                    setVehicleInfo({ ...vehicleInfo, plateNumber: sanitized });
                    // validation: require at least one digit; max length enforced by slice
                    if (!sanitized) {
                      setPlateError('');
                    } else if (!/\d/.test(sanitized)) {
                      setPlateError('Plate number must include digit lalove, include ikaw digit mwa');
                    } else {
                      setPlateError('');
                    }
                  }}
                  onBlur={async () => {
                    const plate = vehicleInfo.plateNumber;
                  onChange={(e) => setVehicleInfo({ ...vehicleInfo, plateNumber: e.target.value.toUpperCase() })}
onBlur={async () => {
                    const plate = vehicleInfo.plateNumber.trim();
                    if (!plate) return;

                    // 1) Reserved vehicle lookup (active reservation)
                    try {
                      const rr = await fetch(`${API_BASE}/reservations/by-plate?plate=${encodeURIComponent(plate)}`);
                      if (rr.ok) {
                        const data = await rr.json();
                        const rsv = data?.reservation;
                        if (rsv) {
                          setVehicleInfo((prev) => ({
                            ...prev,
                            vehicleType: (rsv.vehicle_type as VehicleType) || prev.vehicleType,
                            brand: rsv.brand || prev.brand || '',
                            model: rsv.model || prev.model || '',
                            color: rsv.color || prev.color || '',
                          }));

                          // Auto-select reserved slot so Step 2 shows the correct slot
                          if (rsv.space_id != null) setSelectedSpaceId(Number(rsv.space_id));
                          if (rsv.space_code) {
                            setSelectedSlotCode(String(rsv.space_code));
                            setSelectedSlot(String(rsv.space_code));
                          }
                          setReservedReservationId(rsv.reservation_id != null ? Number(rsv.reservation_id) : null);
                          setReservedSpaceId(rsv.space_id != null ? Number(rsv.space_id) : null);
                          return;
                        }
                      }
                    } catch (err) {
                      console.error('failed to lookup reservation by plate', err);
                    }

                    // 2) Fallback: known vehicle lookup
                    try {
                      const r = await fetch(`${API_BASE}/vehicles?plate=${encodeURIComponent(plate)}`);
                      const rows = await r.json();
                      if (rows?.length > 0) {
                        const v = rows[0];
                        setVehicleInfo((prev) => ({
                          ...prev,
                          brand: v.brand || '',
                          model: v.model || '',
                          color: v.color || '',
                          vehicleType: (v.vehicle_type as VehicleType) || prev.vehicleType,
                        }));
                      }
                    } catch (err) {
                      console.error('failed to lookup plate', err);
                    }
                  }}
                  maxLength={10}
                  inputMode="text"
                  pattern="[A-Z0-9 ]{1,10}"
                  aria-invalid={!!plateError}
                  className="w-full px-4 py-2 text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900"
                  placeholder="ABC 1234"
                />
                {plateError ? (
                  <p className="text-base text-red-600 mt-1">{plateError}</p>
                ) : (
                  <p className="text-base text-gray-500 mt-1">Allowed: letters, numbers, spaces.</p>
                )}
              </div>

              <div className="mb-4">
                <label className="block text-base font-medium text-gray-700 mb-2">Brand</label>
                <input type="text" value={vehicleInfo.brand} onChange={(e) => setVehicleInfo({ ...vehicleInfo, brand: e.target.value })}
                  className="w-full px-4 py-2 text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900" placeholder="Toyota" />
              </div>

              <div className="mb-4">
                <label className="block text-base font-medium text-gray-700 mb-2">Model</label>
                <input type="text" value={vehicleInfo.model} onChange={(e) => setVehicleInfo({ ...vehicleInfo, model: e.target.value })}
                  className="w-full px-4 py-2 text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900" placeholder="Vios" />
              </div>

              <div className="mb-6">
                <label className="block text-base font-medium text-gray-700 mb-2">Color</label>
                <input type="text" value={vehicleInfo.color} onChange={(e) => setVehicleInfo({ ...vehicleInfo, color: e.target.value })}
                  className="w-full px-4 py-2 text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900" placeholder="Silver" />
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">Select Parking Slot</h2>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Vehicle Type</label>
                <div className="px-3 py-2 border rounded-lg mb-2 bg-gray-50">{vehicleInfo.vehicleType}</div>
                <p className="text-sm text-gray-600">
                  Assigned Lot: {selectedLotId ? (parkingLots.find(l => Number(l.lot_id) === Number(selectedLotId))?.name ?? '—') : 'No matching lot found.'}
                </p>
                <p className="text-gray-600 mt-2">
                  Available slots ({availableSlots.filter(s => (s.status || '').toLowerCase() === 'available').length} available)
                </p>
              </div>
              
              {availableSlots.length === 0 ? (
                <div className="bg-red-50 border border-red-200 p-6 rounded-lg text-center">
                  <p className="text-red-600 font-bold">No {vehicleInfo.vehicleType} Slots Found</p>
                  <p className="text-red-500 text-sm mt-1">Please ensure a parking lot is assigned to this vehicle type.</p>
                </div>
              ) : (
                <motion.div
                  className="grid gap-2"
                  variants={containerVariants}
                  initial="hidden"
                  animate="show"
                  style={{ gridTemplateColumns: `repeat(12, minmax(0, 1fr))` }}
                >
                  {availableSlots.map((slot) => (
                    <motion.button
                      variants={slotVariants}
                      whileHover={{ scale: (slot.status === 'occupied' || slot.status === 'reserved') ? 1.2 : 1 }}
                      whileTap={{ scale: (slot.status === 'occupied' || slot.status === 'reserved') ? 0.9 : 1 }}
                      key={slot.id}
                      onClick={() => {
                        // 1. Only allow clicking if available
                        if ((slot.status || '').toLowerCase() !== 'available') {
                          setErrorMessage(`You cannot park here. This space is currently ${slot.status.toLowerCase()}.`);
                          setShowErrorModal(true);
                          return;
                        }
                        // 2. ONLY visual selection. Backend handles DB changes.
                        setSelectedSpaceId(slot.id);
                        setSelectedSlotCode(slot.code);
                        setSelectedSlot(slot.code);
                      }}
                      disabled={(slot.status || '').toLowerCase() !== 'available'}
                      className={`aspect-square rounded-lg text-white font-medium text-base transition-all duration-200 transform-gpu flex items-center justify-center ${getSlotStatusColor(
                          slot.status
                        )} ${selectedSpaceId === slot.id ? 'ring-4 ring-green-600 ring-offset-2 ring-offset-green-100 shadow-lg' : ''}`}
                      title={`${slot.code} - ${slot.status}`}
                    >
                        <div className="flex flex-col items-center gap-1">
                          {getSlotIcon(slot.type)}
                          <span className="text-sm font-semibold">{slot.code}</span>
                        </div>
                    </motion.button>
                  ))}
                </motion.div>
              )}
            </div>
          )}

          

          <div className="flex items-center justify-end gap-4 mt-8">
            {currentStep < 3 ? (
                <button
                onClick={handleNext}
                disabled={(currentStep === 1 && (!isPlateValid)) || (currentStep === 2 && (!selectedSpaceId || availableSlots.length === 0))}
                className="px-6 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                Next <ArrowRight size={18} />
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Inline confirmation + receipt panels when on Confirm step */}
      {currentStep === 3 && (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Confirm Check-In</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-gray-600">Vehicle Type</span><span className="font-medium">{vehicleInfo.vehicleType}</span></div>
              <div className="flex justify-between"><span className="text-gray-600">Plate Number</span><span className="font-medium">{vehicleInfo.plateNumber}</span></div>
              <div className="flex justify-between"><span className="text-gray-600">Brand / Model</span><span className="font-medium">{vehicleInfo.brand || '-'} {vehicleInfo.model || ''}</span></div>
              <div className="flex justify-between"><span className="text-gray-600">Color</span><span className="font-medium">{vehicleInfo.color || '-'}</span></div>
              <div className="flex justify-between"><span className="text-gray-600">Parking Slot</span><span className="font-medium">{selectedSlotCode}</span></div>
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Remarks (Optional)</label>
              <textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={3}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900" placeholder="Notes..." />
            </div>

            <div className="mt-6 text-sm text-gray-500">Press Confirm on the receipt to finalize.</div>
          </div>

          <div id="receipt-content" className="bg-gray-50 rounded-xl p-6 border border-gray-200">
            <div className="text-center border-b-2 border-dashed border-gray-300 pb-4 mb-6">
              <h2 className="font-black text-xl text-gray-900">PARKING RECEIPT</h2>
              <p className="text-[10px] text-gray-400 uppercase mt-1">Transaction Summary</p>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between uppercase"><span>Plate Number</span><span className="font-bold">{vehicleInfo.plateNumber}</span></div>
              <div className="flex justify-between uppercase"><span>Slot Code</span><span className="font-bold">{selectedSlotCode}</span></div>
              <div className="flex justify-between border-t border-gray-200 pt-3"><span>Date</span><span>{new Date().toLocaleString()}</span></div>
              {remarks && <div className="flex justify-between"><span>Remarks</span><span className="font-medium">{remarks}</span></div>}
              <div className="flex justify-between font-black text-xl border-t-2 border-dashed border-gray-300 pt-6 mt-6">
                <span>NOTE</span>
                <span className="text-sm font-normal">Keep this for your records</span>
              </div>
            </div>

            <div className="border-t border-dashed border-gray-300 my-4 no-print">
              <div className="flex gap-4">
                <button onClick={() => { setSelectedSpaceId(null); setCurrentStep(2); }}
                  className="flex-1 px-4 py-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 text-sm">Cancel</button>

                <button onClick={handlePrintReceipt} className="flex-1 bg-blue-600 text-white rounded-lg flex items-center justify-center hover:bg-blue-700 text-sm"><Printer size={16} /></button>

                <button
                  onClick={confirmCheckIn}
                  disabled={!isPlateValid || !selectedSpaceId}
                  className={`flex-1 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm ${(!isPlateValid || !selectedSpaceId) ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
                  Confirm
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Back button below the panels */}
      {currentStep > 1 && (
        <div className="mt-4 flex justify-end">
          <button onClick={handleBack} className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2">
            <ArrowLeft size={18} /> Back
          </button>
        </div>
      )}
      <Modal isOpen={showErrorModal} onClose={() => setShowErrorModal(false)}>
        <div className="text-center">
          <div className="flex items-center justify-center w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full">
            <span className="text-red-600 text-2xl font-bold">!</span>
          </div>
          <h2 className="text-xl font-bold mb-2">Error</h2>
          <p className="text-gray-600 mb-6">{errorMessage}</p>
          <Button onClick={() => setShowErrorModal(false)} variant="modalButton" size="xl">OK</Button>
        </div>
      </Modal>

      

      <Modal isOpen={showSuccessModal} onClose={() => { setShowSuccessModal(false); setCurrentStep(1); }}>
        <div className="text-center">
          <div className="flex items-center justify-center w-16 h-16 mx-auto mb-4 bg-green-100 rounded-full"><Check size={32} className="text-green-600" /></div>
          <h2 className="text-xl font-bold mb-2">Check-In Successful</h2>
          <button onClick={() => { setShowSuccessModal(false); setCurrentStep(1); }} className="px-6 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 cursor-pointer">Continue</button>
        </div>
      </Modal>
      </PageWrapper>
    </Layout>
  );
};

export default CheckIn;