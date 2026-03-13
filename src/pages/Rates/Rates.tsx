import { DollarSign, Car, Truck, Clock, Bike, Check, Info, Edit2, X, Sparkles } from 'lucide-react';
import Layout from '../../components/Layout';
import PageWrapper from '@/components/PageWrapper';
import { useState, useEffect, useRef } from 'react';
import { Button } from "@/components/ui/button";
import axios from "axios";
import Modal from "@/components/Modal";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { motion, type Variants } from "framer-motion";

const iconMap: any = {
  Motorcycle: Bike,
  Car: Car,
  Van: Truck,
  Truck: Truck
};

const colorMap: any = {
  Motorcycle: "from-blue-500 to-blue-600",
  Car: "from-emerald-500 to-emerald-600",
  Van: "from-purple-500 to-purple-600",
  Truck: "from-rose-500 to-rose-600"
};

const borderColorMap: any = {
  Motorcycle: "border-blue-500",
  Car: "border-emerald-500",
  Van: "border-purple-500",
  Truck: "border-rose-500"
};

const Rates = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [rates, setRates] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const cardRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  // 🔹 Fetch rates from DB
  useEffect(() => {
    fetchRates();
  }, []);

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

  // 🔹 Update form values
  const handleChange = (index: number, field: string, value: any) => {
    const updated = [...rates];
    updated[index][field] =
      field === "overnight_rate" && value === ""
        ? null
        : Number(value);
    setRates(updated);
  };

  // 🔹 Save to database
  const handleSave = async (rate: any) => {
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
      setShowSuccessModal(true);
      fetchRates();

    } catch (err) {
      console.error("Failed to update rate", err);
    }
  };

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
              Parking Rates
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <PageWrapper>
        <div className="w-full-7xl mx-auto">

        {/* Header */}
        <div className="mb-8 flex items-center space-x-4">
           <div className="p-3 bg-blue-500 rounded-xl">
              <DollarSign className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent mb-1">Parking Rates</h1>
              <p className="text-gray-600">Subject to change without prior notice</p>
            </div>
            <div className="ml-auto flex items-center gap-3 bg-gradient-to-br from-blue-50 to-white px-4 py-2 rounded-lg border border-blue-200 shadow-md">
              <Clock className="text-blue-600" size={18} />
              <span className="font-mono font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">{currentTime.toLocaleTimeString()}</span>
            </div>
          </div>
          

          {/* Rates Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
            {rates.map((rate, index) => {
              const Icon = iconMap[rate.vehicle_type] || Car;
              const gradientColor = colorMap[rate.vehicle_type] || "from-gray-400 to-gray-500";
              const borderColor = borderColorMap[rate.vehicle_type] || "border-gray-400";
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
                          onClick={(e) => { e.stopPropagation(); handleSave(rate); }}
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

        {/* Success Modal */}
        <Modal isOpen={showSuccessModal} onClose={() => setShowSuccessModal(false)}>
          <div className="text-center py-8">
            {/* Animated Icon */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="w-24 h-24 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner"
            >
              <Check size={56} className="text-white" strokeWidth={3} />
            </motion.div>

            {/* Header */}
            <h2 className="text-3xl font-black text-gray-900 mb-3 tracking-tight">
              Rates Updated!
            </h2>

            {/* Description */}
            <p className="text-gray-600 text-lg mb-6">
              Parking rates have been successfully updated in the system.
            </p>

            {/* Continue Button */}
            <Button
              variant="modalButton"
              size="xl"
              className="w-full py-4 bg-gradient-to-r from-primary to-primary/90 text-white rounded-2xl font-bold text-lg shadow-lg hover:text-white hover:shadow-xl transition-all duration-200"
              onClick={() => setShowSuccessModal(false)}
            >
              Continue
            </Button>
          </div>
        </Modal>

      </PageWrapper>
    </Layout>
  );
};

export default Rates;