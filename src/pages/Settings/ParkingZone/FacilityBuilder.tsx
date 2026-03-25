import { useState } from 'react';
import { Layers, Plus, Trash2, Save, CheckCircle } from 'lucide-react';

// Added vehicleTypes to the props to keep it dynamic
interface VehicleType { type_id: number; type_name: string; }

export default function FacilityBuilder({ 
  onSuccess, 
  vehicleTypes 
}: { 
  onSuccess: () => void; 
  vehicleTypes: VehicleType[] 
}) {
  const [lotName, setLotName] = useState('Main Campus Parking');
  const [zones, setZones] = useState([
    {
      id: Date.now(), 
      name: 'North Wing', 
      color_code: '#3b82f6', 
      prefix: 'N',
      rules: [{ type: 'General', dedicated_vehicle_type_id: '' as string | number, count: 10 }]
    }
  ]);

  // Modal State
  const [successModal, setSuccessModal] = useState({ show: false, message: '' });

  const safeVehicles = Array.isArray(vehicleTypes) ? vehicleTypes : [];

  const addZone = () => setZones([...zones, { 
    id: Date.now(), 
    name: 'New Zone', 
    color_code: '#10b981', 
    prefix: 'Z', 
    rules: [{ type: 'General', dedicated_vehicle_type_id: '', count: 5 }] 
  }]);

  const removeZone = (id: number) => setZones(zones.filter(z => z.id !== id));

  const addRule = (zoneId: number) => setZones(zones.map(z => 
    z.id === zoneId ? { ...z, rules: [...z.rules, { type: 'General', dedicated_vehicle_type_id: '', count: 1 }] } : z
  ));

  const updateRule = (zoneId: number, ruleIndex: number, key: string, value: string | number) => 
    setZones(zones.map(z => {
      if (z.id === zoneId) { 
        const newRules = [...z.rules]; 
        newRules[ruleIndex] = { ...newRules[ruleIndex], [key]: value }; 
        return { ...z, rules: newRules }; 
      }
      return z;
    }));

  interface PreviewSpace {
    space_code: string;
    zone_name: string;
    color_code: string;
    space_type: string;
    status: string;
    vehicle_type_id?: string | number;
  }

  const generatePreviewSpaces = () => {
    const preview: PreviewSpace[] = [];
    zones.forEach(zone => {
      let counter = 1;
      zone.rules.forEach(rule => {
        for (let i = 0; i < rule.count; i++) {
          preview.push({ 
            space_code: `${zone.prefix}-${String(counter).padStart(2, '0')}`, 
            zone_name: zone.name, 
            color_code: zone.color_code, 
            space_type: rule.type, 
            status: 'Available',
            vehicle_type_id: rule.dedicated_vehicle_type_id
          });
          counter++;
        }
      });
    });
    return preview;
  };

  const handleSave = async () => {
    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch('/api/facility/bulk-generate', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          lot_name: lotName, 
          capacity: generatePreviewSpaces().length, 
          zones: zones 
        })
      });
      const data = await response.json();
      if (data.success) {
        setSuccessModal({ show: true, message: 'Facility built and all spaces generated successfully!' });
      } else alert(data.message);
    } catch (err) { 
      console.error("Facility Build Error:", err);
      alert("Failed to connect to server."); 
    }
  };

  const previewSpaces = generatePreviewSpaces();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 relative">
      
      {/* SUCCESS MODAL */}
      {successModal.show && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-[100]">
          <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-sm text-center">
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-emerald-600" />
            </div>
            <h3 className="text-2xl font-black text-slate-800 mb-2">Build Complete</h3>
            <p className="text-slate-500 mb-6">{successModal.message}</p>
            <button 
              onClick={() => { setSuccessModal({ show: false, message: '' }); onSuccess(); }} 
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-4 rounded-xl transition-colors"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {/* LEFT COLUMN: BUILDER */}
      <div className="space-y-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h2 className="text-xl font-bold mb-4 flex items-center"><Layers className="mr-2 text-indigo-600"/> Step 1: Name Your Lot</h2>
          <input type="text" value={lotName} onChange={e => setLotName(e.target.value)} className="w-full text-lg p-3 border border-slate-300 rounded-lg font-bold focus:ring-2 focus:ring-indigo-600" />
        </div>

        <div className="flex items-center justify-between mt-8 mb-4">
          <h2 className="text-xl font-bold">Step 2: Add Zones & Spaces</h2>
          <button onClick={addZone} className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center hover:bg-slate-800 transition-colors">
            <Plus size={16} className="mr-1"/> Add Zone
          </button>
        </div>

        {zones.map((zone, zIndex) => (
          <div key={zone.id} className="bg-white p-5 rounded-xl shadow-sm border-2" style={{ borderColor: zone.color_code + '40' }}>
            <div className="flex gap-3 mb-4">
              <input type="color" value={zone.color_code} onChange={e => { const newZones = [...zones]; newZones[zIndex].color_code = e.target.value; setZones(newZones); }} className="w-12 h-12 rounded cursor-pointer border-none" />
              <div className="flex-1">
                <input type="text" value={zone.name} onChange={e => { const newZones = [...zones]; newZones[zIndex].name = e.target.value; setZones(newZones); }} className="w-full p-2 border border-slate-200 rounded font-bold mb-2" placeholder="Zone Name" />
                <input type="text" value={zone.prefix} onChange={e => { const newZones = [...zones]; newZones[zIndex].prefix = e.target.value; setZones(newZones); }} className="w-full p-2 border border-slate-200 rounded text-sm uppercase" placeholder="Prefix (e.g. A)" maxLength={3} />
              </div>
              <button onClick={() => removeZone(zone.id)} className="text-red-500 hover:bg-red-50 p-2 rounded-lg h-12 transition-colors"><Trash2 size={20}/></button>
            </div>

            <div className="bg-slate-50 p-3 rounded-lg space-y-2">
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex justify-between">
                <span>Space Types to Generate</span>
                <button onClick={() => addRule(zone.id)} className="text-indigo-600 hover:underline">+ Add Type</button>
              </div>
              
              {zone.rules.map((rule, rIndex) => (
                <div key={rIndex} className="flex gap-2 items-center flex-wrap sm:flex-nowrap">
                  <input type="number" min="1" value={rule.count} onChange={e => updateRule(zone.id, rIndex, 'count', Number(e.target.value))} className="w-16 p-2 border rounded text-center shrink-0" />
                  <span className="text-sm text-slate-500">x</span>
                  
                  <select value={rule.type} onChange={e => updateRule(zone.id, rIndex, 'type', e.target.value)} className="flex-1 p-2 border rounded font-medium text-sm">
                    <option value="General">General</option>
                    <option value="ADA">ADA</option>
                    <option value="EV">EV</option>
                    <option value="Physician">Physician</option>
                  </select>

                  <select 
                    value={rule.dedicated_vehicle_type_id} 
                    onChange={e => updateRule(zone.id, rIndex, 'dedicated_vehicle_type_id', e.target.value === '' ? '' : Number(e.target.value))} 
                    className="flex-1 p-2 border rounded font-medium text-slate-600 text-sm"
                  >
                    <option value="">Any Vehicle</option>
                    {safeVehicles.map(v => (
                      <option key={v.type_id} value={v.type_id}>{v.type_name}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        ))}
        <button onClick={handleSave} className="w-full bg-emerald-600 text-white py-4 rounded-xl font-black text-lg hover:bg-emerald-700 flex justify-center items-center shadow-lg transition-all active:scale-95">
          <Save className="mr-2"/> Generate Facility in Database
        </button>
      </div>

      {/* RIGHT COLUMN: PREVIEW */}
      <div className="bg-slate-100 p-6 rounded-xl border border-slate-200 h-[800px] overflow-y-auto shadow-inner">
        <h2 className="text-xl font-black text-slate-800 mb-2">Live Result Preview</h2>
        <p className="text-sm text-slate-500 mb-6">Visual grouping of your new facility layout.</p>
        
        {zones.map(zone => {
          const zonePreview = previewSpaces.filter(s => s.zone_name === zone.name);
          if (zonePreview.length === 0) return null;
          return (
            <div key={zone.name} className="mb-6 bg-white p-4 rounded-xl border-2 shadow-sm" style={{ borderColor: zone.color_code }}>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: zone.color_code }} />
                <h3 className="text-xs font-black uppercase tracking-widest" style={{ color: zone.color_code }}>{zone.name}</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {zonePreview.map(slot => (
                  <div key={slot.space_code} className="w-12 h-12 rounded border flex flex-col items-center justify-center bg-slate-50 shadow-sm">
                    <span className="text-[10px] font-black">{slot.space_code}</span>
                    {slot.space_type !== 'General' && <span className="text-[7px] font-bold text-indigo-600 uppercase">{slot.space_type}</span>}
                    {slot.vehicle_type_id && (
                      <span className="text-[6px] font-bold text-slate-400 uppercase truncate w-full text-center">
                        {safeVehicles.find(v => v.type_id === slot.vehicle_type_id)?.type_name || 'V-ID: ' + slot.vehicle_type_id}
                      </span>
                    )}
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