import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import { Car, Printer, Motorbike, Truck, Van, Check, ArrowLeft, ArrowRight } from 'lucide-react';
import { useParking } from '../../context/ParkingContext';
import Modal from '../../components/Modal';
import { Button } from "@/components/ui/button"
import PageWrapper from '../../components/PageWrapper';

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
  const calculatedFee = 50; // Static demo fee
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [showPrintSuccess, setShowPrintSuccess] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const navigate = useNavigate();
  const { slots, checkIn } = useParking(); // Pulling global state
  
  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [vehicleInfo, setVehicleInfo] = useState<VehicleInfo>({
    vehicleType: 'Car',
    plateNumber: '',
    brand: '',
    model: '',
    color: '',
  });
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [parkingLots, setParkingLots] = useState<any[]>([]);
  const [spaces, setSpaces] = useState<any[]>([]);
  const [selectedSpaceId, setSelectedSpaceId] = useState<number | null>(null);
  const [selectedSlotCode, setSelectedSlotCode] = useState<string>('');
  const [remarks, setRemarks] = useState('');

  const vehicleTypes: { type: VehicleType; icon: typeof Car; label: string }[] = [
    { type: 'Motorcycle', icon: Motorbike, label: 'Motorcycle' },
    { type: 'Car', icon: Car, label: 'Car' },
    { type: 'Van', icon: Van, label: 'Van' },
    { type: 'Truck', icon: Truck, label: 'Truck' },
  ];
  const handlePrintReceipt = () => {
    const printContent = document.getElementById("receipt-content").innerHTML;
    const originalContent = document.body.innerHTML;

    document.body.innerHTML = printContent;
    window.print();
    document.body.innerHTML = originalContent;
    window.location.reload();

    setShowPrintSuccess(true);
  };

  // Fetch all parking spaces from backend so we can visually inspect DB rows
  useEffect(() => {
    const load = async () => {
      try {
        const url = `http://localhost:3000/api/parkingspaces`;
        const res = await fetch(url);
        const data = await res.json();
        setParkingLots([]);
        setSpaces(data || []);
      } catch (err) {
        console.error('Failed to load parking spaces', err);
      }
    };
    load();
  }, [vehicleInfo.vehicleType]);

  // Derive slots with status; we still only allow reservation of 'Available' slots
  const availableSlots = useMemo(() => {
    return spaces.map(s => ({ id: s.space_id, code: s.space_code, type: s.space_type, status: s.status, raw: s }));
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
      // if moving back from slot selection, release reserved space
      if (currentStep === 2 && selectedSpaceId) {
        (async () => {
          try {
            await fetch(`http://localhost:3000/api/parkingspace/${selectedSpaceId}`, {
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
      const res = await fetch(`http://localhost:3000/api/parkingspace/${spaceId}`, {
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

  const confirmCheckIn = () => {
  // Optimistically update local state
  checkIn(vehicleInfo, selectedSlotCode || '', remarks);

  // send to backend
  (async () => {
    try {
      const payload = {
        vehicle: {
          plate_number: vehicleInfo.plateNumber,
          brand: vehicleInfo.brand,
          model: vehicleInfo.model,
          color: vehicleInfo.color,
        },
        space_id: selectedSpaceId,
        event_type: 'Entry',
        occurred_at: new Date().toISOString(),
      };

      const res = await fetch('http://localhost:3000/api/checkinevent', {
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
  })();
};

  return (
    <Layout>
      <PageWrapper>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Vehicle Check-In</h1>
          <p className="text-gray-600">Register a new vehicle entry</p>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center gap-8 mb-8">
          {[1, 2, 3].map((step) => (
            <div key={step} className="flex items-center">
              <div
                className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                  step < currentStep
                    ? 'bg-green-500 border-green-500 text-white'
                    : step === currentStep
                    ? 'bg-gray-900 border-gray-900 text-white'
                    : 'bg-white border-gray-300 text-gray-400'
                }`}
              >
                {step < currentStep ? <Check size={20} /> : step}
              </div>
              <span
                className={`ml-2 font-medium ${
                  step <= currentStep ? 'text-gray-900' : 'text-gray-400'
                }`}
              >
                {step === 1 ? 'Vehicle Info' : step === 2 ? 'Select Slot' : 'Confirm'}
              </span>
              {step < 3 && (
                <div
                  className={`w-16 h-0.5 mx-4 ${
                    step < currentStep ? 'bg-green-500' : 'bg-gray-300'
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        {/* Step Content */}
        <div className="bg-white rounded-xl shadow-sm p-8 border border-gray-200">
          {currentStep === 1 && (
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-6">Vehicle Information</h2>
              
              {/* Vehicle Type */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Vehicle Type *
                </label>
                <div className="grid grid-cols-4 gap-4">
                  {vehicleTypes.map(({ type, icon: Icon, label }) => (
                    <button
                      key={type}
                      onClick={() => {
                        setVehicleInfo({ ...vehicleInfo, vehicleType: type });
                        setSelectedSlot(''); // Reset slot on type change
                      }}
                      className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all cursor-pointer ${
                        vehicleInfo.vehicleType === type
                          ? 'border-gray-900 bg-gray-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <Icon size={24} className="text-gray-700" />
                      <span className="text-sm font-medium text-gray-700">{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Plate Number */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Plate Number *
                </label>
                <input
                  type="text"
                  value={vehicleInfo.plateNumber}
                  onChange={(e) =>
                    setVehicleInfo({
                      ...vehicleInfo,
                      plateNumber: e.target.value.toUpperCase(),
                    })
                  }
                  onBlur={async () => {
                    // try to prefill from DB
                    const plate = vehicleInfo.plateNumber;
                    if (!plate) return;
                    try {
                      const r = await fetch(`http://localhost:3000/api/vehicles?plate=${encodeURIComponent(plate)}`);
                      const rows = await r.json();
                      if (rows && rows.length > 0) {
                        const v = rows[0];
                        setVehicleInfo((prev) => ({ ...prev, brand: v.brand || '', model: v.model || '', color: v.color || '' }));
                      }
                    } catch (err) {
                      console.error('failed to lookup plate', err);
                    }
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                  placeholder="ABC 1234"
                />
              </div>

              {/* Brand */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Brand</label>
                <input
                  type="text"
                  value={vehicleInfo.brand}
                  onChange={(e) => setVehicleInfo({ ...vehicleInfo, brand: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                  placeholder="Toyota"
                />
              </div>

              {/* Model */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Model</label>
                <input
                  type="text"
                  value={vehicleInfo.model}
                  onChange={(e) => setVehicleInfo({ ...vehicleInfo, model: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                  placeholder="Vios"
                />
              </div>

              {/* Color */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Color</label>
                <input
                  type="text"
                  value={vehicleInfo.color}
                  onChange={(e) => setVehicleInfo({ ...vehicleInfo, color: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                  placeholder="Silver"
                />
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">Select Parking Slot</h2>
              <p className="text-gray-600 mb-6">
                Available slots ({availableSlots.filter(s => (s.status || '').toLowerCase() === 'available').length} available)
              </p>
              
              {availableSlots.length === 0 ? (
                <p className="text-red-500 bg-red-50 p-4 rounded-lg">No slots found.</p>
              ) : (
                <div className="grid grid-cols-8 gap-3">
                  {availableSlots.map((slot) => (
                    <button
                      key={slot.id}
                      onClick={async () => {
                        if ((slot.status || '').toLowerCase() !== 'available') {
                          // don't attempt reserve if not available
                          setErrorMessage('Slot is not available');
                          setShowErrorModal(true);
                          return;
                        }

                        // if previously selected another space, release it first
                        if (selectedSpaceId && selectedSpaceId !== slot.id) {
                          await updateSpaceStatus(selectedSpaceId, 'Available');
                        }

                        // attempt to reserve this space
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
                      className={`px-4 py-2 rounded-lg border-2 transition-all ${
                        (slot.status || '').toLowerCase() === 'available'
                          ? selectedSpaceId === slot.id
                            ? 'border-gray-900 bg-gray-900 text-white cursor-pointer'
                            : 'border-gray-200 hover:border-gray-300 text-gray-700 cursor-pointer'
                          : 'opacity-40 cursor-not-allowed bg-gray-100 text-gray-500'
                      }`}
                    >
                      <div className="flex flex-col items-center">
                        <span className="font-medium">{slot.code}</span>
                        <small className="text-xs text-gray-500">{slot.status}</small>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {currentStep === 3 && (
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-6">Confirm Check-In</h2>
              
              {/* Vehicle Details */}
              <div className="grid grid-cols-2 gap-6 mb-6 p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Vehicle Type</p>
                  <p className="font-medium text-gray-900">{vehicleInfo.vehicleType}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Plate Number</p>
                  <p className="font-medium text-gray-900">{vehicleInfo.plateNumber}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Brand</p>
                  <p className="font-medium text-gray-900">{vehicleInfo.brand || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Model</p>
                  <p className="font-medium text-gray-900">{vehicleInfo.model || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Color</p>
                  <p className="font-medium text-gray-900">{vehicleInfo.color.toUpperCase() || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Parking Slot</p>
                  <p className="font-medium text-gray-900">{selectedSlot}</p>
                </div>
              </div>

              {/* Remarks */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Remarks (Optional)
                </label>
                <textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                  placeholder="Any special notes or instructions..."
                />
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex items-center justify-end gap-4 mt-8">
            {currentStep > 1 && (
              <button
                onClick={handleBack}
                className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2 cursor-pointer"
              >
                <ArrowLeft size={18} />
                Back
              </button>
            )}
            {currentStep < 3 ? (
              <button
                onClick={handleNext}
                disabled={currentStep === 2 && availableSlots.length === 0}
                className="px-6 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                Next
                <ArrowRight size={18} />
              </button>
            ) : (
              <button
                onClick={handleCheckIn}
                className="px-6 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-2 cursor-pointer"
              >
                Check In Vehicle
              </button>
            )}
          </div>
        </div>
      </div>

      <Modal
        isOpen={showErrorModal}
        onClose={() => setShowErrorModal(false)}
      >
        <div className="text-center">
          <div className="flex items-center justify-center w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full">
            <span className="text-red-600 text-2xl font-bold">!</span>
          </div>

          <h2 className="text-xl font-bold text-gray-900 mb-2">
            Error
          </h2>

          <p className="text-gray-600 mb-6">
            {errorMessage}
          </p>

          <Button
            onClick={() => setShowErrorModal(false)}
            variant="modalButton"
            size="xl"
          >
            OK
          </Button>
        </div>
      </Modal>

      <Modal
        isOpen={showSummaryModal}
        onClose={() => setShowSummaryModal(false)}
      >
        <div id="receipt-content" className="text-left font-mono">

          {/* Receipt Header */}
          <div className="text-center mb-6">
            <h2 className="text-lg font-bold text-gray-900">
              PARKING RECEIPT
            </h2>
            <p className="text-sm text-gray-500">
              Transaction Summary
            </p>
          </div>

          {/* Transaction Info */}
          <div className="text-sm text-gray-600 mb-4 space-y-1">
            <p>
              <span className="font-medium">Transaction ID:</span>{" "}
              {`TXN-${Date.now()}`}
            </p>
            <p>
              <span className="font-medium">Date:</span>{" "}
              {new Date().toLocaleString()}
            </p>
          </div>

          {/* Dashed Line */}
          <div className="border-t border-dashed border-gray-300 my-4" />

          {/* Vehicle Details */}
          <div className="space-y-2 text-sm">

            <div className="flex justify-between">
              <span>Vehicle Type</span>
              <span className="font-medium">
                {vehicleInfo.vehicleType}
              </span>
            </div>

            <div className="flex justify-between">
              <span>Plate Number</span>
              <span className="font-medium">
                {vehicleInfo.plateNumber}
              </span>
            </div>

            <div className="flex justify-between">
              <span>Brand / Model</span>
              <span className="font-medium">
                {vehicleInfo.brand || '-'} {vehicleInfo.model || ''}
              </span>
            </div>

            <div className="flex justify-between">
              <span>Color</span>
              <span className="font-medium">
                {vehicleInfo.color || '-'}
              </span>
            </div>

            <div className="flex justify-between">
              <span>Parking Slot</span>
              <span className="font-medium">
                {selectedSlot}
              </span>
            </div>

            <div className="flex justify-between">
              <span>Remarks</span>
              <span className="font-medium">
                {remarks || 'None'}
              </span>
            </div>
          </div>

          {/* Fee Section */}
        <div className="space-y-2 text-sm mt-4">

          <div className="flex justify-between">
            <span>Parking Fee (4 hours)</span>
            <span className="font-medium">
              ₱{calculatedFee.toFixed(2)}
            </span>
          </div>

        </div>

        <div className="border-t border-dashed border-gray-300 my-4" />

          {/* Dashed Line */}
          <div className="border-t border-dashed border-gray-300 my-4" />

          {/* Footer Note */}
          <div className="text-xs text-gray-500 text-center mb-6">
            Please confirm to finalize check-in.
          </div>

          {/* Buttons */}
          <div className="flex gap-4 no-print">
            <button
              onClick={async () => {
                // release reserved space when cancelling
                if (selectedSpaceId) {
                  try {
                    await fetch(`http://localhost:3000/api/parkingspace/${selectedSpaceId}`, {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ status: 'Available' }),
                    });
                  } catch (err) {
                    console.error('Failed to release space on cancel', err);
                  }
                }
                setSelectedSpaceId(null);
                setSelectedSlot('');
                setSelectedSlotCode('');
                setShowSummaryModal(false);
              }}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              onClick={handlePrintReceipt}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
            >
              <Printer size={18} />

            </button>

            <button
              onClick={confirmCheckIn}
              className="flex-1 px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors cursor-pointer"
            >
              Confirm
            </button>
          </div>

        </div>
      </Modal>

      <Modal
        isOpen={showSuccessModal}
        onClose={() => {
          setShowSuccessModal(false);
          navigate('/dashboard');
        }}
      >
        <div className="text-center">
          <div className="flex items-center justify-center w-16 h-16 mx-auto mb-4 bg-green-100 rounded-full">
            <Check size={32} className="text-green-600" />
          </div>

          <h2 className="text-xl font-bold text-gray-900 mb-2">
            Check-In Successful
          </h2>

          <p className="text-gray-600 mb-6">
            The vehicle has been successfully registered.
          </p>

          <button
            onClick={() => {
              setShowSuccessModal(false);
              navigate('/dashboard');
            }}
            className="px-6 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors cursor-pointer"
          >
            Continue
          </button>
        </div>
      </Modal>

      <Modal
        isOpen={showPrintSuccess}
        onClose={() => setShowPrintSuccess(false)}
      >
        <div className="text-center p-6">

          <h2 className="text-lg font-bold text-green-600 mb-3">
            Print Successful
          </h2>

          <p className="text-sm text-gray-600 mb-6">
            The receipt has been printed successfully.
          </p>

          <button
            onClick={() => setShowPrintSuccess(false)}
            className="px-6 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 cursor-pointer"
          >
            OK
          </button>

        </div>
      </Modal>

      </PageWrapper>
    </Layout>
  );
};

export default CheckIn;