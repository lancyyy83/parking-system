import React, { useState, useEffect } from 'react';
import { Layers, Save, Edit2, PlusCircle, AlertTriangle, CheckCircle, Map } from 'lucide-react';

interface Lot { lot_id: number; name: string; capacity: number; }
interface Zone { zone_id: number; lot_id: number; name: string; color_code: string; lot_name?: string; }
interface Space { space_id: number; zone_id: number; space_code: string; space_type: string; status: string; zone_name?: string; lot_id?: number; dedicated_vehicle_type_id?: number | null; }

// NEW: Define the interface for the dynamic vehicle types
interface VehicleType { type_id: number; type_name: string; }

interface LotManagerProps {
  lot: Lot;
  allZones: Zone[];
  allSpaces: Space[];
  vehicleTypes: VehicleType[]; // 👈 Prop now active
  onEditZone: (zone: Zone) => void;
  onEditSpace: (space: Space) => void;
  onSaveLot: (lotId: number, name: string, capacity: number) => Promise<void>;
  refreshData: () => void; 
}

export default function LotManager({ lot, allZones, allSpaces, vehicleTypes, onEditZone, onEditSpace, onSaveLot, refreshData }: LotManagerProps) {
  
  // 🛡️ BULLETPROOFING
  const safeLot = lot || { lot_id: 0, name: 'Unknown Lot', capacity: 0 };
  const safeZones = Array.isArray(allZones) ? allZones : [];
  const safeSpaces = Array.isArray(allSpaces) ? allSpaces : [];
  const safeVehicles = Array.isArray(vehicleTypes) ? vehicleTypes : []; // 👈 Safety check

  const [name, setName] = useState(safeLot.name);
  const [capacity, setCapacity] = useState(safeLot.capacity);
  const [isSaving, setIsSaving] = useState(false);
  const [isAppending, setIsAppending] = useState(false);

  // --- NEW: Add Zone State ---
  const [showAddZone, setShowAddZone] = useState(false);
  const [newZoneForm, setNewZoneForm] = useState({ name: '', color_code: '#3b82f6' });

  const [successModal, setSuccessModal] = useState({ show: false, title: '', message: '' });

  const [appendForm, setAppendForm] = useState({
    zone_id: '',
    prefix: '',
    start_number: 1,
    count: 10,
    space_type: 'General',
    dedicated_vehicle_type_id: '' as number | string
  });

  useEffect(() => {
    if (lot) {
      setName(lot.name || '');
      setCapacity(lot.capacity || 0);
      setAppendForm(prev => ({ ...prev, zone_id: '' })); 
    }
  }, [lot]);

  const managedLotZones = safeZones.filter(z => z && z.lot_id === safeLot.lot_id);
  const managedLotSpaces = safeSpaces.filter(s => s && managedLotZones.some(z => z.zone_id === s.zone_id));

  const currentSpaceCount = managedLotSpaces.length;
  const availableCapacity = (safeLot.capacity || 0) - currentSpaceCount;
  const isAtCapacity = availableCapacity <= 0;

  const handleSubmitLot = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    await onSaveLot(safeLot.lot_id, name, capacity);
    setIsSaving(false);
  };

  // --- NEW: Handle Add Zone ---
  const handleAddZone = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = sessionStorage.getItem('token');
      const res = await fetch('/api/facility/zones', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ lot_id: safeLot.lot_id, ...newZoneForm })
      });
      if (res.ok) {
        setSuccessModal({ show: true, title: 'Zone Created', message: `Zone "${newZoneForm.name}" was successfully added to this lot.` });
        setNewZoneForm({ name: '', color_code: '#3b82f6' });
        setShowAddZone(false);
        refreshData();
      }
    } catch (err) { console.error("Add Zone Error:", err); }
  };

  const handleAppendSpaces = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appendForm.zone_id) return alert("Please select a zone to append spaces to.");
    
    if (appendForm.count > availableCapacity) {
      return alert(`You can only add ${availableCapacity} more spaces to this lot!`);
    }

    setIsAppending(true);
    try {
      const token = sessionStorage.getItem('token');
      const res = await fetch('/api/facility/spaces/bulk-append', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lot_id: safeLot.lot_id,
          ...appendForm
        })
      });
      const data = await res.json();
      if (res.ok) {
        setSuccessModal({ show: true, title: 'Spaces Appended!', message: data.message || 'Success' });
        refreshData(); 
      } else {
        alert(data.message || 'Failed to append spaces.');
      }
    } catch (err) {
      console.error("Append Error:", err);
      alert("Failed to append spaces. Check console.");
    } finally {
      setIsAppending(false);
    }
  };

  if (!lot) return <div className="p-8 text-center text-slate-500 font-bold">Loading Lot Data...</div>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 relative">
      
      {/* SUCCESS MODAL OVERLAY */}
      {successModal.show && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-[100]">
          <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-sm text-center transform transition-all border border-slate-200">
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-emerald-600" />
            </div>
            <h3 className="text-2xl font-black text-slate-800 mb-2">{successModal.title}</h3>
            <p className="text-slate-500 mb-6">{successModal.message}</p>
            <button 
              onClick={() => setSuccessModal({ show: false, title: '', message: '' })} 
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-4 rounded-xl transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Left Column */}
      <div className="space-y-6">
        
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h2 className="text-xl font-bold mb-6 flex items-center">
            <Layers className="mr-2 text-indigo-600"/> Edit Lot Details
          </h2>
          
          <div className="mb-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
            <div className="flex justify-between text-sm font-bold mb-2">
              <span className="text-slate-600">Usage</span>
              <span className={isAtCapacity ? "text-red-600" : "text-indigo-600"}>
                {currentSpaceCount} / {safeLot.capacity} Spaces
              </span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
              <div 
                className={`h-2.5 rounded-full ${isAtCapacity ? 'bg-red-500' : 'bg-indigo-600'}`} 
                style={{ width: `${Math.min((currentSpaceCount / Math.max(safeLot.capacity, 1)) * 100, 100)}%` }}
              ></div>
            </div>
          </div>

          <form onSubmit={handleSubmitLot} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Lot Name</label>
              <input required type="text" value={name} onChange={e => setName(e.target.value)} className="w-full text-lg p-3 border border-slate-300 rounded-lg font-bold focus:ring-2 focus:ring-indigo-600" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Total Capacity Target</label>
              <input required type="number" min={currentSpaceCount} value={capacity} onChange={e => setCapacity(Number(e.target.value))} className="w-full text-lg p-3 border border-slate-300 rounded-lg font-bold focus:ring-2 focus:ring-indigo-600" />
              <p className="text-xs text-slate-500 mt-1">Cannot be set lower than the {currentSpaceCount} spaces already existing.</p>
            </div>
            <button type="submit" disabled={isSaving} className="w-full bg-indigo-600 text-white py-4 rounded-xl font-black text-lg hover:bg-indigo-700 shadow-lg shadow-indigo-200 flex justify-center items-center mt-4 disabled:opacity-70 transition-all">
              <Save className="mr-2"/> {isSaving ? 'Saving...' : 'Save Lot Updates'}
            </button>
          </form>
        </div>

        {/* --- NEW: ZONES MANAGEMENT SECTION --- */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-slate-800 flex items-center">
                <Map className="mr-2 text-blue-500"/> Zones Management
            </h2>
            <button 
                onClick={() => setShowAddZone(!showAddZone)} 
                className={`text-sm px-3 py-1.5 rounded-lg font-bold transition-colors ${showAddZone ? 'bg-slate-100 text-slate-600' : 'bg-blue-50 text-blue-600 hover:bg-blue-100'}`}
            >
              {showAddZone ? 'Cancel' : '+ Add New Zone'}
            </button>
          </div>

          {showAddZone && (
            <form onSubmit={handleAddZone} className="mb-6 p-4 bg-blue-50 rounded-xl border border-blue-100 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black text-blue-800 uppercase mb-1">Zone Name</label>
                  <input required type="text" value={newZoneForm.name} onChange={e => setNewZoneForm({...newZoneForm, name: e.target.value})} className="w-full p-2 border border-blue-200 rounded-lg text-sm" placeholder="e.g. West Wing" />
                </div>
                <div>
                  <label className="block text-xs font-black text-blue-800 uppercase mb-1">Theme Color</label>
                  <input type="color" value={newZoneForm.color_code} onChange={e => setNewZoneForm({...newZoneForm, color_code: e.target.value})} className="w-full h-9 rounded-lg border border-blue-200 cursor-pointer" />
                </div>
              </div>
              <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded-lg text-sm font-bold shadow-md hover:bg-blue-700 transition-all">Create Zone</button>
            </form>
          )}

          <div className="space-y-2">
            {managedLotZones.length === 0 ? (
                <p className="text-sm text-slate-400 italic">No zones created yet.</p>
            ) : (
                managedLotZones.map(z => (
                <div key={z.zone_id} className="flex items-center justify-between p-3 border border-slate-100 rounded-lg bg-gray-50/50">
                    <div className="flex items-center gap-3">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: z.color_code || '#cccccc' }}></div>
                        <span className="font-bold text-slate-700">{z.name}</span>
                    </div>
                    <button onClick={() => onEditZone(z)} className="text-indigo-600 p-1.5 hover:bg-indigo-50 rounded-lg transition-colors"><Edit2 size={14} /></button>
                </div>
                ))
            )}
          </div>
        </div>

        <div className={`p-6 rounded-xl shadow-sm border transition-colors ${isAtCapacity ? 'bg-red-50 border-red-200' : 'bg-emerald-50 border-emerald-200'}`}>
          <h2 className={`text-xl font-bold mb-4 flex items-center ${isAtCapacity ? 'text-red-900' : 'text-emerald-900'}`}>
            <PlusCircle className={`mr-2 ${isAtCapacity ? 'text-red-600' : 'text-emerald-600'}`}/> 
            Auto-Append Spaces
          </h2>
          
          {isAtCapacity ? (
            <div className="flex items-center text-red-700 bg-red-100 p-3 rounded-lg">
              <AlertTriangle className="w-5 h-5 mr-2 shrink-0" />
              <p className="text-sm font-bold">This lot has reached its maximum capacity of {safeLot.capacity}. Increase capacity above to add more spaces.</p>
            </div>
          ) : (
            <>
              <p className="text-sm text-emerald-700 mb-4">You have room to add <b>{availableCapacity}</b> more spaces to this lot.</p>
              <form onSubmit={handleAppendSpaces} className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-emerald-900 mb-1">Target Zone</label>
                  <select required value={appendForm.zone_id} onChange={e => setAppendForm({...appendForm, zone_id: e.target.value})} className="w-full p-2 border border-emerald-300 rounded focus:ring-2 focus:ring-emerald-500 bg-white text-sm font-bold">
                    <option value="">Select a Zone...</option>
                    {managedLotZones.map(z => <option key={z.zone_id} value={z.zone_id}>{z.name}</option>)}
                  </select>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-emerald-900 mb-1">Code Prefix</label>
                    <input required type="text" placeholder="e.g. N-" value={appendForm.prefix} onChange={e => setAppendForm({...appendForm, prefix: e.target.value.toUpperCase()})} className="w-full p-2 border border-emerald-300 rounded focus:ring-2 focus:ring-emerald-500 uppercase bg-white" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-emerald-900 mb-1">Start At #</label>
                    <input required type="number" min="1" value={appendForm.start_number} onChange={e => setAppendForm({...appendForm, start_number: Number(e.target.value)})} className="w-full p-2 border border-emerald-300 rounded focus:ring-2 focus:ring-emerald-500 bg-white" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-emerald-900 mb-1">How Many?</label>
                    <input required type="number" min="1" max={availableCapacity} value={appendForm.count} onChange={e => setAppendForm({...appendForm, count: Number(e.target.value)})} className="w-full p-2 border border-emerald-300 rounded focus:ring-2 focus:ring-emerald-500 bg-white" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-emerald-900 mb-1">Space Type</label>
                    <select required value={appendForm.space_type} onChange={e => setAppendForm({...appendForm, space_type: e.target.value})} className="w-full p-2 border border-emerald-300 rounded focus:ring-2 focus:ring-emerald-500 bg-white">
                      <option value="General">General</option>
                      <option value="Reserved">Reserved</option>
                      <option value="ADA">ADA</option>
                      <option value="EV">EV</option>
                      <option value="Physician">Physician</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-emerald-900 mb-1">Vehicle Type</label>
                  <select 
                    required 
                    value={appendForm.dedicated_vehicle_type_id} 
                    onChange={e => setAppendForm({...appendForm, dedicated_vehicle_type_id: e.target.value === '' ? '' : Number(e.target.value)})} 
                    className="w-full p-2.5 border border-emerald-300 rounded focus:ring-2 focus:ring-emerald-500 bg-white text-sm"
                  >
                    <option value="">Any Vehicle</option>
                    {safeVehicles.map(v => (
                      <option key={v.type_id} value={v.type_id}>
                        {v.type_name}
                      </option>
                    ))}
                  </select>
                </div>

                <button type="submit" disabled={isAppending || managedLotZones.length === 0} className="w-full bg-emerald-600 text-white py-3 rounded-lg font-bold hover:bg-emerald-700 transition-all disabled:opacity-50">
                  {isAppending ? 'Generating...' : 'Generate & Append Spaces'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      {/* Right Column: Live Visual Overview */}
      <div className="bg-slate-100 p-6 rounded-xl border border-slate-200 h-[800px] overflow-y-auto shadow-inner">
        <h2 className="text-xl font-black text-slate-800 mb-2">Lot Layout Overview</h2>
        <p className="text-sm text-slate-500 mb-6">A visual map. Click a space to edit its individual details.</p>
        
        {managedLotZones.map(zone => {
          const zonePreview = managedLotSpaces.filter(s => s && s.zone_id === zone.zone_id);
          if (zonePreview.length === 0) return null;

          return (
            <div key={zone.zone_id} className="mb-6 bg-white p-4 rounded-xl border-2 shadow-sm" style={{ borderColor: zone.color_code || '#cccccc' }}>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: zone.color_code || '#cccccc' }} />
                <h3 className="text-xs font-black uppercase tracking-widest" style={{ color: zone.color_code || '#64748b' }}>{zone.name}</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {zonePreview.map(slot => (
                  <div key={slot.space_id} className="w-14 h-14 rounded border flex flex-col items-center justify-center bg-slate-50 relative group cursor-pointer transition-transform hover:scale-105" 
                    onClick={() => onEditSpace(slot)} // 👈 Click space to edit
                  >
                    <span className="text-[10px] font-black text-slate-700 leading-none">{slot.space_code}</span>
                    {slot.space_type !== 'General' && <span className="text-[6px] font-bold text-indigo-600 mt-1 uppercase">{slot.space_type}</span>}
                    
                    {/* Display Vehicle Type Name instead of ID */}
                    {slot.dedicated_vehicle_type_id && (
                        <span className="text-[6px] font-black text-slate-400 mt-0.5 border-t border-slate-100 w-full text-center truncate px-1">
                            {safeVehicles.find(v => v.type_id === slot.dedicated_vehicle_type_id)?.type_name || 'ID: ' + slot.dedicated_vehicle_type_id}
                        </span>
                    )}
                    
                    <div className="absolute inset-0 bg-slate-800/80 rounded flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Edit2 className="text-white w-4 h-4" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  );
}