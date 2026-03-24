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
  const [vehicleTypes, setVehicleTypes] = useState<any[]>([]);
  const [selectedTypeId, setSelectedTypeId] = useState<number | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [rates, setRates] = useState<any[]>([]);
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

  const fetchVehicleTypes = async () => {
    const token = sessionStorage.getItem("token");

    const res = await fetch("/api/rates/vehicle-types", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await res.json();
    setVehicleTypes(data);
  };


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

  // 🔹 Add new vehicle type
  useEffect(() => {
    fetchRates();
    fetchVehicleTypes();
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
    if (!selectedTypeId) {
      alert("Please select a vehicle type first");
      return;
    }

    try {
      const token = sessionStorage.getItem("token");

      const res = await fetch("/api/rates", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type_id: selectedTypeId,           // ← use the id you already have
          base_rate: 0,
          hourly_rate: 0,
          overnight_rate: 0,
        }),
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText || "Create failed");
      }

      const data = await res.json();
      console.log("Created:", data);

      setSelectedTypeId(null);

      await fetchRates();
      await fetchVehicleTypes();

    } catch (err) {
      console.error("Create error:", err);
      alert("Failed to create rate: " + (err.message || "Unknown error"));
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
      setShowSuccessModal(true);
      fetchRates();


    } catch (err) {
      console.error("Failed to update rate", err);
    }
  };


  // 🔹 Click outside handler
  


  return (
    <Layout>
      <PageWrapper>
        <div className="w-full-7xl mx-auto">
          {/* Rates Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
            {rates.map((rate, index) => {
              const Icon = getVehicleIcon(rate.vehicle_type);
              const gradientColor = getVehicleColor(rate.vehicle_type);
              const borderColor = getBorderColor(rate.vehicle_type);


              return (
                <div
                  key={rate.rate_id}
                  ref={(el) => {
                    if (el) cardRefs.current.set(rate.rate_id, el);
                    else cardRefs.current.delete(rate.rate_id);
                  }}
                  className={`group relative bg-white rounded-3xl shadow-lg border-2 transition-all duration-300 overflow-hidden `}
                >
                  {/* Gradient Header Bar */}
                  <div className={`absolute top-0 left-0 right-0 h-2 bg-gradient-to-r ${gradientColor}`}></div>
                 
                  {/* Decorative Corner */}
                  <div className={`absolute top-0 right-0 w-40 h-40 bg-gradient-to-bl ${gradientColor} opacity-5 rounded-bl-full`}></div>


                  <div className="relative p-8">

                    
                    <div className="relative p-8">

                      {/* HEADER */}
                      <div className="flex items-center gap-4 mb-6">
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

                      {/* ✅ NOW SEPARATE BLOCK (VERTICAL LIKE BEFORE) */}
                      <div className="space-y-5">

                        {/* Base Rate */}
                        <div className="bg-gradient-to-br from-gray-50 to-white rounded-2xl p-5 border-2 border-gray-100">
                          <div className="flex items-baseline justify-between mb-2">
                            <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                              Base Rate
                            </span>
                            <span className="text-xs font-medium text-gray-400">
                              max. 4 hours
                            </span>
                          </div>
                          <p className="text-4xl font-black text-gray-900">
                            ₱{rate.base_rate}
                          </p>
                        </div>

                        {/* Extended + Overnight */}
                        <div className="grid grid-cols-2 gap-4">
                          <div className="bg-gradient-to-br from-blue-50 to-white rounded-xl p-4 border border-blue-100">
                            <span className="text-xs font-bold text-blue-600 uppercase tracking-wider block mb-2">
                              Extended
                            </span>
                            <p className="text-xl font-black text-gray-900">
                              ₱{rate.hourly_rate}
                            </p>
                            <p className="text-xs text-gray-500 mt-1">per hour</p>
                          </div>

                          <div className="bg-gradient-to-br from-purple-50 to-white rounded-xl p-4 border border-purple-100">
                            <span className="text-xs font-bold text-purple-600 uppercase tracking-wider block mb-2">
                              Overnight
                            </span>
                            <p className="text-xl font-black text-gray-900">
                              {rate.overnight_rate ? `₱${rate.overnight_rate}` : "N/A"}
                            </p>
                            <p className="text-xs text-gray-500 mt-1">flat rate</p>
                          </div>
                        </div>

                      </div>
                    </div>


                    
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
       
      
      </PageWrapper>
    </Layout>
  );
};


export default Rates;

