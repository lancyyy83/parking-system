import { DollarSign, Car, Truck, Clock, Bike, Check, Info, Edit2, X, Sparkles } from 'lucide-react';
import Layout from '../../components/Layout';
import PageWrapper from '@/components/PageWrapper';
import { useState, useEffect, useRef } from 'react';
import { Button } from "@/components/ui/button";
import axios from "axios";
import PopUpModal from "@/components/pop_up_modal";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { motion, type Variants } from "framer-motion";




const Rates = () => {
  const [missingTypes, setMissingTypes] = useState<any[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedType, setSelectedType] = useState<any>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [pendingRate, setPendingRate] = useState<any>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [rates, setRates] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const cardRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  const getVehicleIcon = (type: string) => {
    const t = type.toLowerCase();

    if (t.includes("motor")) return Bike;
    if (t.includes("car")) return Car;
    if (t.includes("van")) return Truck;
    if (t.includes("truck")) return Truck;

    return Car; // default fallback
  };

  const getVehicleColor = (type: string) => {
    const t = type.toLowerCase();

    if (t.includes("motor")) return "from-blue-500 to-blue-600";
    if (t.includes("car")) return "from-emerald-500 to-emerald-600";
    if (t.includes("van")) return "from-purple-500 to-purple-600";
    if (t.includes("truck")) return "from-rose-500 to-rose-600";

    // 🔥 fallback for NEW types
    return "from-gray-500 to-gray-600";
  };

  const getBorderColor = (type: string) => {
    const t = type.toLowerCase();

    if (t.includes("motor")) return "border-blue-500";
    if (t.includes("car")) return "border-emerald-500";
    if (t.includes("van")) return "border-purple-500";
    if (t.includes("truck")) return "border-rose-500";

    return "border-gray-400";
  };

  // 🔹 Fetch missing vehicle types for admin to add
  const fetchMissingTypes = async () => {
    const token = sessionStorage.getItem("token");

    const res = await fetch("/api/rates/missing", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await res.json();
    setMissingTypes(data);
  };


const fetchRates = async () => {
    try {
      const token = sessionStorage.getItem('token');
      const res = await fetch("/api/rates", {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      setRates(data);
    } catch (err) {
      console.error("Failed to load rates", err);
    }
  };


  // 🔹 Current time for header
  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  // 🔹 Add new vehicle type
  useEffect(() => {
    fetchRates();
    fetchMissingTypes();
  }, []);

  // 🔹 Update form values
  const handleChange = (index: number, field: string, value: any) => {
    const updated = [...rates];
    updated[index][field] =
      field === "overnight_rate" && value === ""
        ? null
        : Number(value);
    setRates(updated);
  };

  // 🔹 Create new rate entry for missing type
  const createRate = async () => {
    const token = sessionStorage.getItem("token");

    if (!selectedType) {
      alert("Please select a vehicle type first.");
      return;
    }

    try {
      const res = await fetch("/api/rates", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type_id: selectedType.type_id,
          base_rate: 0,
          hourly_rate: 0,
          overnight_rate: null,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to create rate");
      }

      const data = await res.json();
      console.log("Created rate:", data);

      setShowAddModal(false);
      setSelectedType(null);

      await fetchRates();
      await fetchMissingTypes();

    } catch (err) {
      console.error("Create rate error:", err);
      alert("Failed to create rate");
    }
  };


  // 🔹 Save to database
  const confirmSave = async (rate: any) => {
    try {
      const token = sessionStorage.getItem('token');


      // 1️⃣ Update the rate in the DB
      await fetch(`/api/rates/${rate.rate_id}`, {
        method: 'PUT',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          base_rate: rate.base_rate,
          hourly_rate: rate.hourly_rate,
          overnight_rate: rate.overnight_rate
        })
      });


      // 2️⃣ Log to audit trail
      await fetch('/api/audit-trail', {
        method: 'POST',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          timestamp: new Date().toISOString(),
          module: "Parking Rates",
          action: "Update Rate",
          changes: {
            vehicle_type: rate.vehicle_type,
            base_rate: rate.base_rate,
            hourly_rate: rate.hourly_rate,
            overnight_rate: rate.overnight_rate
          }
        })
      });


      // 3️⃣ Reset UI
      setEditingId(null);
      setShowConfirmModal(false);
      setShowSuccessModal(true);
      fetchRates();


    } catch (err) {
      console.error("Failed to update rate", err);
    }
  };

  useEffect(() => {
    const init = async () => {
      await fetchRates();
      await fetchMissingTypes();
    };

    init();
  }, []);

  // 🔹 Click outside handler
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (editingId === null) return;


      const card = cardRefs.current.get(editingId);
      if (card && !card.contains(event.target as Node)) {
        setEditingId(null);
      }
    };


    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [editingId]);


  return (
    <Layout>
      <PageWrapper>
        <div className="w-full-7xl mx-auto">

          <div className="flex justify-end mb-6">
            <button
              onClick={async () => {
                await fetchMissingTypes(); // 🔥 ALWAYS refresh fresh data
                setShowAddModal(true);
              }}
              className="px-5 py-3 bg-primary text-white rounded-xl font-bold shadow hover:shadow-lg transition"
            >
              + Add New Rate
            </button>
          </div>

          {/* Rates Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
            {rates.map((rate, index) => {
              const Icon = getVehicleIcon(rate.vehicle_type);
              const gradientColor = getVehicleColor(rate.vehicle_type);
              const borderColor = getBorderColor(rate.vehicle_type);
              const isEditing = editingId === rate.rate_id;


              return (
                <div
                  key={rate.rate_id}
                  ref={(el) => {
                    if (el) cardRefs.current.set(rate.rate_id, el);
                    else cardRefs.current.delete(rate.rate_id);
                  }}
                  className={`group relative bg-white rounded-3xl shadow-lg border-2 transition-all duration-300 overflow-hidden ${
                    isEditing
                      ? `${borderColor} shadow-2xl scale-[1.02]`
                      : 'border-gray-100 hover:border-gray-200 hover:shadow-xl'
                  }`}
                >
                  {/* Gradient Header Bar */}
                  <div className={`absolute top-0 left-0 right-0 h-2 bg-gradient-to-r ${gradientColor}`}></div>
                 
                  {/* Decorative Corner */}
                  <div className={`absolute top-0 right-0 w-40 h-40 bg-gradient-to-bl ${gradientColor} opacity-5 rounded-bl-full`}></div>


                  <div className="relative p-8">
                    {/* Header Section */}
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-4">
                        <div className={`w-14 h-14 bg-gradient-to-br ${gradientColor} rounded-2xl flex items-center justify-center shadow-lg`}>
                          <Icon size={28} className="text-white" strokeWidth={2} />
                        </div>
                        <div>
                          <h3 className="text-2xl font-black text-gray-900 tracking-tight">
                            {rate.vehicle_type}
                          </h3>
                          <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                            Vehicle Type
                          </p>
                        </div>
                      </div>


                      {!isEditing && (
                        <button
                          onClick={() => setEditingId(rate.rate_id)}
                          className="w-10 h-10 bg-gray-100 hover:bg-primary hover:text-white rounded-xl flex items-center justify-center transition-all duration-200 group-hover:scale-110"
                        >
                          <Edit2 size={18} />
                        </button>
                      )}


                      {isEditing && (
                        <button
                          onClick={(e) => { e.stopPropagation(); setEditingId(null); }}
                          className="w-10 h-10 bg-gray-100 hover:bg-red-500 hover:text-white rounded-xl flex items-center justify-center transition-all duration-200"
                        >
                          <X size={18} />
                        </button>
                      )}
                    </div>


                    {/* Rate Details */}
                    {isEditing ? (
                      <div className="space-y-5">
                        {["base_rate", "hourly_rate", "overnight_rate"].map((field, idx) => {
                          const labelMap: any = {
                            base_rate: "Base Hourly Rate (max. 4 hours)",
                            hourly_rate: "Extended Hourly Rate",
                            overnight_rate: "Overnight Rate"
                          };
                          return (
                            <div key={idx}>
                              <label className="block text-xs font-bold text-gray-500 mb-2 uppercase tracking-widest">
                                {labelMap[field]}
                              </label>
                              <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-lg">₱</span>
                                <input
                                  type="number"
                                  className="w-full pl-10 pr-4 py-4 text-lg font-bold border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-primary/20 focus:border-primary transition-all duration-200"
                                  value={rate[field] || ""}
                                  onChange={(e) => handleChange(index, field, e.target.value)}
                                  onClick={(e) => e.stopPropagation()}
                                  placeholder={field === "overnight_rate" ? "N/A" : ""}
                                />
                              </div>
                            </div>
                          )
                        })}


                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPendingRate(rate);
                            setShowConfirmModal(true);
                          }}
                          className="w-full px-6 py-4 bg-gradient-to-r from-emerald-600 to-emerald-700 text-white rounded-xl hover:from-emerald-700 hover:to-emerald-800 font-bold shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center gap-2"
                        >
                          <Check size={20} />
                          Save Changes
                        </button>
                      </div>
                    ) : (
                      <div onClick={() => setEditingId(rate.rate_id)} className="space-y-5 cursor-pointer">
                        <div className="bg-gradient-to-br from-gray-50 to-white rounded-2xl p-5 border-2 border-gray-100">
                          <div className="flex items-baseline justify-between mb-2">
                            <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Base Rate</span>
                            <span className="text-xs font-medium text-gray-400">max. 4 hours</span>
                          </div>
                          <p className="text-4xl font-black text-gray-900">₱{rate.base_rate}</p>
                        </div>


                        <div className="grid grid-cols-2 gap-4">
                          <div className="bg-gradient-to-br from-blue-50 to-white rounded-xl p-4 border border-blue-100">
                            <span className="text-xs font-bold text-blue-600 uppercase tracking-wider block mb-2">Extended</span>
                            <p className="text-xl font-black text-gray-900">₱{rate.hourly_rate}</p>
                            <p className="text-xs text-gray-500 mt-1">per hour</p>
                          </div>


                          <div className="bg-gradient-to-br from-purple-50 to-white rounded-xl p-4 border border-purple-100">
                            <span className="text-xs font-bold text-purple-600 uppercase tracking-wider block mb-2">Overnight</span>
                            <p className="text-xl font-black text-gray-900">{rate.overnight_rate ? `₱${rate.overnight_rate}` : "N/A"}</p>
                            <p className="text-xs text-gray-500 mt-1">flat rate</p>
                          </div>
                        </div>


                        <div className="pt-3 border-t border-gray-100">
                          <p className="text-xs text-gray-400 text-center font-medium flex items-center justify-center gap-2">
                            <Edit2 size={14} />
                            Click card to edit rates
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>


          {/* Important Information */}
          <div className="bg-white rounded-3xl shadow-xl border-2 border-gray-100 p-8 mb-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl from-primary/5 to-transparent rounded-bl-full"></div>
           
            <div className="relative">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-14 h-14 bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl flex items-center justify-center shadow-lg">
                  <Info size={28} className="text-white" strokeWidth={2} />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-gray-900 tracking-tight">Important Information</h2>
                  <p className="text-sm text-gray-500">Please read carefully before parking</p>
                </div>
              </div>


              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { icon: Clock, text: "15-minute grace period for quick drop-off/pick-up", color: "from-blue-500 to-blue-600" },
                  { icon: DollarSign, text: "Lost ticket fee: ₱1,000 or maximum daily rate", color: "from-rose-500 to-rose-600" },
                  { icon: Sparkles, text: "Overnight parking encouraged in designated areas only", color: "from-purple-500 to-purple-600" },
                  { icon: Truck, text: "Trucks / commercial vehicles require admin approval", color: "from-emerald-500 to-emerald-600" },
                  { icon: Info, text: "Rates may vary during special events", color: "from-amber-500 to-amber-600" },
                ].map((item, idx) => {
                  const IconComponent = item.icon;
                  return (
                    <div key={idx} className="flex items-start gap-4 bg-gradient-to-br from-gray-50 to-white p-5 rounded-2xl border border-gray-100">
                      <div className={`w-10 h-10 bg-gradient-to-br ${item.color} rounded-xl flex items-center justify-center flex-shrink-0 shadow-md`}>
                        <IconComponent size={20} className="text-white" strokeWidth={2} />
                      </div>
                      <p className="text-sm font-medium text-gray-700 leading-relaxed pt-1.5">
                        {item.text}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>


        </div>
       
        {/* Confirm Modal */}
        <PopUpModal
          isOpen={showConfirmModal}
          onClose={() => setShowConfirmModal(false)}
          onConfirm={() => confirmSave(pendingRate)}
          variant="confirm"
          title="Confirm Changes"
          description="Are you sure you want to update these parking rates?"
          confirmText="Confirm"
          cancelText="Cancel"
        />
       
        {/* Success Modal */}
        <PopUpModal
          isOpen={showSuccessModal}
          onClose={() => setShowSuccessModal(false)}
          onConfirm={() => setShowSuccessModal(false)}
          variant="success"
          title="Rates Updated!"
          description="Parking rates have been successfully updated in the system."
          confirmText="Continue"
        />

        {/* Add Rate Modal */}
        <PopUpModal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          onConfirm={createRate}
          variant="confirm"
          title="Add New Rate"
          description="Select a vehicle type that has no rates yet"
          confirmText="Create"
        >
          <div className="mt-4 space-y-2">
            {missingTypes.length === 0 ? (
              <p className="text-sm text-gray-400">
                All vehicle types already have rates
              </p>
            ) : (
              missingTypes.map((t) => (
                <div
                  key={t.type_id}
                  onClick={() => setSelectedType(t)}
                  className={`p-3 border rounded-xl cursor-pointer transition ${selectedType?.type_id === t.type_id
                      ? "border-primary bg-primary/10"
                      : "border-gray-200"
                    }`}
                >
                  {t.type_name}
                </div>
              ))
            )}
          </div>
        </PopUpModal>
      </PageWrapper>
    </Layout>
  );
};


export default Rates;

