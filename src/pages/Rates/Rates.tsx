import { DollarSign, Car, Truck, Clock, Bike, Check } from 'lucide-react';
import Layout from '../../components/Layout';
import PageWrapper from '@/components/PageWrapper';
import { useState, useEffect, useRef } from 'react';
import { Button } from "@/components/ui/button"
import axios from "axios";
import Modal from "@/components/Modal";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

const iconMap: any = {
  Motorcycle: Bike,
  Car: Car,
  Van: Car,
  Truck: Truck
};

const colorMap: any = {
  Motorcycle: "border-blue-500",
  Car: "border-green-500",
  Van: "border-purple-500",
  Truck: "border-red-500"
};

const Rates = () => {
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
      const res = await axios.get("/api/rates");
      setRates(res.data);
    } catch (err) {
      console.error("Failed to load rates", err);
    }
  };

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
      await axios.put(`/api/rates/${rate.rate_id}`, {
        base_rate: rate.base_rate,
        hourly_rate: rate.hourly_rate,
        overnight_rate: rate.overnight_rate
      });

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
        <div className="w-full-6xl mx-auto">

        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center">
              <DollarSign className="text-white" size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Parking Rates</h1>
              <p className="text-gray-600 mt-1">
                Effective March 2026 – Subject to change without prior notice
              </p>
            </div>
          </div>
        </div>

        {/* Rates Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-6">
          {rates.map((rate, index) => {
            const Icon = iconMap[rate.vehicle_type] || Car;
            const borderColor = colorMap[rate.vehicle_type] || "border-gray-400";

            return (
              <div
                key={rate.rate_id}
                ref={(el) => {
                  if (el) cardRefs.current.set(rate.rate_id, el);
                  else cardRefs.current.delete(rate.rate_id);
                }}
                onClick={() => setEditingId(rate.rate_id)}
                className={`bg-white p-6 rounded-xl shadow-sm border-l-4 ${borderColor} cursor-pointer hover:shadow-md transition`}
              >

                <div className="flex items-center gap-3 mb-4">
                  <Icon size={24} className="text-gray-700" />
                  <h3 className="text-lg font-semibold text-gray-900">
                    {rate.vehicle_type}
                  </h3>
                </div>

                {editingId === rate.rate_id ? (
                  <div className="space-y-3">
                    <span className="font-medium">Base Hourly Rate (max. 4 hours):</span>
                    <input
                      className="w-full border p-2 rounded"
                      value={rate.base_rate}
                      onChange={(e) => handleChange(index, "base_rate", e.target.value)}
                    />
                    <span className="font-medium">Extended Hourly Rate:</span>
                    <input
                      className="w-full border p-2 rounded"
                      value={rate.hourly_rate}
                      onChange={(e) => handleChange(index, "hourly_rate", e.target.value)}
                    />
                    <span className="font-medium">Overnight Rate:</span>
                    <input
                      className="w-full border p-2 rounded"
                      value={rate.overnight_rate || ""}
                      onChange={(e) => handleChange(index, "overnight_rate", e.target.value)}
                    />
                    <Button
                      type="button"
                      variant="modalButton"
                      size="xl"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSave(rate);
                      }}
                    >
                      Save
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3 text-gray-700">
                    <div>
                      <span className="font-medium">Base Hourly Rate (max. 4 hours):</span>
                      <p className="text-xl font-bold">₱{rate.base_rate}</p>
                    </div>
                    <div>
                      <span className="font-medium">Extended Hourly Rate:</span>
                      <p>₱{rate.hourly_rate} / hr</p>
                    </div>
                    <div>
                      <span className="font-medium">Overnight Rate:</span>
                      <p>{rate.overnight_rate ? `₱${rate.overnight_rate}` : "N/A"}</p>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Notes */}
        <div className="mt-10 bg-white p-6 rounded-xl shadow-sm border">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Clock size={20} className="text-gray-600" />
            Important Information
          </h2>
          <ul className="space-y-2 text-gray-700">
            <li>• 15-minute grace period for quick drop-off/pick-up</li>
            <li>• Lost ticket fee: ₱1,000 or maximum daily rate</li>
            <li>• Overnight parking encouraged in designated areas only</li>
            <li>• Trucks / commercial vehicles require admin approval</li>
            <li>• Rates may vary during special events</li>
          </ul>
        </div>

        {/* Success Modal */}
        <Modal isOpen={showSuccessModal} onClose={() => setShowSuccessModal(false)}>
          <div className="text-center space-y-2">
            <div className="flex items-center justify-center w-16 h-16 mx-auto bg-green-100 rounded-full">
              <Check size={32} className="text-green-600" />
            </div>
            <h2 className="text-lg font-bold text-green-600">RATES UPDATED</h2>
            <p className="text-gray-600">Parking rates have been successfully updated.</p>
            <Button variant="modalButton" size="xl" onClick={() => setShowSuccessModal(false)}>OK</Button>
          </div>
        </Modal>

        </div>
      </PageWrapper>
    </Layout>
  );
};

export default Rates;