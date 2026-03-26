import React, { useState, useEffect, useCallback } from 'react';
import Layout from '../../../components/Layout';
import PageWrapper from '@/components/PageWrapper';
import { Building2, Map, CarFront, Edit2, Loader2, Hammer, ArrowLeft, Search, ChevronDown, ChevronRight } from 'lucide-react';
import FacilityBuilder from './FacilityBuilder';
import LotManager from './LotManager'; 

interface Lot { lot_id: number; name: string; capacity: number; }
interface Zone { zone_id: number; lot_id: number; name: string; color_code: string; lot_name?: string; }
interface Space { space_id: number; zone_id: number; space_code: string; space_type: string; status: string; zone_name?: string; lot_id?: number; dedicated_vehicle_type_id?: number | null; }
interface VehicleType { type_id: number; type_name: string; }

function groupBy<T>(array: T[], key: keyof T): Record<string, T[]> {
  return array.reduce((result, currentValue) => {
    const groupKey = String(currentValue[key] || 'Unassigned');
    if (!result[groupKey]) result[groupKey] = [];
    result[groupKey].push(currentValue);
    return result;
  }, {} as Record<string, T[]>);
}

const FacilitySettings = () => {
  const [activeTab, setActiveTab] = useState<'lots' | 'zones' | 'spaces' | 'builder' | 'lot-manager'>('lots');
  
  const [lots, setLots] = useState<Lot[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([]);
  const [loading, setLoading] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [collapsedLots, setCollapsedLots] = useState<Record<string, boolean>>({});
  const [collapsedZones, setCollapsedZones] = useState<Record<string, boolean>>({});

  const [editingLotId, setEditingLotId] = useState<number | null>(null);
  const [isZoneModalOpen, setIsZoneModalOpen] = useState(false);
  const [editingZoneId, setEditingZoneId] = useState<number | null>(null);
  const [isSpaceModalOpen, setIsSpaceModalOpen] = useState(false);
  const [editingSpaceId, setEditingSpaceId] = useState<number | null>(null);

  const [zoneForm, setZoneForm] = useState({ lot_id: '', name: '', color_code: '#3b82f6' });
  const [spaceForm, setSpaceForm] = useState({ lot_id: '', zone_id: '', space_code: '', space_type: 'General', dedicated_vehicle_type_id: '' as number | string });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const token = sessionStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };
      // FIXED: Added vRes to the destructuring
      const [lotsRes, zonesRes, spacesRes, vRes] = await Promise.all([
        fetch('/api/facility/lots', { headers }),
        fetch('/api/facility/zones', { headers }),
        fetch('/api/facility/spaces', { headers }),
        fetch('/api/facility/vehicle-types', { headers }),
      ]);
      
      if (lotsRes.ok) setLots((await lotsRes.json()).data);
      if (zonesRes.ok) setZones((await zonesRes.json()).data);
      if (spacesRes.ok) setSpaces((await spacesRes.json()).data);
      if (vRes.ok) setVehicleTypes((await vRes.json()).data);

    } catch (err) { console.error("Failed to fetch facility data", err); } 
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleEditLot = (lot: Lot) => {
    setEditingLotId(lot.lot_id);
    setActiveTab('lot-manager'); 
  };

  const handleEditZone = (zone: Zone) => {
    setZoneForm({ lot_id: zone.lot_id.toString(), name: zone.name, color_code: zone.color_code || '#3b82f6' });
    setEditingZoneId(zone.zone_id);
    setIsZoneModalOpen(true);
  };

  const handleEditSpace = (space: Space) => {
    const parentZone = zones.find(z => z.zone_id === space.zone_id);
    setSpaceForm({ 
      lot_id: parentZone ? parentZone.lot_id.toString() : '', 
      zone_id: space.zone_id.toString(), 
      space_code: space.space_code, 
      space_type: space.space_type,
      dedicated_vehicle_type_id: space.dedicated_vehicle_type_id || ''
    });
    setEditingSpaceId(space.space_id);
    setIsSpaceModalOpen(true);
  };

  const closeZoneModal = () => { setIsZoneModalOpen(false); setEditingZoneId(null); };
  const closeSpaceModal = () => { setIsSpaceModalOpen(false); setEditingSpaceId(null); };

  const handleUpdateLot = async (lotId: number, name: string, capacity: number) => {
    try {
      const token = sessionStorage.getItem('token');
      const res = await fetch(`/api/facility/lots/${lotId}`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, capacity })
      });
      if (res.ok) { 
        alert("Lot updated successfully!");
        fetchData(); 
      } else alert(await res.text());
    } catch (err) { console.error(err); }
  };

  const handleSaveZone = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = sessionStorage.getItem('token');
      const res = await fetch(`/api/facility/zones/${editingZoneId}`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(zoneForm)
      });
      if (res.ok) { closeZoneModal(); fetchData(); } else alert(await res.text());
    } catch (err) { console.error(err); }
  };

  const handleSaveSpace = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = sessionStorage.getItem('token');
      const res = await fetch(`/api/facility/spaces/${editingSpaceId}`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(spaceForm)
      });
      if (res.ok) { closeSpaceModal(); fetchData(); } 
      else { const errorData = await res.json(); alert(errorData.message || "Failed to save space."); }
    } catch (err) { console.error(err); }
  };

  const toggleLot = (lotName: string) => setCollapsedLots(prev => ({ ...prev, [lotName]: !prev[lotName] }));
  const toggleZone = (zoneName: string) => setCollapsedZones(prev => ({ ...prev, [zoneName]: !prev[zoneName] }));

  const searchLower = searchTerm.toLowerCase();
  const filteredLots = lots.filter(l => l.name.toLowerCase().includes(searchLower) || l.lot_id.toString().includes(searchLower));
  const filteredZones = zones.filter(z => z.name.toLowerCase().includes(searchLower) || z.lot_name?.toLowerCase().includes(searchLower));
  const filteredSpaces = spaces.filter(s => s.space_code.toLowerCase().includes(searchLower) || s.zone_name?.toLowerCase().includes(searchLower) || s.space_type.toLowerCase().includes(searchLower));

  const groupedZones = groupBy(filteredZones, 'lot_name');
  const groupedSpaces = groupBy(filteredSpaces, 'zone_name');
  
  const currentEditingLot = lots.find(l => l.lot_id === editingLotId);

  return (
    <Layout>
      <PageWrapper>
        <div className="min-h-screen bg-gray-50 p-6 md:p-8">
          
          <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">

            <div className="flex items-center gap-3"> {/* Added this flex container */}

              {/* 1. The Icon/Logo */}
              <div className="bg-black p-2.5 rounded-xl shadow-lg shadow-gray-200">
                <Building2 className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Facility Management</h1>
                <p className="text-gray-500 mt-1">Configure your physical parking infrastructure.</p>
              </div>
            </div>
              {activeTab === 'lots' || activeTab === 'zones' || activeTab === 'spaces' ? (
                <button onClick={() => setActiveTab('builder')} className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-xl font-bold flex items-center shadow-lg shadow-emerald-200 transition-all active:scale-95">
                  <Hammer className="w-5 h-5 mr-2" /> Launch Bulk Builder
                </button>
              ) : (
                <button onClick={() => { setActiveTab('lots'); setSearchTerm(''); setEditingLotId(null); }} className="bg-white border border-gray-300 hover:bg-gray-50 text-gray-800 px-6 py-3 rounded-xl font-bold flex items-center shadow-sm transition-all active:scale-95">
                  <ArrowLeft className="w-5 h-5 mr-2" /> Back to Dashboard
                </button>
              )}
          </div>

          {activeTab === 'builder' ? (
            <FacilityBuilder onSuccess={() => { fetchData(); setActiveTab('lots'); setSearchTerm(''); }} vehicleTypes={vehicleTypes}/>
          ) : activeTab === 'lot-manager' && currentEditingLot ? (
            <LotManager 
              lot={currentEditingLot} 
              allZones={zones} 
              allSpaces={spaces} 
              vehicleTypes={vehicleTypes}
              onEditZone={handleEditZone} 
              onEditSpace={handleEditSpace} 
              onSaveLot={handleUpdateLot} 
              refreshData={fetchData}
            />
          ) : (
            <>
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
                <div className="flex space-x-2 bg-white p-2 rounded-xl border border-gray-200 shadow-sm w-max overflow-x-auto">
                  <button onClick={() => setActiveTab('lots')} className={`px-6 py-2.5 rounded-lg font-semibold flex items-center transition-all whitespace-nowrap ${activeTab === 'lots' ? 'bg-black text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}><Building2 className="w-5 h-5 mr-2" /> Parking Lots</button>
                  <button onClick={() => setActiveTab('zones')} className={`px-6 py-2.5 rounded-lg font-semibold flex items-center transition-all whitespace-nowrap ${activeTab === 'zones' ? 'bg-black text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}><Map className="w-5 h-5 mr-2" /> Parking Zones</button>
                  <button onClick={() => setActiveTab('spaces')} className={`px-6 py-2.5 rounded-lg font-semibold flex items-center transition-all whitespace-nowrap ${activeTab === 'spaces' ? 'bg-black text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}><CarFront className="w-5 h-5 mr-2" /> Individual Spaces</button>
                </div>
                
                <div className="relative w-full lg:w-80">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input type="text" placeholder={`Search ${activeTab}...`} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black shadow-sm" />
                </div>
              </div>

              {loading ? (
                <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" /><p className="text-gray-500">Loading facility data...</p></div>
              ) : (
                <>
                  {/* LOTS TAB */}
                  {activeTab === 'lots' && (
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                      <div className="p-5 border-b border-gray-200 bg-gray-50"><h2 className="text-lg font-bold text-gray-800">Master Parking Lots</h2></div>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-gray-50 text-left text-xs font-bold text-gray-500 uppercase tracking-widest border-b">
                            <tr><th className="px-6 py-4">Lot ID</th><th className="px-6 py-4">Name</th><th className="px-6 py-4">Capacity</th><th className="px-6 py-4 text-right">Actions</th></tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {filteredLots.length === 0 && (<tr><td colSpan={4} className="p-8 text-center text-gray-500">No lots found matching your search.</td></tr>)}
                            {filteredLots.map(l => (
                              <tr key={l.lot_id} className="hover:bg-gray-50">
                                <td className="px-6 py-4 font-bold text-gray-900">#{l.lot_id}</td><td className="px-6 py-4">{l.name}</td><td className="px-6 py-4">{l.capacity} Spaces</td>
                                <td className="px-6 py-4 text-right"><button onClick={() => handleEditLot(l)} className="p-2 text-gray-500 hover:text-blue-600 bg-gray-100 hover:bg-blue-50 rounded-lg transition-colors" title="Manage Lot"><Edit2 size={16} /></button></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* ZONES TAB */}
                  {activeTab === 'zones' && (
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                      <div className="p-5 border-b border-gray-200 bg-gray-50"><h2 className="text-lg font-bold text-gray-800">Parking Zones</h2></div>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-gray-50 text-left text-xs font-bold text-gray-500 uppercase tracking-widest border-b">
                            <tr><th className="px-6 py-4">Zone ID</th><th className="px-6 py-4">Zone Name</th><th className="px-6 py-4">Color Tag</th></tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {Object.keys(groupedZones).length === 0 && (<tr><td colSpan={3} className="p-8 text-center text-gray-500">No zones found matching your search.</td></tr>)}
                            {Object.entries(groupedZones).map(([lotName, lotZones]) => {
                              const isCollapsed = collapsedLots[lotName] && !searchTerm;
                              return (
                                <React.Fragment key={lotName}>
                                  <tr onClick={() => toggleLot(lotName)} className="bg-slate-100/80 border-t border-b border-slate-200 cursor-pointer hover:bg-slate-200/80 transition-colors">
                                    <td colSpan={3} className="px-6 py-3">
                                      <div className="flex items-center text-xs font-black text-slate-700 uppercase tracking-widest">
                                        {isCollapsed ? <ChevronRight className="w-4 h-4 mr-2 text-slate-400" /> : <ChevronDown className="w-4 h-4 mr-2 text-slate-400" />}
                                        <Building2 className="w-4 h-4 inline-block mr-2 text-slate-500 mb-0.5"/> Lot: {lotName} <span className="ml-2 text-slate-400 font-medium lowercase">({lotZones.length} zones)</span>
                                      </div>
                                    </td>
                                  </tr>
                                  {!isCollapsed && lotZones.map(z => (
                                    <tr key={z.zone_id} className="hover:bg-gray-50 transition-colors">
                                      <td className="px-6 py-4 font-bold text-gray-400">#{z.zone_id}</td><td className="px-6 py-4 font-bold text-gray-900">{z.name}</td>
                                      <td className="px-6 py-4"><span className="px-3 py-1 rounded-full text-xs font-bold border border-gray-200" style={{ backgroundColor: z.color_code + '20', color: z.color_code }}>{z.color_code}</span></td>
                                    </tr>
                                  ))}
                                </React.Fragment>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* SPACES TAB */}
                  {activeTab === 'spaces' && (
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                      <div className="p-5 border-b border-gray-200 bg-gray-50"><h2 className="text-lg font-bold text-gray-800">Individual Spaces</h2></div>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-gray-50 text-left text-xs font-bold text-gray-500 uppercase tracking-widest border-b">
                            <tr><th className="px-6 py-4">Space Code</th><th className="px-6 py-4">Type</th><th className="px-6 py-4">Status</th></tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {Object.keys(groupedSpaces).length === 0 && (<tr><td colSpan={3} className="p-8 text-center text-gray-500">No spaces found matching your search.</td></tr>)}
                            {Object.entries(groupedSpaces).map(([zoneName, zoneSpaces]) => {
                              const isCollapsed = collapsedZones[zoneName] && !searchTerm;
                              return (
                                <React.Fragment key={zoneName}>
                                  <tr onClick={() => toggleZone(zoneName)} className="bg-slate-100/80 border-t border-b border-slate-200 cursor-pointer hover:bg-slate-200/80 transition-colors">
                                    <td colSpan={3} className="px-6 py-3">
                                      <div className="flex items-center text-xs font-black text-slate-700 uppercase tracking-widest">
                                        {isCollapsed ? <ChevronRight className="w-4 h-4 mr-2 text-slate-400" /> : <ChevronDown className="w-4 h-4 mr-2 text-slate-400" />}
                                        <Map className="w-4 h-4 inline-block mr-2 text-slate-500 mb-0.5"/> Zone: {zoneName} <span className="ml-2 text-slate-400 font-medium lowercase">({zoneSpaces.length} spaces)</span>
                                      </div>
                                    </td>
                                  </tr>
                                  {!isCollapsed && zoneSpaces.map(s => (
                                    <tr key={s.space_id} className="hover:bg-gray-50 transition-colors">
                                      <td className="px-6 py-4 font-bold text-gray-900 pl-12">{s.space_code}</td><td className="px-6 py-4">{s.space_type}</td>
                                      <td className="px-6 py-4"><span className={`px-2 py-1 rounded text-xs font-bold ${s.status === 'Available' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{s.status}</span></td>
                                    </tr>
                                  ))}
                                </React.Fragment>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>

        {/* MODALS */}
        {isZoneModalOpen && (
          <div className="fixed inset-0 bg-gray-900/50 flex items-center justify-center z-50">
            <div className="bg-white p-8 rounded-xl w-full max-w-md">
              <h2 className="text-2xl font-bold mb-6">Edit Zone</h2>
              <form onSubmit={handleSaveZone} className="space-y-4">
                <div><label className="block text-sm font-bold text-gray-700 mb-1">Zone Name</label><input required type="text" value={zoneForm.name} onChange={e => setZoneForm({...zoneForm, name: e.target.value})} className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-600" /></div>
                <div><label className="block text-sm font-bold text-gray-700 mb-1">Color Tag</label><input type="color" value={zoneForm.color_code} onChange={e => setZoneForm({...zoneForm, color_code: e.target.value})} className="w-full h-12 rounded-lg cursor-pointer border" /></div>
                <div className="flex justify-end space-x-3 pt-4"><button type="button" onClick={closeZoneModal} className="px-4 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg font-bold">Cancel</button><button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700">Save Changes</button></div>
              </form>
            </div>
          </div>
        )}

        {isSpaceModalOpen && (
          <div className="fixed inset-0 bg-gray-900/50 flex items-center justify-center z-50">
            <div className="bg-white p-8 rounded-xl w-full max-w-md">
              <h2 className="text-2xl font-bold mb-6">Edit Parking Space</h2>
              <form onSubmit={handleSaveSpace} className="space-y-4">
                <div><label className="block text-sm font-bold text-gray-700 mb-1">Space Code</label><input required type="text" value={spaceForm.space_code} onChange={e => setSpaceForm({...spaceForm, space_code: e.target.value})} className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-emerald-600" /></div>
                
                <div className="grid grid-cols-2 gap-4">
                   <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Space Type</label>
                      <select required value={spaceForm.space_type} onChange={e => setSpaceForm({...spaceForm, space_type: e.target.value})} className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-emerald-600 bg-white">
                        <option value="General">General</option><option value="Reserved">Reserved</option><option value="ADA">ADA</option><option value="EV">EV</option><option value="Physician">Physician</option>
                      </select>
                   </div>
                   <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Vehicle Type</label>
                    <select 
                      value={spaceForm.dedicated_vehicle_type_id} 
                      onChange={e => setSpaceForm({...spaceForm, dedicated_vehicle_type_id: e.target.value === '' ? '' : Number(e.target.value)})} 
                      className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-emerald-600 bg-white"
                    >
                      <option value="">Any Vehicle</option>
                      {vehicleTypes.map(v => (
                        <option key={v.type_id} value={v.type_id}>
                          {v.type_name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex justify-end space-x-3 pt-4"><button type="button" onClick={closeSpaceModal} className="px-4 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg font-bold">Cancel</button><button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-bold hover:bg-emerald-700">Save Changes</button></div>
              </form>
            </div>
          </div>
        )}

      </PageWrapper>
    </Layout>
  );
};

export default FacilitySettings;