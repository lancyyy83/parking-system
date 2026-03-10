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
      case 'Motorcycle':
        return ['General'];
      case 'Car':
        return ['General', 'Reserved', 'EV'];
      case 'Van':
      case 'Truck':
        return ['General', 'Reserved'];
      default:
        return ['General'];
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
      case 'ADA': return <Motorbike size={18} />; // fallback icon choices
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

  // Fetch parking lots (with nested spaces) and populate lot selector
  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${API_BASE}/parkinglots`);
        const data = await res.json();
        setParkingLots(data || []);
        // do not auto-select a lot; wait for user choice
        setSpaces([]);
      } catch (err) {
        console.error('Failed to load parking lots', err);
      }
    };
    load();
  }, []);

  // Re-filter available spaces when vehicle type or selected lot changes
  useEffect(() => {
    // If the currently selected lot is incompatible with the vehicle type, or no lot selected,
    // try to auto-select a lot whose `vehicle_type` matches the chosen vehicle type.
    const currentLot = parkingLots.find(l => Number(l.lot_id) === Number(selectedLotId));
    if (!currentLot || (currentLot.vehicle_type && String(currentLot.vehicle_type) !== String(vehicleInfo.vehicleType))) {
      const match = parkingLots.find(l => String(l.vehicle_type) === String(vehicleInfo.vehicleType));
      if (match) {
        setSelectedLotId(Number(match.lot_id));
      } else {
        setSelectedLotId(null);
        setSpaces([]);
      }
    }

    // Now compute spaces for the (possibly updated) selected lot
    const lot = parkingLots.find(l => Number(l.lot_id) === Number(selectedLotId));
    if (!lot) {
      setSpaces([]);
      return;
    }

    const allowed = getAllowedSpaceTypes(vehicleInfo.vehicleType);
    const available = (lot.spaces || []).filter((s: any) => (s.status || '').toLowerCase() === 'available' && allowed.includes(s.space_type));
    setSpaces(available);

    // if currently selected space is no longer allowed, release it
    if (selectedSpaceId) {
      const sel = (lot.spaces || []).find((s: any) => Number(s.space_id) === Number(selectedSpaceId));
      if (!sel || !allowed.includes(sel.space_type)) {
        (async () => {
          try {
            await updateSpaceStatus(selectedSpaceId, 'Available');
          } catch (e) { /* ignore */ }
        })();
        setSelectedSpaceId(null);
        setSelectedSlot('');
        setSelectedSlotCode('');
      }
    }
  }, [vehicleInfo.vehicleType, selectedLotId, parkingLots]);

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
      setCurrentStep(2);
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
        (async () => {
          try {
            await fetch(`${API_BASE}/parkingspace/${selectedSpaceId}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: 'Available' }),
            });
          } catch (err) {
            console.error('Failed to release space', err);
          }
        })();
        setSelectedSpaceId(null);
        setSelectedSlot('');
        setSelectedSlotCode('');
      }
      setCurrentStep((prev) => (prev - 1) as Step);
    }
  };

  const updateSpaceStatus = async (spaceId: number | null, status: string) => {
    if (!spaceId) return false;
    try {
      const res = await fetch(`${API_BASE}/parkingspace/${spaceId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Failed to update space');
      return true;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  const handleCheckIn = () => {
    setShowSummaryModal(true);
  };

  const confirmCheckIn = async () => {
    checkIn(vehicleInfo, selectedSlotCode || '', remarks);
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
      };

      const res = await fetch(`${API_BASE}/checkinevent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to save checkin');
      }

      setShowSummaryModal(false);
      setSelectedSpaceId(null);
      setSelectedSlot('');
      setSelectedSlotCode('');
      setShowSuccessModal(true);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Failed to save check-in');
      setShowErrorModal(true);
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
      <div className="max-w-4xl mx-auto">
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

        <div className="bg-white rounded-xl shadow-sm p-8 border border-gray-200">
          {currentStep === 1 && (
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-6">Vehicle Information</h2>
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-3">Vehicle Type *</label>
                <div className="grid grid-cols-4 gap-4">
                  {vehicleTypes.map(({ type, icon: Icon, label }) => (
                    <button key={type} onClick={() => setVehicleInfo({ ...vehicleInfo, vehicleType: type })}
                      className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all cursor-pointer ${
                        vehicleInfo.vehicleType === type ? 'border-gray-900 bg-gray-50' : 'border-gray-200 hover:border-gray-300'
                      }`}>
                      <Icon size={24} className="text-gray-700" />
                      <span className="text-sm font-medium text-gray-700">{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Plate Number *</label>
                <input type="text" value={vehicleInfo.plateNumber}
                  onChange={(e) => setVehicleInfo({ ...vehicleInfo, plateNumber: e.target.value.toUpperCase() })}
                  onBlur={async () => {
                    const plate = vehicleInfo.plateNumber;
                    if (!plate) return;
                    try {
                      const r = await fetch(`${API_BASE}/vehicles?plate=${encodeURIComponent(plate)}`);
                      const rows = await r.json();
                      if (rows?.length > 0) {
                        const v = rows[0];
                        setVehicleInfo((prev) => ({ ...prev, brand: v.brand || '', model: v.model || '', color: v.color || '' }));
                      }
                    } catch (err) { console.error('failed to lookup plate', err); }
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900"
                  placeholder="ABC 1234"
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Brand</label>
                <input type="text" value={vehicleInfo.brand} onChange={(e) => setVehicleInfo({ ...vehicleInfo, brand: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900" placeholder="Toyota" />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Model</label>
                <input type="text" value={vehicleInfo.model} onChange={(e) => setVehicleInfo({ ...vehicleInfo, model: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900" placeholder="Vios" />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Color</label>
                <input type="text" value={vehicleInfo.color} onChange={(e) => setVehicleInfo({ ...vehicleInfo, color: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900" placeholder="Silver" />
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">Select Parking Slot</h2>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Vehicle Type</label>
                <div className="px-3 py-2 border rounded-lg mb-2">{vehicleInfo.vehicleType}</div>
                <p className="text-sm text-gray-600">
                  Selected Lot: {selectedLotId ? (parkingLots.find(l => Number(l.lot_id) === Number(selectedLotId))?.name ?? '—') : '—'}
                </p>
                <p className="text-gray-600 mt-2">
                  Available slots ({availableSlots.filter(s => (s.status || '').toLowerCase() === 'available').length} available)
                </p>
              </div>
              
              {availableSlots.length === 0 ? (
                <p className="text-red-500 bg-red-50 p-4 rounded-lg">No slots found.</p>
              ) : (
                <motion.div
                  className="grid gap-2"
                  variants={containerVariants}
                  initial="hidden"
                  animate="show"
                  style={{ gridTemplateColumns: `repeat(8, minmax(0, 1fr))` }}
                >
                  {availableSlots.map((slot) => (
                    <motion.button
                      variants={slotVariants}
                      whileHover={{ scale: (slot.status === 'occupied' || slot.status === 'reserved') ? 1.2 : 1 }}
                      whileTap={{ scale: (slot.status === 'occupied' || slot.status === 'reserved') ? 0.9 : 1 }}
                      key={slot.id}
                      onClick={async () => {
                        if ((slot.status || '').toLowerCase() !== 'available') {
                          setErrorMessage('Slot is not available');
                          setShowErrorModal(true);
                          return;
                        }
                        if (selectedSpaceId && selectedSpaceId !== slot.id) {
                          await updateSpaceStatus(selectedSpaceId, 'Available');
                        }
                        const ok = await updateSpaceStatus(slot.id, 'Occupied');
                        if (!ok) {
                          setErrorMessage('Failed to reserve selected slot');
                          setShowErrorModal(true);
                          return;
                        }
                        setSelectedSpaceId(slot.id);
                        setSelectedSlotCode(slot.code);
                        setSelectedSlot(slot.code);
                      }}
                      disabled={(slot.status || '').toLowerCase() !== 'available'}
                      className={`aspect-square rounded-lg text-white font-medium text-sm transition-all duration-200 transform-gpu flex items-center justify-center ${getSlotStatusColor(
                          slot.status
                        )} ${selectedSpaceId === slot.id ? 'ring-4 ring-green-600 ring-offset-2 ring-offset-green-100 shadow-lg' : ''}`}
                      title={`${slot.code} - ${slot.status}`}
                    >
                        <div className="flex flex-col items-center gap-1">
                          {getSlotIcon(slot.type)}
                          <span className="text-xs font-semibold">{slot.code}</span>
                        </div>
                    </motion.button>
                  ))}
                </motion.div>
              )}
            </div>
          )}

          {currentStep === 3 && (
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-6">Confirm Check-In</h2>
              <div className="grid grid-cols-2 gap-6 mb-6 p-4 bg-gray-50 rounded-lg text-sm">
                <div><p className="text-gray-600 mb-1">Vehicle Type</p><p className="font-medium">{vehicleInfo.vehicleType}</p></div>
                <div><p className="text-gray-600 mb-1">Plate Number</p><p className="font-medium">{vehicleInfo.plateNumber}</p></div>
                <div><p className="text-gray-600 mb-1">Brand/Model</p><p className="font-medium">{vehicleInfo.brand || '-'} {vehicleInfo.model || ''}</p></div>
                <div><p className="text-gray-600 mb-1">Color</p><p className="font-medium">{vehicleInfo.color.toUpperCase() || '-'}</p></div>
                <div className="col-span-2"><p className="text-gray-600 mb-1">Parking Slot</p><p className="font-medium">{selectedSlot}</p></div>
              </div>
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Remarks (Optional)</label>
                <textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900" placeholder="Notes..." />
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-4 mt-8">
            {currentStep > 1 && (
              <button onClick={handleBack} className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2 cursor-pointer">
                <ArrowLeft size={18} /> Back
              </button>
            )}
            {currentStep < 3 ? (
              <button onClick={handleNext} disabled={currentStep === 2 && availableSlots.length === 0}
                className="px-6 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 flex items-center gap-2 disabled:opacity-50 cursor-pointer">
                Next <ArrowRight size={18} />
              </button>
            ) : (
              <button onClick={handleCheckIn} className="px-6 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 cursor-pointer">
                Check In Vehicle
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Modals remain structurally the same but with API_BASE fixes inside button handlers */}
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

      <Modal isOpen={showSummaryModal} onClose={() => setShowSummaryModal(false)}>
        <div id="receipt-content" className="text-left font-mono">
          <div className="text-center mb-6">
            <h2 className="text-lg font-bold">PARKING RECEIPT</h2>
            <p className="text-sm text-gray-500">Transaction Summary</p>
          </div>
          <div className="text-sm space-y-1 mb-4">
            <p><span className="font-medium">TXN ID:</span> {`TXN-${Date.now()}`}</p>
            <p><span className="font-medium">Date:</span> {new Date().toLocaleString()}</p>
          </div>
          <div className="border-t border-dashed border-gray-300 my-4" />
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span>Plate</span><span className="font-medium">{vehicleInfo.plateNumber}</span></div>
            <div className="flex justify-between"><span>Slot</span><span className="font-medium">{selectedSlot}</span></div>
          </div>
          <div className="border-t border-dashed border-gray-300 my-4 no-print" />
          <div className="flex gap-4 no-print">
            <button onClick={async () => {
                if (selectedSpaceId) {
                  await fetch(`${API_BASE}/parkingspace/${selectedSpaceId}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ status: 'Available' }),
                  });
                }
                setSelectedSpaceId(null);
                setShowSummaryModal(false);
              }} className="flex-1 px-4 py-2 border rounded-lg cursor-pointer">Cancel</button>
            <button onClick={handlePrintReceipt} className="flex-1 bg-blue-600 text-white rounded-lg flex items-center justify-center cursor-pointer"><Printer size={18} /></button>
            <button onClick={confirmCheckIn} className="flex-1 bg-gray-900 text-white rounded-lg cursor-pointer">Confirm</button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={showSuccessModal} onClose={() => { setShowSuccessModal(false); navigate('/dashboard'); }}>
        <div className="text-center">
          <div className="flex items-center justify-center w-16 h-16 mx-auto mb-4 bg-green-100 rounded-full"><Check size={32} className="text-green-600" /></div>
          <h2 className="text-xl font-bold mb-2">Check-In Successful</h2>
          <button onClick={() => { setShowSuccessModal(false); navigate('/dashboard'); }} className="px-6 py-2 bg-gray-900 text-white rounded-lg cursor-pointer">Continue</button>
        </div>
      </Modal>
      </PageWrapper>
    </Layout>
  );
};

export default CheckIn;