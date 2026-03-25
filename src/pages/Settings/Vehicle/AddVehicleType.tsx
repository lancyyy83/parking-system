import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../../components/Layout';
import PageWrapper from '@/components/PageWrapper';
import { Car, Plus, Loader2, ArrowLeft } from 'lucide-react';
import Modal from '@/components/Modal';
import { useCallback } from 'react';
import PopUpModal from '@/components/pop_up_modal';


type VehicleType = {
    type_id: number;
    type_name: string;
};

const VehicleTypes = () => {
    const API_BASE = "http://localhost:5006/api";
    const [showConfirm, setShowConfirm] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [newTypeName, setNewTypeName] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [data, setData] = useState<VehicleType[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const handleAddVehicleType = async () => {
        if (!newTypeName.trim()) return;

        try {
            setSubmitting(true);

            const token = sessionStorage.getItem('token');

            const res = await fetch(`${API}/vehicle-types`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    type_name: newTypeName
                })
            });

            if (!res.ok) {
                throw new Error('Failed to add vehicle type');
            }

            setNewTypeName('');
            setIsModalOpen(false);

            // refresh table
            fetchVehicleTypes();

        } catch (err: any) {
            alert(err.message || 'Error adding vehicle type');
        } finally {
            setSubmitting(false);
        }
    };

    const confirmAddVehicleType = async () => {
        if (!newTypeName.trim()) {
            alert("Please enter a vehicle type name");
            return;
        }

        try {
            setSubmitting(true);
            const token = sessionStorage.getItem('token');

            const res = await fetch('http://localhost:5006/api/vehicle-types', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    name: newTypeName.trim()
                })
            });

            let responseData;
            try {
                responseData = await res.json();
            } catch (e) {
                responseData = {};
            }

            if (!res.ok) {
                throw new Error(responseData.error || `Server error (${res.status})`);
            }

            // Success
            setShowConfirm(false);
            setIsModalOpen(false);
            setNewTypeName('');
            await fetchVehicleTypes();
            setShowSuccess(true);

        } catch (err: any) {
            console.error("Add Vehicle Type Error:", err);
            if (err.message.includes("already exists")) {
                alert("This vehicle type already exists. Please choose a different name.");
            } else {
                alert(err.message || "Failed to add vehicle type. Please try again.");
            }
        } finally {
            setSubmitting(false);
        }
    };

    // ✅ SAME STYLE AS BOOKING.TSX
    const fetchVehicleTypes = async () => {
        try {
            const token = sessionStorage.getItem('token');

            const res = await fetch('/api/vehicle-types', {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            

            if (!res.ok) {
                throw new Error('Failed to fetch vehicle types');
            }

            const result = await res.json();
            console.log("VEHICLE TYPES API:", result);
            setData(Array.isArray(result) ? result : []);

        } catch (err: any) {
            setError(err.message || 'Something went wrong');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchVehicleTypes();
    }, []);

    return (
        <Layout>
            <PageWrapper>
                <div className="max-w-5xl mx-auto">

                    {/* HEADER (unchanged) */}
                    <div className="flex items-center justify-between mb-6">

                        <div>
                            <Link
                                to="/settings"
                                className="inline-flex items-center text-sm text-gray-600 hover:text-black mb-3"
                            >
                                <ArrowLeft className="w-4 h-4 mr-2" />
                                Back to Settings
                            </Link>

                            <div className="flex items-center space-x-3">
                                <div className="p-3 bg-blue-50 rounded-xl">
                                    <Car className="w-6 h-6 text-blue-600" />
                                </div>

                                <h1 className="text-2xl font-semibold text-gray-800">
                                    Vehicle Types
                                </h1>
                            </div>

                            <p className="text-gray-600 mt-2">
                                Manage all vehicle classifications used for parking rates and entry validation.
                            </p>
                        </div>

                        <button
                            onClick={() => setIsModalOpen(true)}
                            className="bg-black text-white px-5 py-3 rounded-lg hover:bg-gray-800 inline-flex items-center"
                        >
                            <Plus className="w-4 h-4 mr-2" />
                            Add Type
                        </button>

                    </div>

                    {/* TABLE CONTAINER (IMPROVED LIKE BOOKING STYLE) */}
                    <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">

                        {loading ? (
                            <div className="flex items-center justify-center py-10">
                                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                                Loading...
                            </div>

                        ) : error ? (
                            <div className="p-6 text-red-500">{error}</div>

                        ) : data.length === 0 ? (
                            <div className="p-10 text-center text-gray-500">
                                No vehicle types found.
                            </div>

                        ) : (
                            <>
                                {/* HEADER ROW LIKE BOOKING STYLE */}
                                <div className="px-6 py-4 border-b bg-gray-50 flex justify-between items-center">
                                    <p className="font-bold text-gray-700">Vehicle Types</p>
                                    <span className="text-sm text-gray-500">
                                        Total: {data.length}
                                    </span>
                                </div>

                                <table className="w-full text-left">
                                    <thead>
                                        <tr className="text-xs uppercase text-gray-500 border-b">
                                            <th className="px-6 py-3">ID</th>
                                            <th className="px-6 py-3">Type Name</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {data.map((item) => (
                                            <tr
                                                key={item.type_id}
                                                className="border-b hover:bg-gray-50 transition"
                                            >
                                                <td className="px-6 py-4 font-medium text-gray-600">
                                                    {item.type_id}
                                                </td>

                                                <td className="px-6 py-4 font-semibold text-gray-800">
                                                    {item.type_name || item.name}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </>
                        )}

                    </div>

                </div>

                <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} size="sm">
                    <div className="p-6">

                        <h2 className="text-xl font-semibold mb-4">
                            Add Vehicle Type
                        </h2>

                        <label className="text-sm text-gray-600">
                            Vehicle Type Name
                        </label>

                        <input
                            type="text"
                            value={newTypeName}
                            onChange={(e) => setNewTypeName(e.target.value)}
                            placeholder="e.g. Sedan, SUV, Truck"
                            className="w-full mt-2 px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                        />

                        <div className="flex justify-end space-x-3 mt-6">
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="px-4 py-2 text-gray-600 hover:text-black"
                            >
                                Cancel
                            </button>

                            <button
                                onClick={() => {
                                    if (!newTypeName.trim()) return;
                                    setShowConfirm(true);
                                }}
                                disabled={submitting}
                                className="bg-black text-white px-5 py-2 rounded-lg hover:bg-gray-800 flex items-center"
                            >
                                Save
                            </button>
                        </div>

                    </div>
                </Modal>

                <PopUpModal
                    isOpen={showConfirm}
                    onClose={() => setShowConfirm(false)}
                    onConfirm={confirmAddVehicleType}
                    variant="confirm"
                    title="Add Vehicle Type"
                    description={`Are you sure you want to add "${newTypeName}"?`}
                    confirmText={submitting ? "Adding..." : "Yes, Add"}
                    cancelText="Cancel"
                />

                <PopUpModal
                    isOpen={showSuccess}
                    onClose={() => {
                        setShowSuccess(false);
                        // Optional: refresh the list again just in case
                        fetchVehicleTypes();
                    }}
                    variant="success"
                    title="Success!"
                    description="Vehicle type has been added successfully."
                    confirmText="OK"
                />
            </PageWrapper>
        </Layout>
    );
};

export default VehicleTypes;