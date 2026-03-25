import React, { useState, useEffect } from 'react';
import { Layers, Save, Edit2, PlusCircle, AlertTriangle } from 'lucide-react';

interface Lot { lot_id: number; name: string; capacity: number; }
interface Zone { zone_id: number; lot_id: number; name: string; color_code: string; lot_name?: string; }
interface Space { space_id: number; zone_id: number; space_code: string; space_type: string; status: string; zone_name?: string; lot_id?: number;}

interface LotManagerProps {
  lot: Lot;
  allZones: Zone[];
  allSpaces: Space[];
  onEditZone: (zone: Zone) => void;
  onEditSpace: (space: Space) => void;
  onSaveLot: (lotId: number, name: string, capacity: number) => Promise<void>;
  refreshData: () => void; 
}

export default function LotManager({ lot, allZones, allSpaces, onEditZone, onEditSpace, onSaveLot, refreshData }: LotManagerProps) {
  const [name, setName] = useState(lot.name);
  const [capacity, setCapacity] = useState(lot.capacity);
  const [isSaving, setIsSaving] = useState(false);
  const [isAppending, setIsAppending] = useState(false);

  const [appendForm, setAppendForm] = useState({
    zone_id: '',
    prefix: '',
    start_number: 1,
    count: 10,
    space_type: 'General'
  });

  useEffect(() => {
    setName(lot.name);
    setCapacity(lot.capacity);
    setAppendForm(prev => ({ ...prev, zone_id: '' })); 
  }, [lot]);

  const managedLotZones = allZones.filter(z => z.lot_id === lot.lot_id);
  const managedLotSpaces = allSpaces.filter(s => managedLotZones.some(z => z.zone_id === s.zone_id));

  // 👇 CAPACITY CALCULATIONS 👇
  const currentSpaceCount = managedLotSpaces.length;
  const availableCapacity = lot.capacity - currentSpaceCount;
  const isAtCapacity = availableCapacity <= 0;

  const handleSubmitLot = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    await onSaveLot(lot.lot_id, name, capacity);
    setIsSaving(false);
  };

  const handleAppendSpaces = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appendForm.zone_id) return alert("Please select a zone to append spaces to.");
    
    // Extra safeguard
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
          lot_id: lot.lot_id,
          ...appendForm
        })
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message);
        refreshData(); 
      } else {
        alert(data.message);
      }
    } catch (err) {
      alert("Failed to append spaces. Check console.");
    } finally {
      setIsAppending(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* Left Column */}
      <div className="space-y-6">
        
        {/* 1. Edit Lot Details */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h2 className="text-xl font-bold mb-6 flex items-center">
            <Layers className="mr-2 text-indigo-600"/> Edit Lot Details
          </h2>
          
          {/* Capacity Progress Bar */}
          <div className="mb-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
            <div className="flex justify-between text-sm font-bold mb-2">
              <span className="text-slate-600">Usage</span>
              <span className={isAtCapacity ? "text-red-600" : "text-indigo-600"}>
                {currentSpaceCount} / {lot.capacity} Spaces
              </span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
              <div 
                className={`h-2.5 rounded-full ${isAtCapacity ? 'bg-red-500' : 'bg-indigo-600'}`} 
                style={{ width: `${Math.min((currentSpaceCount / lot.capacity) * 100, 100)}%` }}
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

        {/* 2. Quick Append Spaces Tool */}
        <div className={`p-6 rounded-xl shadow-sm border transition-colors ${isAtCapacity ? 'bg-red-50 border-red-200' : 'bg-emerald-50 border-emerald-200'}`}>
          <h2 className={`text-xl font-bold mb-4 flex items-center ${isAtCapacity ? 'text-red-900' : 'text-emerald-900'}`}>
            <PlusCircle className={`mr-2 ${isAtCapacity ? 'text-red-600' : 'text-emerald-600'}`}/> 
            Auto-Append Spaces
          </h2>
          
          {isAtCapacity ? (
            <div className="flex items-center text-red-700 bg-red-100 p-3 rounded-lg">
              <AlertTriangle className="w-5 h-5 mr-2 shrink-0" />
              <p className="text-sm font-bold">This lot has reached its maximum capacity of {lot.capacity}. Increase capacity above to add more spaces.</p>
            </div>
          ) : (
            <>
              <p className="text-sm text-emerald-700 mb-4">You have room to add <b>{availableCapacity}</b> more spaces to this lot.</p>
              <form onSubmit={handleAppendSpaces} className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-emerald-900 mb-1">Target Zone</label>
                  <select required value={appendForm.zone_id} onChange={e => setAppendForm({...appendForm, zone_id: e.target.value})} className="w-full p-2 border border-emerald-300 rounded focus:ring-2 focus:ring-emerald-500 bg-white">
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

                <button type="submit" disabled={isAppending || managedLotZones.length === 0} className="w-full bg-emerald-600 text-white py-3 rounded-lg font-bold hover:bg-emerald-700 transition-all disabled:opacity-50">
                  {isAppending ? 'Generating...' : 'Generate & Append Spaces'}
                </button>
              </form>
            </>
          )}
        </div>

        {/* 3. Existing Zones List */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h2 className="text-xl font-bold mb-4">Zones in this Lot</h2>
          <div className="space-y-3">
            {managedLotZones.length === 0 ? (
              <p className="text-sm text-gray-500 italic">No zones exist in this lot yet.</p>
            ) : (
              managedLotZones.map(z => (
                <div key={z.zone_id} className="flex items-center justify-between p-3 border border-gray-100 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full shadow-inner" style={{ backgroundColor: z.color_code }}></div>
                    <span className="font-bold text-gray-800">{z.name}</span>
                  </div>
                  <button onClick={() => onEditZone(z)} className="text-indigo-600 hover:text-indigo-800 text-sm font-bold flex items-center bg-white px-3 py-1.5 rounded border border-gray-200 shadow-sm">
                    <Edit2 size={14} className="mr-1" /> Edit
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Right Column: Live Visual Overview */}
      <div className="bg-slate-100 p-6 rounded-xl border border-slate-200 h-[800px] overflow-y-auto shadow-inner">
        <h2 className="text-xl font-black text-slate-800 mb-2">Lot Layout Overview</h2>
        <p className="text-sm text-slate-500 mb-6">A visual map of all spaces currently inside this parking lot.</p>
        
        {managedLotZones.map(zone => {
          const zonePreview = managedLotSpaces.filter(s => s.zone_id === zone.zone_id);
          if (zonePreview.length === 0) return null;

          return (
            <div key={zone.zone_id} className="mb-6 bg-white p-4 rounded-xl border-2 shadow-sm" style={{ borderColor: zone.color_code }}>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: zone.color_code }} />
                <h3 className="text-xs font-black uppercase tracking-widest" style={{ color: zone.color_code }}>{zone.name}</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {zonePreview.map(slot => (
                  <div key={slot.space_id} className="w-12 h-12 rounded border flex flex-col items-center justify-center bg-slate-50 relative group cursor-pointer transition-transform hover:scale-105" onClick={() => onEditSpace(slot)}>
                    <span className="text-[10px] font-black text-slate-700">{slot.space_code}</span>
                    {slot.space_type !== 'General' && <span className="text-[7px] font-bold text-indigo-600 mt-0.5">{slot.space_type}</span>}
                    
                    {/* Hover overlay to indicate it's editable */}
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