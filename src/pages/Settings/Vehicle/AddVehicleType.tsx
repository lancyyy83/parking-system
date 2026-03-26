import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../../components/Layout';
import PageWrapper from '@/components/PageWrapper';
import { Car, Plus, Loader2, AlertCircle, Edit2, Trash2 } from 'lucide-react';
import Modal from '@/components/Modal';
import { useCallback } from 'react';
import PopUpModal from '@/components/pop_up_modal';


type VehicleType = {
    type_id: number;
    type_name: string;
};

const VehicleTypes = () => {

    const [selectedType, setSelectedType] = useState<VehicleType | null>(null);
    const [editName, setEditName] = useState('');
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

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

    // EDIT HANDLER (for future use if you want to implement editing)
    const handleEditClick = (type: VehicleType) => {
        setSelectedType(type);
        setEditName(type.type_name);
        setIsModalOpen(true);
    };
    const handleUpdateVehicleType = async () => {
        if (!editName.trim() || !selectedType) return;

        try {
            setSubmitting(true);
            const token = sessionStorage.getItem('token');

            const res = await fetch(`/api/vehicle-types/${selectedType.type_id}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ name: editName.trim() })
            });

            if (!res.ok) throw new Error("Failed to update");

            setIsModalOpen(false);
            setSelectedType(null);
            setEditName('');
            fetchVehicleTypes();

        } catch (err: any) {
            alert(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    // DELETE HANDLER
    const handleDeleteVehicleType = async () => {
        if (!selectedType) return;

        try {
            const token = sessionStorage.getItem('token');

            const res = await fetch(`/api/vehicle-types/${selectedType.type_id}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            if (!res.ok) throw new Error("Failed to delete");

            setShowDeleteConfirm(false);
            setSelectedType(null);
            fetchVehicleTypes();

        } catch (err: any) {
            alert(err.message);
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
                <div className="max-w-full mx-auto">

                    {/* HEADER (unchanged) */}
                    <div className="flex items-center justify-between mb-6">

                        <button
                            onClick={() => setIsModalOpen(true)}
                            className="flex items-center gap-2 px-6 py-2.5 w-fit bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg ml-auto"
                        >
                            <Plus className="w-4 h-4 mr-2" />
                            Add Type
                        </button>

                    </div>

                    {/* TABLE SECTION - MATCH HISTORY DESIGN */}
                    <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
                        {loading ? (
                            <div className="p-12 text-center">
                                <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
                                <p className="text-gray-500">Loading vehicle types...</p>
                            </div>
                        ) : error ? (
                            <div className="p-12 text-center text-red-500">
                                {error}
                            </div>
                        ) : (
                            <table className="w-full text-left border-collapse">

                                {/* HEADER */}
                                <thead className="bg-slate-50 border-b border-slate-200">
                                    <tr>
                                        <th className="w-1/4 px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
                                            ID
                                        </th>
                                        <th className="w-1/2 px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
                                            Vehicle Type
                                        </th>
                                        <th className="w-1/4 px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>

                                {/* BODY */}
                                <tbody className="divide-y divide-slate-100">
                                    {data.length > 0 ? data.map((item) => (
                                        <tr
                                            key={item.type_id}
                                            className="hover:bg-slate-50/50 transition-colors"
                                        >
                                            {/* ID */}
                                            <td className="px-6 py-5 text-sm font-bold text-slate-800">
                                                {item.type_id}
                                            </td>

                                            {/* NAME */}
                                            <td className="px-6 py-5">
                                                <div className="flex items-center gap-3">
                                                    <div className="p-2 bg-blue-50 rounded-lg">
                                                        <Car size={18} className="text-blue-600" />
                                                    </div>
                                                    <p className="font-bold text-slate-900">
                                                        {item.type_name || item.name}
                                                    </p>
                                                </div>
                                            </td>

                                            {/* ACTIONS */}
                                            <td className="px-6 py-5 text-center">
                                                <div className="flex items-center justify-center gap-2">

                                                    {/* EDIT */}
                                                    <button
                                                        onClick={() => handleEditClick(item)}
                                                        className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                                                    >
                                                        <Edit2 className="w-4 h-4 text-slate-400" />
                                                    </button>

                                                    {/* DELETE */}
                                                    <button
                                                        onClick={() => {
                                                            setSelectedType(item);
                                                            setShowDeleteConfirm(true);
                                                        }}
                                                        className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                                                    >
                                                        <Trash2 className="w-4 h-4 text-red-400" />
                                                    </button>

                                                </div>
                                            </td>
                                        </tr>
                                    )) : (
                                        <tr>
                                            <td colSpan={3} className="px-6 py-12 text-center text-slate-400">
                                                No vehicle types found
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        )}
                    </div>

                </div>

                <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} size="sm">
                    <div className="p-6">

                        <h2 className="text-xl font-semibold mb-4">
                            {selectedType ? "Edit Vehicle Type" : "Add Vehicle Type"}
                        </h2>

                        <label className="text-sm text-gray-600">
                            Vehicle Type Name
                        </label>

                        <input
                            type="text"
                            value={selectedType ? editName : newTypeName}
                            onChange={(e) =>
                                selectedType
                                    ? setEditName(e.target.value)
                                    : setNewTypeName(e.target.value)
                            }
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
                                    if (selectedType) {
                                        handleUpdateVehicleType();
                                    } else {
                                        if (!newTypeName.trim()) return;
                                        setShowConfirm(true);
                                    }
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

                <PopUpModal
                    isOpen={showDeleteConfirm}
                    onClose={() => setShowDeleteConfirm(false)}
                    onConfirm={handleDeleteVehicleType}
                    variant="error"
                    title="Delete Vehicle Type"
                    description={`Are you sure you want to delete "${selectedType?.type_name || selectedType?.name}"?`}
                    confirmText="Yes, Delete"
                    cancelText="Cancel"
                />
            </PageWrapper>
        </Layout>
    );
};

export default VehicleTypes;