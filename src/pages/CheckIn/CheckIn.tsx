import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import { Car, Printer, Motorbike, Truck, Van, Check, ArrowLeft, ArrowRight, LogIn, Clock, Camera } from 'lucide-react';
import { motion } from 'framer-motion';
import { useParking } from '../../context/ParkingContext';
import Modal from '../../components/Modal';
import { Button } from "@/components/ui/button";
import PrintingModal from '@/components/PrintingModal';
import PageWrapper from '../../components/PageWrapper';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

import PlateDetectionCamera from '../../components/PlateDetectionCamera';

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
  const [showCamera, setShowCamera] = useState(false);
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
  
  // Reservation specific states
  const [reservedReservationId, setReservedReservationId] = useState<number | null>(null);
  const [reservedSpaceId, setReservedSpaceId] = useState<number | null>(null);
  
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  
  //real-time clock update for header
  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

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

  const [printStatus, setPrintStatus] = useState<'printing' | 'success'>('printing');

  const handlePrintReceipt = () => {
    setShowPrintModal(true);
  };

  // 1. Fetch parking lots (with nested spaces)
  useEffect(() => {
    const load = async () => {
      try {
        const token = sessionStorage.getItem('token');
        const res = await fetch(`${API_BASE}/parkinglots`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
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
      let filteredSpaces: any[] = [];

      if (isReservedFlow) {
        // only keep the reserved slot in the list so user can't switch
        const reserved = (matchingLot.spaces || []).find(
          (s: any) => Number(s.space_id) === Number(reservedSpaceId)
        );
        if (reserved) filteredSpaces = [reserved];
      } else {
        filteredSpaces = (matchingLot.spaces || []).filter((s: any) => {
          const status = String(s.status || '').toLowerCase();
          const isAvailable = status === 'available';
          return isAvailable && allowedCategories.includes(s.space_type);
        });
      }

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
  }, [vehicleInfo.vehicleType, parkingLots, reservedSpaceId]);

  const isReservedFlow = reservedReservationId != null && reservedSpaceId != null;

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

      // if a reservation was already fetched, pre-select its slot
      if (reservedReservationId != null && reservedSpaceId != null) {
        setSelectedSpaceId(reservedSpaceId);
        setSelectedSlotCode(selectedSlotCode || '');
        setSelectedSlot(selectedSlotCode || '');
        // go to slot selection so user sees it, but lock it
        setCurrentStep(2);
        return;
      }

      // move on to slot selection and pick the first available by default
      setCurrentStep(2);
      if (!selectedSpaceId) {
        const firstAvailable = availableSlots.find(
          (s) => (s.status || '').toLowerCase() === 'available'
        );
        if (firstAvailable) {
          setSelectedSpaceId(firstAvailable.id);
          setSelectedSlotCode(firstAvailable.code);
          setSelectedSlot(firstAvailable.code);
        }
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
      if (currentStep === 2 && selectedSpaceId && !isReservedFlow) {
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
        event_type: 'Entry',
        occurred_at: new Date().toISOString(),
        reservation_id: reservedReservationId,
        remarks: remarks || null,
      };

      const res = await fetch(`${API_BASE}/checkinevent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '', 
        },
        body: JSON.stringify(payload),
      });

      let data;
      try {
        data = await res.json();
      } catch (e) {
        data = { error: "Server error occurred. Please check your connection." };
      }

      if (!res.ok) {
        throw new Error(data.error || 'Failed to save check-in');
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

      setShowSummaryModal(false); 
      setErrorMessage(err.message || 'Failed to save check-in');
      setShowErrorModal(true);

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
        {/* Header */}
        <div className="mb-8 flex items-center gap-4">

          {/* Icon */}
          <div className="p-3 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl shadow-md">
            <LogIn className="w-8 h-8 text-white" />
          </div>

          {/* Title */}
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-1">Vehicle Check-In</h1>
            <p className="text-gray-600">Register a new vehicle entry</p>
          </div>

          {/* Clock */}
          <div className="ml-auto flex items-center gap-3 bg-gradient-to-br from-blue-50 to-white px-4 py-2 rounded-lg border border-blue-200 shadow-md">
            <Clock className="text-blue-600" size={18} />
            <span className="font-mono font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
              {currentTime.toLocaleTimeString()}
            </span>
          </div>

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
            <div className="space-y-10">
              <div className="mb-6">
                <h2 className="text-3xl font-extrabold text-gray-900">Check-In</h2>
                <p className="text-gray-500 text-sm mt-1">Add your vehicle details to continue.</p>
              </div>

              {/* Vehicle Type */}
              <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
                <label className="text-lg font-semibold text-gray-700 mb-4 block">Vehicle Type *</label>
                <div className="grid grid-cols-4 gap-6">
                  {vehicleTypes.map(({ type, icon: Icon, label }) => (
                    <button
                      key={type}
                      onClick={() => setVehicleInfo({ ...vehicleInfo, vehicleType: type })}
                      className={`flex flex-col items-center justify-center p-5 rounded-xl transition-all duration-200 cursor-pointer
                        ${vehicleInfo.vehicleType === type
                          ? 'bg-gradient-to-tr from-blue-500 to-cyan-500 text-white shadow-xl transform scale-105'
                          : 'bg-gray-50 text-gray-700 hover:bg-gray-100 hover:shadow-md'}
                      `}
                    >
                      <Icon size={32} className="mb-2" />
                      <span className="font-medium">{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Plate Number */}
              <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
                <label className="text-lg font-semibold text-gray-700 mb-2 block">Plate Number *</label>
                <div className='relative'>
                  <input
                    type="text"
                    value={vehicleInfo.plateNumber}
                    onChange={(e) => {
                      const raw = e.target.value.toUpperCase();
                      const sanitized = raw.replace(/[^A-Z0-9 ]/g, '').slice(0, 10);
                      setVehicleInfo({ ...vehicleInfo, plateNumber: sanitized });
                      
                      // clear reservation/vehicle data if user edits plate
                      if (reservedReservationId != null) {
                        setReservedReservationId(null);
                        setReservedSpaceId(null);
                        setSelectedSlot('');
                        setSelectedSlotCode('');
                      }
                      // Reset vehicle details while typing so it can re-fetch correctly
                      setVehicleInfo((prev) => ({
                        ...prev,
                        brand: '',
                        model: '',
                        color: '',
                      }));

                      if (!sanitized) setPlateError('');
                      else if (!/\d/.test(sanitized)) setPlateError('Plate number must include at least one digit');
                      else setPlateError('');
                    }}
                    onBlur={async () => {
                      const plate = vehicleInfo.plateNumber.trim();
                      if (!plate) return;
                      try {
                        const token = sessionStorage.getItem('token');
                        const headers = { 'Authorization': `Bearer ${token}` };

                        // 1. FIRST: Check for an active reservation
                        const resResp = await fetch(`${API_BASE}/reservations/by-plate?plate=${encodeURIComponent(plate)}`, { headers });
                        if (resResp.ok) {
                          const body = await resResp.json();
                          const r = body?.reservation;
                          if (r) {
                            // Reservation found! Auto-fill everything including the slot.
                            setVehicleInfo((prev) => ({
                              ...prev,
                              vehicleType: (r.vehicle_type as VehicleType) || prev.vehicleType,
                              brand: r.brand || prev.brand,
                              model: r.model || prev.model,
                              color: r.color || prev.color,
                            }));
                            setReservedReservationId(r.reservation_id);
                            setReservedSpaceId(r.space_id);
                            setSelectedSpaceId(r.space_id);
                            setSelectedSlotCode(r.space_code || '');
                            setSelectedSlot(r.space_code || '');
                            return; // Stop here, we don't need to do the vehicle lookup
                          }
                        }

                        // 2. SECOND: If no reservation, check if vehicle just exists in DB (Returning Walk-in)
                        const vehResp = await fetch(`${API_BASE}/checkin/vehicles?plate=${encodeURIComponent(plate)}`, { headers });
                        if (vehResp.ok) {
                          const vehData = await vehResp.json();
                          if (vehData && vehData.length > 0) {
                            const v = vehData[0]; // Get the matching vehicle
                            // Auto-fill just the vehicle details (leave slot empty for manual selection)
                            setVehicleInfo((prev) => ({
                              ...prev,
                              vehicleType: (v.vehicle_type as VehicleType) || prev.vehicleType,
                              brand: v.brand || prev.brand,
                              model: v.model || prev.model,
                              color: v.color || prev.color,
                            }));
                          }
                        }
                        
                      } catch (e) {
                        console.error('Lookup failed', e);
                      }
                    }}
                    placeholder="ABC 1234"
                    className="w-full px-5 py-4 text-lg border border-gray-300 rounded-2xl shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 placeholder-gray-400 transition-all"
                    />
                    
                    
                  {plateError ? (
                    <p className="text-sm text-red-600 mt-1">{plateError}</p>
                  ) : (
                    <p className="text-sm text-gray-500 mt-1">Allowed: letters, numbers, spaces</p>
                    )}
                    
                  <button
                    onClick={() => setShowCamera(true)}
                    className="absolute right-3 top-8 -translate-y-1/2 px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium flex items-center justify-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    Scan
                  </button>
                
                </div>
                  
              </div>

              {/* Brand / Model / Color */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
                  <label className="text-lg font-semibold text-gray-700 mb-2 block">Brand</label>
                  <input
                    type="text"
                    value={vehicleInfo.brand}
                    onChange={(e) => setVehicleInfo({ ...vehicleInfo, brand: e.target.value })}
                    placeholder="Toyota"
                    className="w-full px-5 py-4 text-lg border border-gray-300 rounded-2xl shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 placeholder-gray-400 transition-all"
                  />
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
                  <label className="text-lg font-semibold text-gray-700 mb-2 block">Model</label>
                  <input
                    type="text"
                    value={vehicleInfo.model}
                    onChange={(e) => setVehicleInfo({ ...vehicleInfo, model: e.target.value })}
                    placeholder="Vios"
                    className="w-full px-5 py-4 text-lg border border-gray-300 rounded-2xl shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 placeholder-gray-400 transition-all"
                  />
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
                  <label className="text-lg font-semibold text-gray-700 mb-2 block">Color</label>
                  <input
                    type="text"
                    value={vehicleInfo.color}
                    onChange={(e) => setVehicleInfo({ ...vehicleInfo, color: e.target.value })}
                    placeholder="Silver"
                    className="w-full px-5 py-4 text-lg border border-gray-300 rounded-2xl shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 placeholder-gray-400 transition-all"
                  />
                </div>
              </div>
            </div>
          )}

          {currentStep === 2 && (
          <div className="space-y-6">
            {/* Header */}
            <div>
              <h2 className="text-3xl font-extrabold text-gray-900 mb-1">Select Parking Slot</h2>
              <p className="text-gray-500 text-sm">Pick an available slot for your {vehicleInfo.vehicleType}.</p>
            </div>

            {/* Vehicle & Lot Info */}
            <div className="flex flex-wrap gap-4 bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
              <div className="flex-1 min-w-[150px]">
                <span className="block text-gray-600 font-semibold mb-1">Vehicle Type</span>
                <div className="px-4 py-2 bg-gray-50 rounded-xl font-medium">{vehicleInfo.vehicleType}</div>
              </div>
              <div className="flex-1 min-w-[150px]">
                <span className="block text-gray-600 font-semibold mb-1">Assigned Lot</span>
                <div className="px-4 py-2 bg-gray-50 rounded-xl font-medium">
                  {selectedLotId ? (parkingLots.find(l => Number(l.lot_id) === Number(selectedLotId))?.name ?? '—') : 'No matching lot found.'}
                </div>
              </div>
              <div className="flex-1 min-w-[150px]">
                <span className="block text-gray-600 font-semibold mb-1">Available Slots</span>
                <div className="px-4 py-2 bg-gray-50 rounded-xl font-medium">
                  {availableSlots.filter(s => (s.status || '').toLowerCase() === 'available').length} available
                </div>
              </div>
            </div>

            {/* Slots Grid */}
            {availableSlots.length === 0 ? (
              <div className="bg-red-50 border border-red-200 p-6 rounded-2xl text-center shadow-inner">
                <p className="text-red-600 font-bold text-lg">No {vehicleInfo.vehicleType} Slots Found</p>
                <p className="text-red-500 text-sm mt-1">Please ensure a parking lot is assigned to this vehicle type.</p>
              </div>
            ) : (
              <motion.div
                className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
                variants={containerVariants}
                initial="hidden"
                animate="show"
              >
                {availableSlots.map((slot) => {
                  const status = (slot.status || '').toLowerCase();
                  const isAvailable = status === 'available';
                  const isSelected = selectedSpaceId === slot.id;

                  const statusColors: Record<string, string> = {
                    available: 'bg-green-100 text-green-800',
                    occupied: 'bg-red-100 text-red-800',
                    reserved: 'bg-orange-100 text-orange-800',
                    maintenance: 'bg-gray-200 text-gray-700',
                  };

                  return (
                    <motion.div
                      key={slot.id}
                      variants={slotVariants}
                      whileHover={{ scale: isAvailable ? 1.05 : 1, y: isAvailable ? -3 : 0 }}
                      whileTap={{ scale: isAvailable ? 0.95 : 1 }}
                      className={`relative flex flex-col items-center justify-center p-6 rounded-2xl shadow-lg cursor-pointer transition-all duration-200 bg-white ${
                        isSelected ? 'ring-4 ring-green-500' : ''
                      }`}
                      onClick={() => {
                        if (isReservedFlow) return; // don't allow changing when reservation exists
                        if (!isAvailable) {
                          setErrorMessage(`You cannot park here. This space is currently ${slot.status.toLowerCase()}.`);
                          setShowErrorModal(true);
                          return;
                        }
                        setSelectedSpaceId(slot.id);
                        setSelectedSlotCode(slot.code);
                        setSelectedSlot(slot.code);
                      }}
                    >
                      {/* Top status badge */}
                      <div
                        className={`absolute top-3 right-3 px-2 py-1 rounded-full text-xs font-bold ${statusColors[status]}`}
                      >
                        {slot.status.toUpperCase()}
                      </div>

                      {/* Icon */}
                      <div className="mb-2">
                        {{
                          Motorcycle: <Motorbike size={32} className="text-gray-700" />,
                          Car: <Car size={32} className="text-gray-700" />,
                          Van: <Van size={32} className="text-gray-700" />,
                          Truck: <Truck size={32} className="text-gray-700" />,
                        }[vehicleInfo.vehicleType] || <Car size={32} />}
                      </div>

                      {/* Slot Code */}
                      <span className="text-lg font-bold text-gray-800">{slot.code}</span>

                      {/* Type */}
                      <span className="text-sm text-gray-500">{slot.type}</span>
                    </motion.div>
                  );
                })}
              </motion.div>
            )}
          </div>
        )}

          <div className="flex items-center justify-end gap-4 mt-8">
            {currentStep < 3 ? (
                <button
                  onClick={handleNext}
                  disabled={(currentStep === 1 && (!isPlateValid)) || (currentStep === 2 && (!selectedSpaceId || availableSlots.length === 0))}
                  className="group relative overflow-hidden px-7 py-3 rounded-xl font-semibold text-white flex items-center gap-2
                  bg-gradient-to-r from-emerald-400 to-green-300
                  hover:from-emerald-600 hover:to-green-700
                  shadow-lg hover:shadow-xl
                  transition-all duration-200
                  
                  disabled:bg-none
                  disabled:bg-gray-300
                  disabled:text-gray-500
                  disabled:shadow-none
                  disabled:hover:from-gray-300
                  disabled:hover:to-gray-300
                  disabled:cursor-not-allowed"
                >
                  <span className="relative z-10 flex items-center gap-2">
                    Next
                    <ArrowRight
                      size={18}
                      className="transition-transform duration-200 group-hover:translate-x-1 group-disabled:translate-x-0"
                    />
                  </span>
                </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Inline confirmation + receipt panels when on Confirm step */}
      {currentStep === 3 && (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
    {/* Confirmation Panel */}
    <motion.div
      className="bg-white rounded-2xl p-6 shadow-lg border border-gray-200"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <h3 className="text-2xl font-extrabold text-gray-900 mb-4">Confirm Check-In</h3>
      <div className="space-y-3 text-sm text-gray-700">
        <div className="flex justify-between">
          <span className="font-medium">Vehicle Type</span>
          <span className="font-semibold">{vehicleInfo.vehicleType}</span>
        </div>
        <div className="flex justify-between">
          <span className="font-medium">Plate Number</span>
          <span className="font-semibold">{vehicleInfo.plateNumber}</span>
        </div>
        <div className="flex justify-between">
          <span className="font-medium">Brand / Model</span>
          <span className="font-semibold">{vehicleInfo.brand || '-'} {vehicleInfo.model || ''}</span>
        </div>
        <div className="flex justify-between">
          <span className="font-medium">Color</span>
          <span className="font-semibold">{vehicleInfo.color || '-'}</span>
        </div>
        <div className="flex justify-between">
          <span className="font-medium">Parking Slot</span>
          <span className="font-semibold">{selectedSlotCode}</span>
        </div>
      </div>

      <div className="mt-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">Remarks (Optional)</label>
        <textarea
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          rows={3}
          className="w-full px-4 py-2 border border-gray-300 rounded-xl shadow-sm focus:ring-2 focus:ring-gray-900 placeholder-gray-400"
          placeholder="Notes..."
        />
      </div>

      <div className="mt-6 text-sm text-gray-500">Press Confirm on the receipt to finalize.</div>
    </motion.div>

    {/* Receipt Panel */}
    <motion.div
      id="receipt-content"
      className="bg-gray-50 rounded-2xl p-6 shadow-inner border border-gray-200"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.1 }}
    >
      {/* Header */}
      <div className="text-center border-b-2 border-dashed border-gray-300 pb-4 mb-6">
        <h2 className="font-black text-xl text-gray-900">PARKING RECEIPT</h2>
        <p className="text-xs text-gray-400 uppercase mt-1">Transaction Summary</p>
      </div>

      {/* Receipt Info */}
      <div className="space-y-3 text-sm">
        <div className="flex justify-between uppercase">
          <span>Plate Number</span>
          <span className="font-bold">{vehicleInfo.plateNumber || '-'}</span>
        </div>
        <div className="flex justify-between uppercase">
          <span>Brand</span>
          <span className="font-bold">{vehicleInfo.brand || '-'}</span>
        </div>
        <div className="flex justify-between uppercase">
          <span>Model</span>
          <span className="font-bold">{vehicleInfo.model || '-'}</span>
        </div>
        <div className="flex justify-between uppercase">
          <span>Color</span>
          <span className="font-bold">{vehicleInfo.color || '-'}</span>
        </div>
        <div className="flex justify-between uppercase">
          <span>Slot Code</span>
          <span className="font-bold">{selectedSlotCode || '-'}</span>
        </div>
        <div className="flex justify-between border-t border-gray-200 pt-3">
          <span>Date</span>
          <span>{new Date().toLocaleString()}</span>
        </div>
        {remarks && (
          <div className="flex justify-between">
            <span>Remarks</span>
            <span className="font-medium">{remarks}</span>
          </div>
        )}

        <div className="flex justify-between font-black text-xl border-t-2 border-dashed border-gray-300 pt-6 mt-6">
          <span>NOTE</span>
          <span className="text-sm font-normal">Keep this for your records</span>
        </div>
      </div>

      {/* Actions */}
      <div className="border-t border-dashed border-gray-300 mt-6 pt-4 no-print">
        <div className="flex gap-4">
          <button
            onClick={() => {
              if (isReservedFlow) {
                // abort check-in entirely
                setSelectedSpaceId(null);
                setSelectedSlot('');
                setSelectedSlotCode('');
                setReservedReservationId(null);
                setReservedSpaceId(null);
                setCurrentStep(1);
              } else {
                setSelectedSpaceId(null);
                setCurrentStep(1);
                setVehicleInfo({...vehicleInfo, plateNumber: ''});
              }
            }}
            className="flex-1 px-5 py-3 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 text-sm font-medium"
          >
            Cancel
          </button>

          <button
            onClick={handlePrintReceipt}
            className="flex-1 px-5 py-3 bg-blue-600 text-white rounded-xl flex items-center justify-center hover:bg-blue-700 text-sm font-medium"
          >
            <Printer size={16} className="mr-2" /> Print
          </button>

          <button
            onClick={confirmCheckIn}
            disabled={!isPlateValid || !selectedSpaceId}
            className={`flex-1 px-5 py-3 rounded-xl text-sm font-medium text-white ${
              (!isPlateValid || !selectedSpaceId)
                ? 'bg-green-400 cursor-not-allowed'
                : 'bg-green-600 hover:bg-green-700'
            }`}
          >
            Confirm
          </button>
        </div>
      </div>
    </motion.div>
  </div>
)}
      
      {/* Back button below the panels */}
      {currentStep > 1 && (
        <div className="mt-4 flex justify-end">
          <button
            onClick={handleBack}
            className="group flex items-center gap-2 px-6 py-3 rounded-xl border border-gray-300 bg-white
            hover:bg-gray-100 hover:border-gray-400
            shadow-sm hover:shadow-md
            transition-all duration-200 text-gray-700 font-medium"
          >
            <ArrowLeft
              size={18}
              className="transition-transform duration-200 group-hover:-translate-x-1"
            />
            Back
          </button>
        </div>
      )}

      {/* ERROR MODAL */}
      <Modal isOpen={showErrorModal} onClose={() => setShowErrorModal(false)} size="sm">
        <div className="text-center p-10">
          <div className="flex items-center justify-center w-16 h-16 mx-auto mb-6 bg-red-50 rounded-full border border-red-100">
            <span className="text-red-500 text-3xl font-black">!</span>
          </div>
          <h2 className="text-2xl font-black text-slate-800 mb-2 tracking-tighter">Action Failed</h2>
          <p className="text-slate-500 text-sm mb-8 leading-relaxed">
            {errorMessage || "Something went wrong. Please check your connection and try again."}
          </p>
          <Button 
            onClick={() => setShowErrorModal(false)} 
            className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold text-lg hover:bg-black transition-all active:scale-95"
          >
            Acknowledge
          </Button>
        </div>
      </Modal>

      <PrintingModal
        isOpen={showPrintModal}
        onClose={() => setShowPrintModal(false)}
      />

      {/* SUCCESS MODAL */}
      <Modal 
        isOpen={showSuccessModal} 
        onClose={() => { setShowSuccessModal(false); setCurrentStep(1); }} 
        size="sm"
      >
        <div className="text-center p-10">
          <div className="flex items-center justify-center w-16 h-16 mx-auto mb-6 bg-green-50 rounded-full border border-green-100">
            <Check size={32} className="text-green-600" strokeWidth={3} />
          </div>
          <h2 className="text-2xl font-black text-slate-800 mb-2 tracking-tighter">Check-In Ready</h2>
          <p className="text-slate-500 text-sm mb-8 leading-relaxed">
            The vehicle has been successfully parked. The slot status is now updated on the map.
          </p>
          <button 
            onClick={() => { setShowSuccessModal(false); setCurrentStep(1); }} 
            className="w-full py-4 bg-green-600 text-white rounded-2xl font-bold text-lg hover:bg-green-700 transition-all shadow-xl shadow-green-100 active:scale-95"
          >
            Continue to Map
          </button>
        </div>
      </Modal>
      
      <PlateDetectionCamera
        isOpen={showCamera}
        onClose={() => setShowCamera(false)}
        onPlateDetected={(plate) => {
          // 1. Update the plate number in the form
          setVehicleInfo(prev => ({ ...prev, plateNumber: plate }));
          
          // 2. Clear any previous errors
          setPlateError('');
          
          // 3. Close the camera modal
          setShowCamera(false);
          
          // Note: The attendant can now click the input and click away (onBlur) 
          // to trigger your existing database lookup for reservations!
        }}
      />
      
      </PageWrapper>
    </Layout>
  );
};

export default CheckIn;