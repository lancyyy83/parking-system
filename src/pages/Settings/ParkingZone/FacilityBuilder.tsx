import React, { useState } from 'react';
import { Layers, Plus, Trash2, Save } from 'lucide-react';

// Tell the component it can accept an onSuccess function
export default function FacilityBuilder({ onSuccess }: { onSuccess: () => void }) {
  const [lotName, setLotName] = useState('Main Campus Parking');
  const [zones, setZones] = useState([
    {
      id: Date.now(), name: 'North Wing', color_code: '#3b82f6', prefix: 'N',
      rules: [{ type: 'General', count: 10 }, { type: 'ADA', count: 2 }]
    }
  ]);

  const addZone = () => setZones([...zones, { id: Date.now(), name: 'New Zone', color_code: '#10b981', prefix: 'Z', rules: [{ type: 'General', count: 5 }] }]);
  const removeZone = (id: number) => setZones(zones.filter(z => z.id !== id));
  const addRule = (zoneId: number) => setZones(zones.map(z => z.id === zoneId ? { ...z, rules: [...z.rules, { type: 'General', count: 1 }] } : z));
  const updateRule = (zoneId: number, ruleIndex: number, key: string, value: string | number) => setZones(zones.map(z => {
    if (z.id === zoneId) { const newRules = [...z.rules]; newRules[ruleIndex] = { ...newRules[ruleIndex], [key]: value }; return { ...z, rules: newRules }; }
    return z;
  }));

  const generatePreviewSpaces = () => {
    let preview: any[] = [];
    zones.forEach(zone => {
      let counter = 1;
      zone.rules.forEach(rule => {
        for (let i = 0; i < rule.count; i++) {
          preview.push({ space_code: `${zone.prefix}-${String(counter).padStart(2, '0')}`, zone_name: zone.name, color_code: zone.color_code, space_type: rule.type, status: 'Available' });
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
        body: JSON.stringify({ lot_name: lotName, capacity: generatePreviewSpaces().length, zones: zones })
      });
      const data = await response.json();
      if (data.success) {
        alert('Facility built successfully!');
        onSuccess(); // 👈 This triggers the parent to switch back to the tables
      } else alert(data.message);
    } catch (err) { alert("Failed to connect to server."); }
  };

  const previewSpaces = generatePreviewSpaces();

  // Notice there is NO Layout or PageWrapper here, just the content!
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <div className="space-y-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h2 className="text-xl font-bold mb-4 flex items-center"><Layers className="mr-2 text-indigo-600"/> Step 1: Name Your Lot</h2>
          <input type="text" value={lotName} onChange={e => setLotName(e.target.value)} className="w-full text-lg p-3 border border-slate-300 rounded-lg font-bold" />
        </div>

        <div className="flex items-center justify-between mt-8 mb-4">
          <h2 className="text-xl font-bold">Step 2: Add Zones & Spaces</h2>
          <button onClick={addZone} className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center"><Plus size={16} className="mr-1"/> Add Zone</button>
        </div>

        {zones.map((zone, zIndex) => (
          <div key={zone.id} className="bg-white p-5 rounded-xl shadow-sm border-2" style={{ borderColor: zone.color_code + '40' }}>
            <div className="flex gap-3 mb-4">
              <input type="color" value={zone.color_code} onChange={e => { const newZones = [...zones]; newZones[zIndex].color_code = e.target.value; setZones(newZones); }} className="w-12 h-12 rounded cursor-pointer" />
              <div className="flex-1">
                <input type="text" value={zone.name} onChange={e => { const newZones = [...zones]; newZones[zIndex].name = e.target.value; setZones(newZones); }} className="w-full p-2 border border-slate-200 rounded font-bold mb-2" placeholder="Zone Name" />
                <input type="text" value={zone.prefix} onChange={e => { const newZones = [...zones]; newZones[zIndex].prefix = e.target.value; setZones(newZones); }} className="w-full p-2 border border-slate-200 rounded text-sm uppercase" placeholder="Prefix (e.g. A)" maxLength={3} />
              </div>
              <button onClick={() => removeZone(zone.id)} className="text-red-500 hover:bg-red-50 p-2 rounded-lg h-12"><Trash2 size={20}/></button>
            </div>
            <div className="bg-slate-50 p-3 rounded-lg space-y-2">
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex justify-between">
                <span>Space Types to Generate</span><button onClick={() => addRule(zone.id)} className="text-indigo-600 hover:underline">+ Add Type</button>
              </div>
              {zone.rules.map((rule, rIndex) => (
                <div key={rIndex} className="flex gap-2 items-center">
                  <input type="number" min="1" value={rule.count} onChange={e => updateRule(zone.id, rIndex, 'count', Number(e.target.value))} className="w-20 p-2 border rounded text-center" />
                  <span className="text-sm text-slate-500">x</span>
                  <select value={rule.type} onChange={e => updateRule(zone.id, rIndex, 'type', e.target.value)} className="flex-1 p-2 border rounded font-medium">
                    <option value="General">General Space</option><option value="ADA">ADA (Disabled)</option><option value="EV">EV Charging</option><option value="PHYSICIAN">Physician</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        ))}
        <button onClick={handleSave} className="w-full bg-emerald-600 text-white py-4 rounded-xl font-black text-lg hover:bg-emerald-700 flex justify-center items-center"><Save className="mr-2"/> Generate Facility in Database</button>
      </div>

      <div className="bg-slate-100 p-6 rounded-xl border border-slate-200 h-[800px] overflow-y-auto">
        <h2 className="text-xl font-black text-slate-800 mb-2">Live Result Preview</h2>
        <p className="text-sm text-slate-500 mb-6">This is exactly how your spaces will group in the Grid View.</p>
        {zones.map(zone => {
          const zonePreview = previewSpaces.filter(s => s.zone_name === zone.name);
          if (zonePreview.length === 0) return null;
          return (
            <div key={zone.name} className="mb-6 bg-white p-4 rounded-xl border-2" style={{ borderColor: zone.color_code }}>
              <div className="flex items-center gap-2 mb-3"><div className="w-2 h-2 rounded-full" style={{ backgroundColor: zone.color_code }} /><h3 className="text-xs font-black uppercase tracking-widest" style={{ color: zone.color_code }}>{zone.name}</h3></div>
              <div className="flex flex-wrap gap-2">
                {zonePreview.map(slot => (
                  <div key={slot.space_code} className="w-12 h-12 rounded border flex flex-col items-center justify-center bg-slate-50">
                    <span className="text-[10px] font-black">{slot.space_code}</span>
                    {slot.space_type !== 'General' && <span className="text-[7px] font-bold text-indigo-600">{slot.space_type}</span>}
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