import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import PageWrapper from '@/components/PageWrapper';
import { BookOpen, MapPin, ArrowRight, ArrowLeft, CalendarPlus, ShieldCheck, Users, Landmark, DollarSign, Clock, BarChart3, Info, SkipForward, SkipBack, ExternalLink, Car, Bike, Bus, ChevronRight, AlertTriangle, Camera, CheckCircle, XCircle, CreditCard, Printer, Ticket, Building2, Layers, X, Hash, Tag, Lightbulb } from 'lucide-react';

// Demo Components
const DashboardDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 h-full overflow-y-auto">
      <div className="grid grid-cols-2 gap-6 mb-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Total Revenue</p>
            <p className="text-3xl font-bold text-gray-900 tracking-tight">$2,450</p>
            <p className="text-xs font-semibold text-gray-500 mt-1">Net Collection</p>
          </div>
          <div className="p-4 rounded-xl bg-green-50 text-green-600">
            <DollarSign size={22} />
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Active Vehicles</p>
            <p className="text-3xl font-bold text-gray-900 tracking-tight">24</p>
            <p className="text-xs font-semibold text-gray-500 mt-1">Currently Parked</p>
          </div>
          <div className="p-4 rounded-xl bg-blue-50 text-blue-600">
            <Car size={22} />
          </div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm">← Real-time metrics display</div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-4 mb-4">
        <div className="group flex items-center justify-between p-5 border rounded-2xl transition-all cursor-pointer hover:shadow-lg bg-white border-gray-100 hover:border-blue-400">
          <div className="flex items-center gap-5">
            <div className="p-3.5 rounded-xl transition-colors shadow-sm bg-gray-900 text-white group-hover:bg-blue-600">
              <Car size={20} />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <p className="font-bold text-gray-900 text-xl tracking-tight leading-none uppercase">ABC-123</p>
              </div>
              <p className="text-xs text-gray-500 font-semibold mt-2 uppercase tracking-wide">
                Toyota Camry <span className="mx-2 text-gray-300">|</span> Car
              </p>
            </div>
          </div>
          <div className="flex items-center gap-10">
            <div className="text-right">
              <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest mb-1">Assigned Slot</p>
              <p className="font-bold text-blue-600 text-xl tracking-tight leading-none uppercase">A-12</p>
            </div>
            <div className="h-10 w-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-300 group-hover:bg-blue-600 group-hover:text-white transition-all shadow-inner">
              <ChevronRight size={22} />
            </div>
          </div>
        </div>
        <div className="group flex items-center justify-between p-5 border rounded-2xl transition-all cursor-pointer hover:shadow-lg bg-white border-gray-100 hover:border-blue-400">
          <div className="flex items-center gap-5">
            <div className="p-3.5 rounded-xl transition-colors shadow-sm bg-gray-900 text-white group-hover:bg-blue-600">
              <Bike size={20} />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <p className="font-bold text-gray-900 text-xl tracking-tight leading-none uppercase">XYZ-789</p>
              </div>
              <p className="text-xs text-gray-500 font-semibold mt-2 uppercase tracking-wide">
                Honda CBR <span className="mx-2 text-gray-300">|</span> Motorcycle
              </p>
            </div>
          </div>
          <div className="flex items-center gap-10">
            <div className="text-right">
              <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest mb-1">Assigned Slot</p>
              <p className="font-bold text-blue-600 text-xl tracking-tight leading-none uppercase">B-05</p>
            </div>
            <div className="h-10 w-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-300 group-hover:bg-blue-600 group-hover:text-white transition-all shadow-inner">
              <ChevronRight size={22} />
            </div>
          </div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">↑ Click vehicle to checkout</div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm text-center">
          <div className="text-lg font-bold text-gray-900 mb-1">Lot A</div>
          <div className="text-2xl font-bold text-green-600 mb-1">75%</div>
          <div className="text-xs text-gray-500 font-semibold">32/43 spaces</div>
          <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
            <div className="bg-green-600 h-2 rounded-full" style={{width: '75%'}}></div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm text-center">
          <div className="text-lg font-bold text-gray-900 mb-1">Lot B</div>
          <div className="text-2xl font-bold text-red-600 mb-1">95%</div>
          <div className="text-xs text-gray-500 font-semibold">38/40 spaces</div>
          <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
            <div className="bg-red-600 h-2 rounded-full" style={{width: '95%'}}></div>
          </div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm">Lot utilization overview</div>
    </div>
  );
  if (step === 3) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="bg-slate-900 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden group">
        <div className="relative z-10">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">
            Quick Tip
          </p>
          <p className="text-sm font-bold mb-4 leading-relaxed">
            Click any parked car to instantly process their checkout payment.
          </p>
        </div>
        <Lightbulb
          className="absolute -right-6 -bottom-6 text-white/5 group-hover:text-white/10 transition-colors"
          size={120}
        />
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Quick tips for efficient operations</div>
    </div>
  );
  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-4">
        <button className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold text-sm hover:bg-blue-700 transition-colors">
          Check In New Vehicle
        </button>
        <button className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold text-sm hover:bg-green-700 transition-colors">
          Process Check Out
        </button>
        <button className="w-full bg-slate-900 text-white py-3 rounded-xl font-semibold text-sm hover:bg-slate-800 transition-colors">
          View Parking Map
        </button>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Quick action buttons for Check-in/Out</div>
    </div>
  );
};

const CheckInDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-6">
        <div>
          <label className="text-xs font-bold tracking-widest text-slate-400 uppercase mb-3 block">License Plate</label>
          <div className="relative">
            <input
              type="text"
              className="w-full text-center text-4xl font-black font-mono tracking-wider text-slate-900 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:border-blue-600 focus:bg-white py-4 outline-none transition-all uppercase placeholder:text-slate-300 shadow-inner"
              placeholder="ABC 1234"
            />
            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
              <button className="p-2 bg-white text-slate-600 rounded-xl shadow-sm border border-slate-200 hover:border-blue-600 hover:text-blue-600 transition-all">
                <Camera size={20} />
              </button>
            </div>
          </div>
        </div>
        <div className="text-center text-gray-500 text-sm">Enter plate or use camera detection</div>
      </div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-6">
        <div>
          <label className="text-xs font-bold tracking-widest text-slate-400 uppercase mb-4 block">Vehicle Type</label>
          <div className="grid grid-cols-3 gap-3">
            {[
              { type: 'Motorcycle', icon: Bike },
              { type: 'Car', icon: Car },
              { type: 'Van', icon: Bus }
            ].map(({ type, icon: Icon }) => (
              <button
                key={type}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all bg-slate-50 border-slate-200 text-slate-600 hover:border-blue-600/50`}
              >
                <Icon size={24} className="mb-1" />
                <span className="font-bold text-[10px] uppercase tracking-wider text-center">{type}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="text-center text-gray-500 text-sm">Select vehicle category</div>
      </div>
    </div>
  );
  if (step === 3) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="bg-slate-900 text-white p-6 flex items-center justify-between z-20 shrink-0 shadow-md">
         <div className="flex items-center gap-3">
           <MapPin className="text-emerald-400" size={24} />
           <div>
             <h2 className="font-bold text-lg leading-tight">Assign Parking Bay</h2>
             <p className="text-slate-400 text-xs font-medium">Select an available spot on the map below.</p>
           </div>
         </div>
         <div className="bg-white/10 px-4 py-2 rounded-lg border border-white/20 text-right">
           <p className="text-[10px] uppercase tracking-widest text-slate-300 font-bold mb-0.5">Selected</p>
           <p className="text-2xl font-black text-emerald-400 leading-none">A-03</p>
         </div>
      </div>
      <div className="relative bg-slate-50 min-h-0">
        <div className="relative bg-white border-b border-slate-200 shrink-0 flex items-center group">
          <div className="flex overflow-x-auto no-scrollbar custom-scroll scroll-smooth flex-1">
            {[
              { name: 'Main Building', available: 32 },
              { name: 'Annex Building', available: 15 },
              { name: 'East Wing', available: 8 }
            ].map(lot => (
              <button
                key={lot.name} 
                className={`group px-6 py-4 flex items-center gap-2 whitespace-nowrap border-b-4 transition-all border-primary text-primary bg-blue-50/30`}
              >
                <span className="font-bold text-sm">{lot.name}</span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-black bg-primary text-white`}>
                  {lot.available}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm">Lot selection header and tabs</div>
    </div>
  );
  if (step === 4) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="grid grid-cols-4 gap-2 mb-4">
        {['A-01', 'A-02', 'A-03', 'A-04'].map((slot, i) => (
          <div
            key={slot}
            className={`p-2 rounded-xl text-center text-xs font-bold transition-all ${
              i === 2 ? 'bg-blue-100 text-blue-700 border-2 border-blue-600' :
              i === 3 ? 'bg-red-100 text-red-700' :
              'bg-green-100 text-green-700 hover:bg-green-200 cursor-pointer'
            }`}
          >
            {slot}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-600">
          <div>Plate: <span className="font-semibold">ABC-1234</span></div>
          <div>Bay: <span className="font-semibold text-blue-600">A-03</span></div>
        </div>
        <button className="px-6 py-3 bg-emerald-500 text-white rounded-xl font-bold hover:bg-emerald-600 transition-colors">
          Confirm Check-in
        </button>
      </div>
      <div className="text-center text-gray-500 text-sm">Slot selection with confirmation button</div>
    </div>
  );
  if (step === 5) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="bg-slate-50 rounded-2xl overflow-hidden">
        <div className="bg-emerald-500 p-6 text-center text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-10 rounded-full -mr-10 -mt-10 blur-2xl"></div>
          <Ticket size={48} className="mx-auto mb-3 text-emerald-100 drop-shadow-md" />
          <h2 className="text-3xl font-black tracking-tight drop-shadow-sm">Check-In Complete</h2>
          <p className="text-emerald-100 font-medium mt-1">Barrier lifted. Map updated.</p>
        </div>

        <div className="p-8 bg-white border-x border-slate-200 relative">
           <div className="absolute -left-3 top-1/2 w-6 h-6 bg-slate-50 rounded-full shadow-inner border-r border-slate-200"></div>
           <div className="absolute -right-3 top-1/2 w-6 h-6 bg-slate-50 rounded-full shadow-inner border-l border-slate-200"></div>
           
           <div className="text-center mb-8">
             <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Assigned Bay</p>
             <p className="text-6xl font-black text-primary tracking-tighter">A-03</p>
             <p className="text-sm font-bold text-slate-500 mt-2 uppercase">Main Building</p>
           </div>

           <div className="space-y-4 border-t-2 border-dashed border-slate-100 pt-6 text-left">
              <div className="flex justify-between items-end">
                <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">License Plate</span>
                <span className="font-black font-mono text-xl text-slate-800">ABC-1234</span>
              </div>
              <div className="flex justify-between items-end">
                <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Type</span>
                <span className="font-bold text-slate-700">Car</span>
              </div>
              <div className="flex justify-between items-end">
                <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Time</span>
                <span className="font-bold text-slate-700">2:00 PM</span>
              </div>
           </div>
        </div>

        <div className="p-6 bg-slate-50 flex gap-4 border-t border-slate-200">
           <button className="flex-1 py-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-700 hover:border-slate-300 hover:bg-slate-100 flex items-center justify-center gap-2 transition-colors"><Printer size={18}/> Print Ticket</button>
           <button className="flex-1 py-3 bg-slate-800 text-white rounded-xl font-bold hover:bg-slate-900 transition-colors">Next Vehicle</button>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm">Confirmation modal with ticket details</div>
    </div>
  );
  if (step === 6) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="bg-slate-900 text-white p-4 rounded-2xl flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <MapPin className="text-emerald-400" size={20} />
          <div>
            <h3 className="font-bold text-sm leading-tight">Assign Parking Bay</h3>
            <p className="text-slate-400 text-xs font-medium">Select an available spot</p>
          </div>
        </div>
        <div className="bg-white/10 px-4 py-2 rounded-lg border border-white/20 text-right">
          <p className="text-[10px] uppercase tracking-widest text-slate-300 font-bold mb-0.5">Selected</p>
          <p className="text-2xl font-black text-emerald-400 leading-none">A-03</p>
        </div>
      </div>
      <div className="grid grid-cols-4 gap-2 mb-4">
        {['A-01', 'A-02', 'A-03', 'A-04'].map((slot, i) => (
          <div
            key={slot}
            className={`p-2 rounded-xl text-center text-xs font-bold transition-all ${
              i === 2 ? 'bg-blue-100 text-blue-700 border-2 border-blue-600' :
              i === 3 ? 'bg-red-100 text-red-700' :
              'bg-green-100 text-green-700 hover:bg-green-200 cursor-pointer'
            }`}
          >
            {slot}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-600">
          <div>Plate: <span className="font-semibold">ABC-1234</span></div>
          <div>Bay: <span className="font-semibold text-blue-600">A-03</span></div>
        </div>
        <button className="px-6 py-3 bg-emerald-500 text-white rounded-xl font-bold hover:bg-emerald-600 transition-colors">
          Confirm Check-in
        </button>
      </div>
    </div>
  );
  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="bg-slate-900 text-white p-4 rounded-2xl flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <MapPin className="text-emerald-400" size={20} />
          <div>
            <h3 className="font-bold text-sm leading-tight">Assign Parking Bay</h3>
            <p className="text-slate-400 text-xs font-medium">Select an available spot</p>
          </div>
        </div>
        <div className="bg-white/10 px-4 py-2 rounded-lg border border-white/20 text-right">
          <p className="text-[10px] uppercase tracking-widest text-slate-300 font-bold mb-0.5">Selected</p>
          <p className="text-2xl font-black text-emerald-400 leading-none">A-03</p>
        </div>
      </div>
      <div className="grid grid-cols-4 gap-2 mb-4">
        {['A-01', 'A-02', 'A-03', 'A-04'].map((slot, i) => (
          <div
            key={slot}
            className={`p-2 rounded-xl text-center text-xs font-bold transition-all ${
              i === 2 ? 'bg-blue-100 text-blue-700 border-2 border-blue-600' :
              i === 3 ? 'bg-red-100 text-red-700' :
              'bg-green-100 text-green-700 hover:bg-green-200 cursor-pointer'
            }`}
          >
            {slot}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-600">
          <div>Plate: <span className="font-semibold">ABC-1234</span></div>
          <div>Bay: <span className="font-semibold text-blue-600">A-03</span></div>
        </div>
        <button className="px-6 py-3 bg-emerald-500 text-white rounded-xl font-bold hover:bg-emerald-600 transition-colors">
          Confirm Check-in
        </button>
      </div>
    </div>
  );
};

const ParkingMapDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 h-full overflow-y-auto">
      <div className="flex gap-6">
        {/* Left Sidebar */}
        <div className="w-80 bg-white rounded-2xl border border-slate-200 p-4">
          <h3 className="flex items-center gap-2 text-xs font-black uppercase text-slate-400 tracking-widest mb-4">
            <Building2 size={16}/> Parking Lots
          </h3>
          <div className="space-y-2">
            <div className="p-3 rounded-xl border border-blue-600 bg-blue-50">
              <div className="font-bold text-blue-700">Main Building</div>
              <div className="text-xs text-blue-600">45 Total Bays</div>
            </div>
            <div className="p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
              <div className="font-bold text-gray-700">Annex Building</div>
              <div className="text-xs text-gray-500">28 Total Bays</div>
            </div>
          </div>
        </div>
        {/* Right Content Placeholder */}
        <div className="flex-1 bg-slate-50 rounded-2xl border border-slate-200 p-4 text-center text-gray-500">
          Select a facility to view map
        </div>
      </div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 h-full overflow-y-auto">
      <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm mb-4">
        <div className="flex gap-4 items-center">
          <select className="px-4 py-2 border border-slate-200 rounded-xl outline-none text-sm focus:border-blue-600">
            <option>All Types</option>
            <option>General</option>
            <option>Reserved</option>
            <option>EV</option>
          </select>
          <select className="px-4 py-2 border border-slate-200 rounded-xl outline-none text-sm focus:border-blue-600">
            <option>All Status</option>
            <option>Available</option>
            <option>Occupied</option>
            <option>Reserved</option>
          </select>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm">Filter controls for parking spaces</div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 h-full overflow-y-auto">
      <div className="p-4 md:p-5 border-b border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between bg-white shadow-sm z-10 shrink-0">
        <div>
          <h2 className="text-xl md:text-2xl font-black text-slate-800 flex items-center gap-2">
            <Layers className="text-indigo-600" size={22} />
            Main Building
          </h2>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
            Displaying 45 bays across 3 zones
          </p>
        </div>
        <div className="flex gap-2">
           <div className="px-4 py-2 bg-slate-50 rounded-lg border border-slate-200 text-center flex items-center gap-3">
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">Available</p>
              <p className="text-xl font-black text-emerald-500 leading-none">
                32
              </p>
           </div>
           
           <div className="px-4 py-2 bg-orange-50 rounded-lg border border-orange-200 text-center flex items-center gap-3">
              <p className="text-[9px] font-black text-orange-400 uppercase tracking-tighter">Reserved</p>
              <p className="text-xl font-black text-orange-500 leading-none">
                8
              </p>
           </div>

           <div className="px-4 py-2 bg-rose-50 rounded-lg border border-rose-200 text-center flex items-center gap-3">
              <p className="text-[9px] font-black text-rose-400 uppercase tracking-tighter">Occupied</p>
              <p className="text-xl font-black text-rose-500 leading-none">
                5
              </p>
           </div>
        </div>
      </div>

      <div className="flex flex-col gap-6 p-4 md:p-6">
        <div className="p-4 rounded-2xl bg-white border-2 border-blue-200">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-1.5 h-1.5 rounded-full shadow-sm bg-blue-500"></div>
            <h3 className="text-xs font-black uppercase tracking-widest text-blue-600">Zone A</h3>
          </div>
          <div className="grid grid-cols-8 gap-2">
            {Array.from({length: 16}, (_, i) => (
              <div key={i} className={`aspect-square rounded-lg border flex flex-col items-center justify-center p-1 transition-all ${
                i % 5 === 0 ? 'bg-rose-500 text-white shadow-rose-100 border-rose-600' :
                i % 4 === 0 ? 'bg-orange-500 text-white shadow-orange-100 border-orange-600' :
                'bg-slate-50 text-slate-600 border-slate-200 hover:border-emerald-500'
              }`}>
                <div className="opacity-40 mb-0.5"><Car size={12} /></div>
                <span className="font-black text-[11px] leading-none tracking-tighter">A-{String(i + 1).padStart(2,'0')}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm">Parking grid with zones and slots</div>
    </div>
  );
  if (step === 3) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 h-full overflow-y-auto">
      <div className="bg-white border-b border-slate-200 px-5 py-2.5 flex items-center gap-2 overflow-x-auto shadow-[0_2px_8px_rgba(0,0,0,0.02)] z-0 shrink-0">
        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mr-1 whitespace-nowrap">
          Highlight Zone:
        </span>
        <button className="px-3 py-1.5 rounded-md text-[10px] font-bold transition-all whitespace-nowrap border-2 bg-slate-800 border-slate-800 text-white shadow-sm">
          Show All
        </button>
        <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[10px] font-bold transition-all whitespace-nowrap border-2 bg-white border-blue-500 text-slate-900 shadow-sm scale-105">
          <div className="w-2.5 h-2.5 rounded-full shadow-inner bg-blue-500"></div>
          Zone A
        </button>
        <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[10px] font-bold transition-all whitespace-nowrap border-2 bg-white border-slate-200 text-slate-500 hover:border-slate-300">
          <div className="w-2.5 h-2.5 rounded-full shadow-inner bg-green-500"></div>
          Zone B
        </button>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Zone selection controls</div>
    </div>
  );
  if (step === 4) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 h-full overflow-y-auto">
      <div className="mb-4">
        <div className="text-sm font-bold text-gray-900 mb-3">Click on an occupied slot to view details</div>
        <div className="grid grid-cols-4 gap-2 mb-4">
          {['A-01', 'A-02', 'A-03', 'A-04'].map((slot, i) => (
            <div
              key={slot}
              className={`p-3 rounded-xl text-center text-sm font-bold transition-all cursor-pointer ${
                i === 2 ? 'bg-rose-100 text-rose-700 border-2 border-rose-300' : 'bg-green-100 text-green-700 hover:bg-green-200'
              }`}
            >
              {slot}
            </div>
          ))}
        </div>
      </div>

      {/* Modal shown inline within the demo */}
      <div className="border-2 border-dashed border-rose-200 rounded-2xl p-4 bg-rose-50/30">
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden max-w-sm mx-auto">
          <div className="bg-rose-500 text-white p-4 flex items-start justify-between">
             <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-xl">
                   <Car size={20} className="text-white" />
                </div>
                <div>
                   <p className="text-[10px] font-bold text-white/70 uppercase tracking-widest mb-0.5">
                     Occupied Bay
                   </p>
                   <h3 className="text-lg font-black leading-none">A-03</h3>
                </div>
             </div>
             <button className="p-1.5 hover:bg-white/20 rounded-lg transition-colors text-white/70 hover:text-white">
                <X size={16} />
             </button>
          </div>
          <div className="p-4">
              <div className="space-y-3">
                 <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center gap-3">
                    <Hash className="text-slate-400" size={18} />
                    <div>
                       <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Plate Number</p>
                       <p className="text-base font-black text-slate-800">ABC-1234</p>
                    </div>
                 </div>
                 <div className="grid grid-cols-2 gap-3">
                   <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <Tag className="text-slate-400 mb-1" size={14} />
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Make / Model</p>
                      <p className="text-xs font-bold text-slate-800 truncate">Toyota Camry</p>
                   </div>
                   <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <Clock className="text-rose-400 mb-1" size={14} />
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Time Parked</p>
                      <p className="text-xs font-bold text-slate-800">Mar 15, 2:00 PM</p>
                   </div>
                 </div>
              </div>
             <button className="w-full mt-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors text-sm">
               Close Details
             </button>
          </div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Vehicle details modal for occupied slots</div>
    </div>
  );
  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 h-full overflow-y-auto">
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm mb-4">
        <div className="text-sm font-bold text-gray-900 mb-2">Bay A-03</div>
        <div className="space-y-1 text-sm">
          <div className="text-gray-600">Status: <span className="font-semibold text-green-600">Available</span></div>
          <div className="text-gray-600">Type: <span className="font-semibold">General</span></div>
          <div className="text-gray-600">Zone: <span className="font-semibold">Level 1</span></div>
        </div>
        <button className="mt-3 w-full bg-blue-600 text-white py-2 rounded-lg font-semibold text-sm hover:bg-blue-700 transition-colors">
          Reserve Slot
        </button>
      </div>
      <div className="text-center text-gray-500 text-sm">Click slots for details and actions</div>
    </div>
  );
};

const CheckOutDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="mb-4">
        <input
          type="text"
          className="w-full p-3 border border-slate-200 rounded-xl outline-none text-sm font-medium focus:border-blue-600 focus:bg-blue-50/30 transition-all bg-slate-50"
          placeholder="Search by plate or slot..."
        />
      </div>
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-lg font-bold text-gray-900 uppercase tracking-tight">ABC-1234</div>
            <div className="text-sm text-gray-600 font-semibold">Car • 2 hours parked</div>
          </div>
          <div className="text-right">
            <div className="text-xs text-gray-400 font-bold uppercase tracking-widest mb-1">Total Due</div>
            <div className="text-xl font-bold text-gray-900">$13.00</div>
          </div>
        </div>
      </div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm mb-4">
        <div className="text-sm font-bold text-gray-900 mb-3">Fee Breakdown</div>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Base Fee:</span>
            <span className="font-semibold">$5.00</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Hourly (2hrs):</span>
            <span className="font-semibold">$8.00</span>
          </div>
          <div className="flex justify-between font-bold text-base border-t border-gray-100 pt-2">
            <span>Total:</span>
            <span>$13.00</span>
          </div>
        </div>
      </div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <button className="p-3 border border-slate-200 rounded-xl text-sm font-semibold bg-slate-50 hover:bg-slate-100 transition-colors flex items-center justify-center gap-2">
            <span className="text-lg">💵</span>
            Cash
          </button>
          <button className="p-3 border border-blue-600 rounded-xl text-sm font-semibold bg-blue-50 text-blue-700 flex items-center justify-center gap-2">
            <CreditCard size={16} />
            Card
          </button>
        </div>
        <button className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold text-sm hover:bg-green-700 transition-colors">
          Complete Payment
        </button>
      </div>
    </div>
  );
  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="flex items-center justify-center gap-3 mb-4">
        <CheckCircle className="text-green-600" size={24} />
        <div className="text-center">
          <div className="text-lg font-bold text-gray-900">Payment Complete</div>
          <div className="text-sm text-gray-600">Receipt printed successfully</div>
        </div>
      </div>
      <button className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold text-sm hover:bg-blue-700 transition-colors flex items-center justify-center gap-2">
        <Printer size={16} />
        Print Receipt
      </button>
    </div>
  );
};

const BookingDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <button className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold text-sm hover:bg-blue-700 transition-colors mb-4">
        New Reservation
      </button>
      <div className="text-center text-gray-500 text-sm">Create reservation button</div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-4">
        <div>
          <label className="text-xs font-bold tracking-widest text-slate-400 uppercase mb-2 block">Start Date/Time</label>
          <input
            type="datetime-local"
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium focus:border-blue-600 focus:bg-white transition-all"
          />
        </div>
        <div>
          <label className="text-xs font-bold tracking-widest text-slate-400 uppercase mb-2 block">License Plate</label>
          <input
            type="text"
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium focus:border-blue-600 focus:bg-white transition-all uppercase"
            placeholder="ABC-1234"
          />
        </div>
        <div>
          <label className="text-xs font-bold tracking-widest text-slate-400 uppercase mb-2 block">Vehicle Type</label>
          <select className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium focus:border-blue-600 focus:bg-white transition-all">
            <option>Car</option>
            <option>Motorcycle</option>
          </select>
        </div>
      </div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="grid grid-cols-4 gap-2 mb-4">
        <div className="bg-green-100 text-green-700 p-2 rounded-xl text-center text-xs font-bold border border-green-200">A-01</div>
        <div className="bg-blue-100 text-blue-700 p-2 rounded-xl text-center text-xs font-bold border border-blue-200">A-02</div>
        <div className="bg-green-100 text-green-700 p-2 rounded-xl text-center text-xs font-bold border border-green-200">A-03</div>
        <div className="bg-red-100 text-red-700 p-2 rounded-xl text-center text-xs font-bold border border-red-200">A-04</div>
      </div>
      <div className="text-center text-gray-500 text-sm">Selected slot highlighted</div>
    </div>
  );
  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-sm font-bold text-gray-900 mb-3">Reservation Summary</div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Plate:</span>
              <span className="font-semibold">ABC-1234</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Date/Time:</span>
              <span className="font-semibold">Tomorrow 2:00 PM</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Slot:</span>
              <span className="font-semibold">A-02</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Duration:</span>
              <span className="font-semibold">2 hours</span>
            </div>
          </div>
        </div>
        <button className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold text-sm hover:bg-green-700 transition-colors">
          Confirm Reservation
        </button>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Review and confirm reservation details</div>
    </div>
  );
};

const ValidationsDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="mb-4">
        <input
          type="text"
          className="w-full p-3 border border-slate-200 rounded-xl outline-none text-sm font-medium focus:border-blue-600 focus:bg-blue-50/30 transition-all bg-slate-50"
          placeholder="Search active sessions..."
        />
      </div>
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-lg font-bold text-gray-900 uppercase tracking-tight">ABC-1234</div>
            <div className="text-sm text-gray-600 font-semibold">Car • Slot A-03</div>
          </div>
          <div className="text-right">
            <div className="text-xs text-gray-400 font-bold uppercase tracking-widest mb-1">Total Due</div>
            <div className="text-xl font-bold text-gray-900">$13.00</div>
          </div>
        </div>
      </div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-3">
        <button className="w-full p-3 border border-green-600 rounded-xl text-sm font-semibold bg-green-50 text-green-700 hover:bg-green-100 transition-colors">
          50% Discount
        </button>
        <button className="w-full p-3 border border-slate-200 rounded-xl text-sm font-semibold bg-slate-50 hover:bg-slate-100 transition-colors">
          100% Waiver
        </button>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Select validation type</div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-4">
        <textarea
          className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium focus:border-blue-600 focus:bg-white transition-all resize-none"
          placeholder="Reason for validation..."
          rows={3}
        ></textarea>
        <button className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold text-sm hover:bg-blue-700 transition-colors">
          Apply Validation
        </button>
      </div>
    </div>
  );
  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="flex items-center justify-center gap-3 mb-4">
        <CheckCircle className="text-green-600" size={24} />
        <div className="text-center">
          <div className="text-lg font-bold text-gray-900">Validation Applied</div>
          <div className="text-sm text-gray-600">50% discount logged in audit trail</div>
        </div>
      </div>
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="text-sm font-bold text-gray-900 mb-2">Updated Total</div>
        <div className="flex justify-between items-center">
          <span className="text-gray-600">Original Amount:</span>
          <span className="font-semibold line-through">$13.00</span>
        </div>
        <div className="flex justify-between items-center font-bold text-lg">
          <span>New Total:</span>
          <span className="text-green-600">$6.50</span>
        </div>
      </div>
    </div>
  );
};

const StaffTenantsDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-lg font-bold text-gray-900 mb-2">City Hospital</div>
          <div className="space-y-1 text-sm">
            <div className="text-gray-600">Contract: <span className="font-semibold">Jan 2024 - Dec 2024</span></div>
            <div className="text-gray-600">Max Slots: <span className="font-semibold">50</span></div>
            <div className="text-gray-600">Status: <span className="font-semibold text-green-600">Active</span></div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-lg font-bold text-gray-900 mb-2">Medical Center</div>
          <div className="space-y-1 text-sm">
            <div className="text-gray-600">Contract: <span className="font-semibold">Mar 2024 - Feb 2025</span></div>
            <div className="text-gray-600">Max Slots: <span className="font-semibold">30</span></div>
            <div className="text-gray-600">Status: <span className="font-semibold text-green-600">Active</span></div>
          </div>
        </div>
      </div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-4">
        <div>
          <label className="text-xs font-bold tracking-widest text-slate-400 uppercase mb-2 block">Tenant Name</label>
          <input
            type="text"
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium focus:border-blue-600 focus:bg-white transition-all"
            placeholder="New Hospital"
          />
        </div>
        <div>
          <label className="text-xs font-bold tracking-widest text-slate-400 uppercase mb-2 block">Contract Period</label>
          <input
            type="text"
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium focus:border-blue-600 focus:bg-white transition-all"
            placeholder="Jan 2024 - Dec 2024"
          />
        </div>
        <button className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold text-sm hover:bg-blue-700 transition-colors">
          Add Tenant
        </button>
      </div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-bold text-gray-900">Dr. Smith</div>
              <div className="text-sm text-gray-600 font-semibold">City Hospital • Admin</div>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span className="text-sm font-semibold text-green-600">Active</span>
            </div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-bold text-gray-900">Nurse Johnson</div>
              <div className="text-sm text-gray-600 font-semibold">Medical Center • Staff</div>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span className="text-sm font-semibold text-green-600">Active</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="flex items-center justify-center gap-3 mb-4">
        <CheckCircle className="text-green-600" size={24} />
        <div className="text-center">
          <div className="text-lg font-bold text-gray-900">Contract Updated</div>
          <div className="text-sm text-gray-600">Tenant information saved successfully</div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm">Contract renewal tracking</div>
    </div>
  );
};

const FinancialsDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="grid grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Total Revenue</p>
            <p className="text-3xl font-bold text-gray-900 tracking-tight">$2,450</p>
            <p className="text-xs font-semibold text-gray-500 mt-1">Net Collection</p>
          </div>
          <div className="p-4 rounded-xl bg-green-50 text-green-600">
            <DollarSign size={22} />
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Outstanding</p>
            <p className="text-3xl font-bold text-gray-900 tracking-tight">$1,200</p>
            <p className="text-xs font-semibold text-gray-500 mt-1">Pending Payment</p>
          </div>
          <div className="p-4 rounded-xl bg-blue-50 text-blue-600">
            <Clock size={22} />
          </div>
        </div>
      </div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-4">
        <div>
          <label className="text-xs font-bold tracking-widest text-slate-400 uppercase mb-2 block">Invoice Period</label>
          <input
            type="text"
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium focus:border-blue-600 focus:bg-white transition-all"
            placeholder="March 2024"
          />
        </div>
        <div>
          <label className="text-xs font-bold tracking-widest text-slate-400 uppercase mb-2 block">Amount</label>
          <input
            type="text"
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium focus:border-blue-600 focus:bg-white transition-all"
            placeholder="$500.00"
          />
        </div>
        <button className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold text-sm hover:bg-blue-700 transition-colors">
          Create Invoice
        </button>
      </div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex justify-between items-center">
          <div>
            <div className="text-lg font-bold text-gray-900">City Hospital - March</div>
            <div className="text-sm text-gray-600 font-semibold">$500.00</div>
          </div>
          <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-lg text-sm font-bold">Pending</span>
        </div>
        <button className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold text-sm hover:bg-green-700 transition-colors">
          Mark as Paid
        </button>
      </div>
    </div>
  );
  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="flex items-center justify-center gap-3 mb-4">
        <CheckCircle className="text-green-600" size={24} />
        <div className="text-center">
          <div className="text-lg font-bold text-gray-900">Invoice Sent</div>
          <div className="text-sm text-gray-600">Email notification sent to tenant</div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm">Email invoice notifications</div>
    </div>
  );
};

const RatesDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <Car size={20} className="text-blue-600" />
            <div className="text-lg font-bold text-gray-900">Car</div>
          </div>
          <div className="space-y-1 text-sm">
            <div className="text-gray-600">Base Rate: <span className="font-semibold">$5.00</span></div>
            <div className="text-gray-600">Hourly Rate: <span className="font-semibold">$4.00</span></div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <Bike size={20} className="text-blue-600" />
            <div className="text-lg font-bold text-gray-900">Motorcycle</div>
          </div>
          <div className="space-y-1 text-sm">
            <div className="text-gray-600">Base Rate: <span className="font-semibold">$3.00</span></div>
            <div className="text-gray-600">Hourly Rate: <span className="font-semibold">$2.00</span></div>
          </div>
        </div>
      </div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-4">
        <div>
          <label className="text-xs font-bold tracking-widest text-slate-400 uppercase mb-2 block">Base Rate ($)</label>
          <input
            type="number"
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium focus:border-blue-600 focus:bg-white transition-all"
            defaultValue="5.00"
          />
        </div>
        <div>
          <label className="text-xs font-bold tracking-widest text-slate-400 uppercase mb-2 block">Hourly Rate ($)</label>
          <input
            type="number"
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium focus:border-blue-600 focus:bg-white transition-all"
            defaultValue="4.00"
          />
        </div>
        <div>
          <label className="text-xs font-bold tracking-widest text-slate-400 uppercase mb-2 block">Grace Period (min)</label>
          <input
            type="number"
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium focus:border-blue-600 focus:bg-white transition-all"
            defaultValue="30"
          />
        </div>
      </div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <button className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold text-sm hover:bg-green-700 transition-colors mb-4">
        Save Changes
      </button>
      <div className="text-center text-gray-500 text-sm">Rates apply immediately</div>
    </div>
  );
  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="flex items-center justify-center gap-3 mb-4">
        <CheckCircle className="text-green-600" size={24} />
        <div className="text-center">
          <div className="text-lg font-bold text-gray-900">Rates Updated</div>
          <div className="text-sm text-gray-600">New rates applied to all calculations</div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm">Test rate calculations</div>
    </div>
  );
};

const HistoryDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="flex gap-3 mb-4">
        <input
          type="date"
          className="p-3 border border-slate-200 rounded-xl outline-none text-sm font-medium focus:border-blue-600 focus:bg-blue-50/30 transition-all bg-slate-50"
        />
        <input
          type="date"
          className="p-3 border border-slate-200 rounded-xl outline-none text-sm font-medium focus:border-blue-600 focus:bg-blue-50/30 transition-all bg-slate-50"
        />
        <button className="px-6 py-3 bg-blue-600 text-white rounded-xl font-semibold text-sm hover:bg-blue-700 transition-colors">
          Filter
        </button>
      </div>
      <div className="text-center text-gray-500 text-sm">Date range filtering</div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-bold text-gray-900 uppercase tracking-tight">ABC-1234</div>
              <div className="text-sm text-gray-600 font-semibold">Car • Mar 15, 2:00 PM - 4:00 PM</div>
            </div>
            <div className="text-right">
              <div className="text-xs text-gray-400 font-bold uppercase tracking-widest mb-1">Total</div>
              <div className="text-xl font-bold text-gray-900">$13.00</div>
            </div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-bold text-gray-900 uppercase tracking-tight">XYZ-789</div>
              <div className="text-sm text-gray-600 font-semibold">Motorcycle • Mar 15, 1:30 PM - 3:30 PM</div>
            </div>
            <div className="text-right">
              <div className="text-xs text-gray-400 font-bold uppercase tracking-widest mb-1">Total</div>
              <div className="text-xl font-bold text-gray-900">$7.00</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-4">
        <input
          type="text"
          className="w-full p-3 border border-slate-200 rounded-xl outline-none text-sm font-medium focus:border-blue-600 focus:bg-blue-50/30 transition-all bg-slate-50"
          placeholder="Search by plate..."
        />
        <select className="w-full p-3 border border-slate-200 rounded-xl outline-none text-sm font-medium focus:border-blue-600 focus:bg-slate-50 transition-all bg-slate-50">
          <option>All Types</option>
          <option>Car</option>
          <option>Motorcycle</option>
          <option>Van</option>
        </select>
      </div>
    </div>
  );
  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="flex items-center justify-center gap-3 mb-4">
        <CheckCircle className="text-green-600" size={24} />
        <div className="text-center">
          <div className="text-lg font-bold text-gray-900">Export Complete</div>
          <div className="text-sm text-gray-600">CSV file downloaded successfully</div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm">Export to CSV</div>
    </div>
  );
};

const ReportsDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-4">
        <div>
          <label className="text-xs font-bold tracking-widest text-slate-400 uppercase mb-4 block">Report Type</label>
          <div className="grid grid-cols-2 gap-3">
            <button className="p-4 border border-blue-600 rounded-xl bg-blue-50 text-blue-700 font-semibold text-sm hover:bg-blue-100 transition-colors">
              Revenue Report
            </button>
            <button className="p-4 border border-slate-200 rounded-xl bg-slate-50 text-slate-700 font-semibold text-sm hover:bg-slate-100 transition-colors">
              Occupancy Report
            </button>
            <button className="p-4 border border-slate-200 rounded-xl bg-slate-50 text-slate-700 font-semibold text-sm hover:bg-slate-100 transition-colors">
              Payment Methods
            </button>
            <button className="p-4 border border-slate-200 rounded-xl bg-slate-50 text-slate-700 font-semibold text-sm hover:bg-slate-100 transition-colors">
              Audit Trail
            </button>
          </div>
        </div>
        <div className="text-center text-gray-500 text-sm">Select report category</div>
      </div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-4">
        <div>
          <label className="text-xs font-bold tracking-widest text-slate-400 uppercase mb-2 block">Date Range</label>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="date"
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium focus:border-blue-600 focus:bg-white transition-all"
            />
            <input
              type="date"
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium focus:border-blue-600 focus:bg-white transition-all"
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-bold tracking-widest text-slate-400 uppercase mb-2 block">Facility</label>
          <select className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium focus:border-blue-600 focus:bg-white transition-all">
            <option>All Facilities</option>
            <option>Main Building</option>
            <option>Annex Building</option>
          </select>
        </div>
        <div className="text-center text-gray-500 text-sm">Configure report parameters</div>
      </div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-4">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-2xl font-bold text-green-600 mb-1">$1,250</div>
          <div className="text-sm text-gray-600 font-semibold mb-3">Total Revenue</div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div className="bg-green-600 h-3 rounded-full transition-all duration-500" style={{width: '75%'}}></div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-2xl font-bold text-blue-600 mb-1">85%</div>
          <div className="text-sm text-gray-600 font-semibold">Avg Occupancy</div>
        </div>
        <button className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold text-sm hover:bg-blue-700 transition-colors">
          Export Report
        </button>
      </div>
      <div className="text-center text-gray-500 text-sm">Generate and view report</div>
    </div>
  );
  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="flex items-center justify-center gap-3 mb-4">
        <CheckCircle className="text-green-600" size={24} />
        <div className="text-center">
          <div className="text-lg font-bold text-gray-900">Report Generated</div>
          <div className="text-sm text-gray-600">Charts and data exported successfully</div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm">Export reports</div>
    </div>
  );
};

const moduleDefinitions = [
  {
    key: 'dashboard',
    title: 'Dashboard',
    description: 'Real-time metrics and quick actions for parking operations.',
    steps: [
      { title: 'Step 1', instruction: 'Open Dashboard from sidebar to view key metrics.' },
      { title: 'Step 2', instruction: 'Check occupancy and revenue cards in the top row.' },
      { title: 'Step 3', instruction: 'Review lot utilization overview with capacity bars.' },
      { title: 'Step 4', instruction: 'View quick tips for efficient parking operations.' },
    ],
  },
  {
    key: 'parking-map',
    title: 'Parking Map',
    description: 'Visual map of parking spaces with status indicators.',
    steps: [
      { title: 'Step 1', instruction: 'Navigate to Parking Map to see facility selector on the left.' },
      { title: 'Step 2', instruction: 'Use filtering buttons to narrow by space type and status.' },
      { title: 'Step 3', instruction: 'View the selected lot with its zones and parking slots.' },
      { title: 'Step 4', instruction: 'Click zone highlight buttons to focus on specific areas.' },
      { title: 'Step 5', instruction: 'Click occupied or reserved slots to view vehicle details.' },
    ],
  },
  {
    key: 'check-in',
    title: 'Check In',
    description: 'Process vehicle entry with license plate recognition.',
    steps: [
      { title: 'Step 1', instruction: 'Enter license plate number or use camera for automatic detection.' },
      { title: 'Step 2', instruction: 'Select vehicle type (Motorcycle, Car, Van, Truck, Ambulance).' },
      { title: 'Step 3', instruction: 'Optionally fill additional details (brand, model, color).' },
      { title: 'Step 4', instruction: 'Select parking lot from the header tabs.' },
      { title: 'Step 5', instruction: 'Choose available parking slot and confirm check-in.' },
      { title: 'Step 6', instruction: 'Review confirmation modal with ticket details.' },
    ],
  },
  {
    key: 'check-out',
    title: 'Check Out',
    description: 'Process vehicle exit with payment calculation.',
    steps: [
      { title: 'Step 1', instruction: 'Search for vehicle by plate number or select from parked list.' },
      { title: 'Step 2', instruction: 'Review fee breakdown and select payment method.' },
      { title: 'Step 3', instruction: 'Process payment (Cash, GCash, PayMaya) and print receipt.' },
      { title: 'Step 4', instruction: 'Complete checkout and update parking status.' },
    ],
  },
  {
    key: 'booking',
    title: 'Booking',
    description: 'Create and manage parking reservations.',
    steps: [
      { title: 'Step 1', instruction: 'Click "New Booking" to create a reservation.' },
      { title: 'Step 2', instruction: 'Enter vehicle details (plate, driver name, vehicle info).' },
      { title: 'Step 3', instruction: 'Set reservation date, time window, and select parking bay.' },
      { title: 'Step 4', instruction: 'Confirm reservation and manage existing bookings.' },
    ],
  },
  {
    key: 'validations',
    title: 'Validations',
    description: 'Apply discounts and waivers to parking sessions.',
    steps: [
      { title: 'Step 1', instruction: 'Search for active parking session by plate number.' },
      { title: 'Step 2', instruction: 'Select validation type (50% Discount, 100% Waiver).' },
      { title: 'Step 3', instruction: 'Enter reason for validation and apply discount.' },
      { title: 'Step 4', instruction: 'Review updated total and complete validation.' },
    ],
  },
  {
    key: 'staff-tenants',
    title: 'Staff & Tenants',
    description: 'Manage tenant contracts and staff permissions.',
    steps: [
      { title: 'Step 1', instruction: 'View existing tenant contracts and allocated slots.' },
      { title: 'Step 2', instruction: 'Add new tenant with contract details and slot allocation.' },
      { title: 'Step 3', instruction: 'Manage staff permissions and access levels.' },
      { title: 'Step 4', instruction: 'Update contract terms and track renewals.' },
    ],
  },
  {
    key: 'financials',
    title: 'Financials',
    description: 'Generate invoices and track tenant payments.',
    steps: [
      { title: 'Step 1', instruction: 'View revenue metrics and outstanding balances.' },
      { title: 'Step 2', instruction: 'Create invoices for tenants with amount and period.' },
      { title: 'Step 3', instruction: 'Mark invoices as paid and track payment history.' },
      { title: 'Step 4', instruction: 'Generate financial reports and export data.' },
    ],
  },
  {
    key: 'rates',
    title: 'Rates',
    description: 'Configure parking rates and pricing rules.',
    steps: [
      { title: 'Step 1', instruction: 'View current rates for different vehicle types.' },
      { title: 'Step 2', instruction: 'Update base rates, hourly charges, and grace periods.' },
      { title: 'Step 3', instruction: 'Configure special rates and time-based pricing.' },
      { title: 'Step 4', instruction: 'Save changes and apply new rates immediately.' },
    ],
  },
  {
    key: 'history',
    title: 'History',
    description: 'View complete parking session history.',
    steps: [
      { title: 'Step 1', instruction: 'Set date range for transaction history.' },
      { title: 'Step 2', instruction: 'Filter by vehicle type or search by plate number.' },
      { title: 'Step 3', instruction: 'Review detailed session information and fees.' },
      { title: 'Step 4', instruction: 'Export filtered data to CSV format.' },
    ],
  },
  {
    key: 'reports',
    title: 'Reports',
    description: 'Generate comprehensive parking reports.',
    steps: [
      { title: 'Step 1', instruction: 'Select time period (Last 7 Days, This Month, This Year).' },
      { title: 'Step 2', instruction: 'View revenue trends and occupancy statistics.' },
      { title: 'Step 3', instruction: 'Review payment method breakdowns.' },
      { title: 'Step 4', instruction: 'Export reports and download data.' },
    ],
  },
];
 
const Help = () => {
  const [openManual, setOpenManual] = useState<{
    title: string;
    description: string;
    steps: { title: string; instruction: string }[];
  } | null>(null);
  const [currentStep, setCurrentStep] = useState<number>(0);
  //const [autoPlay, setAutoPlay] = useState<boolean>(false);

  const openCardManual = (module: { title: string; steps: { title: string; instruction: string }[]; description: string }) => {
    setOpenManual({ title: `${module.title} Manual`, steps: module.steps, description: module.description });
    setCurrentStep(0);
    //setAutoPlay(true);
  };

  const navigate = useNavigate();

  const closeModal = () => {
    setOpenManual(null);
    //setAutoPlay(false);
  };

  const goToModule = (key: string) => {
    const mapping: Record<string, string> = {
      'dashboard': '/dashboard',
      'parking-map': '/parking-map',
      'check-in': '/check-in',
      'check-out': '/check-out',
      'booking': '/booking',
      'validations': '/validations',
      'staff-tenants': '/staff-tenants',
      'financials': '/financials',
      'rates': '/rates',
      'history': '/history',
      'reports': '/reports',
    };

    if (openManual && mapping[key]) {
      navigate(mapping[key]);
      closeModal();
    }
  };

  const getIcon = (key: string) => {
    switch (key) {
      case 'dashboard': return BookOpen;
      case 'parking-map': return MapPin;
      case 'check-in': return ArrowRight;
      case 'check-out': return ArrowLeft;
      case 'booking': return CalendarPlus;
      case 'validations': return ShieldCheck;
      case 'staff-tenants': return Users;
      case 'financials': return Landmark;
      case 'rates': return DollarSign;
      case 'history': return Clock;
      case 'reports': return BarChart3;
      default: return Info;
    }
  };

//   useEffect(() => {
//     if (!openManual || !autoPlay) return;

//     const interval = window.setInterval(() => {
//       setCurrentStep((prev) => (prev + 1) % openManual.steps.length);
//     }, 2600);

//     return () => window.clearInterval(interval);
//   }, [openManual, autoPlay]);

  return (
    <Layout>
      <PageWrapper>
        <div className="w-full mx-auto">

          {/* Help Grid - Settings Page Style Layout */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 mx-auto">
            
            {/* Dashboard Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 hover:shadow-lg transition-shadow flex flex-col h-full">
              <div className="flex-1">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-blue-50 rounded-xl">
                      <BookOpen className="w-8 h-8 text-blue-600" />
                    </div>
                    <h2 className="text-2xl font-semibold text-gray-800">
                      Dashboard
                    </h2>
                  </div>
                  <Info className="w-5 h-5 text-gray-400" />
                </div>
                
                <p className="text-gray-600 text-base mb-8 leading-relaxed">
                  Real-time metrics and quick actions for parking operations.
                  Monitor occupancy, revenue, and parked vehicles.
                </p>
              </div>
              
              <div className="mt-auto">
                <button
                  onClick={() => openCardManual(moduleDefinitions.find(m => m.key === 'dashboard')!)}
                  className="bg-black hover:bg-gray-800 text-white px-8 py-4 rounded-lg text-base font-medium transition-colors inline-flex items-center w-full justify-center"
                >
                  Manual
                  <ArrowRight className="w-5 h-5 ml-3" />
                </button>
              </div>
            </div>

            {/* Parking Map Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 hover:shadow-lg transition-shadow flex flex-col h-full">
              <div className="flex-1">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-green-50 rounded-xl">
                      <MapPin className="w-8 h-8 text-green-600" />
                    </div>
                    <h2 className="text-2xl font-semibold text-gray-800">
                      Parking Map
                    </h2>
                  </div>
                  <Info className="w-5 h-5 text-gray-400" />
                </div>
                
                <p className="text-gray-600 text-base mb-8 leading-relaxed">
                  Visual map of parking spaces with status indicators.
                  Select facilities and view real-time availability.
                </p>
              </div>
              
              <div className="mt-auto">
                <button
                  onClick={() => openCardManual(moduleDefinitions.find(m => m.key === 'parking-map')!)}
                  className="bg-black hover:bg-gray-800 text-white px-8 py-4 rounded-lg text-base font-medium transition-colors inline-flex items-center w-full justify-center"
                >
                  Manual
                  <ArrowRight className="w-5 h-5 ml-3" />
                </button>
              </div>
            </div>

            {/* Check In Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 hover:shadow-lg transition-shadow flex flex-col h-full">
              <div className="flex-1">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-emerald-50 rounded-xl">
                      <ArrowRight className="w-8 h-8 text-emerald-600" />
                    </div>
                    <h2 className="text-2xl font-semibold text-gray-800">
                      Check In
                    </h2>
                  </div>
                  <Info className="w-5 h-5 text-gray-400" />
                </div>
                
                <p className="text-gray-600 text-base mb-8 leading-relaxed">
                  Process vehicle entry with license plate recognition.
                  Assign parking bays and generate entry tickets.
                </p>
              </div>
              
              <div className="mt-auto">
                <button
                  onClick={() => openCardManual(moduleDefinitions.find(m => m.key === 'check-in')!)}
                  className="bg-black hover:bg-gray-800 text-white px-8 py-4 rounded-lg text-base font-medium transition-colors inline-flex items-center w-full justify-center"
                >
                  Manual
                  <ArrowRight className="w-5 h-5 ml-3" />
                </button>
              </div>
            </div>

            {/* Check Out Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 hover:shadow-lg transition-shadow flex flex-col h-full">
              <div className="flex-1">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-red-50 rounded-xl">
                      <ArrowLeft className="w-8 h-8 text-red-600" />
                    </div>
                    <h2 className="text-2xl font-semibold text-gray-800">
                      Check Out
                    </h2>
                  </div>
                  <Info className="w-5 h-5 text-gray-400" />
                </div>
                
                <p className="text-gray-600 text-base mb-8 leading-relaxed">
                  Process vehicle exit with payment calculation.
                  Handle different payment methods and print receipts.
                </p>
              </div>
              
              <div className="mt-auto">
                <button
                  onClick={() => openCardManual(moduleDefinitions.find(m => m.key === 'check-out')!)}
                  className="bg-black hover:bg-gray-800 text-white px-8 py-4 rounded-lg text-base font-medium transition-colors inline-flex items-center w-full justify-center"
                >
                  Manual
                  <ArrowRight className="w-5 h-5 ml-3" />
                </button>
              </div>
            </div>

            {/* Booking Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 hover:shadow-lg transition-shadow flex flex-col h-full">
              <div className="flex-1">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-purple-50 rounded-xl">
                      <CalendarPlus className="w-8 h-8 text-purple-600" />
                    </div>
                    <h2 className="text-2xl font-semibold text-gray-800">
                      Booking
                    </h2>
                  </div>
                  <Info className="w-5 h-5 text-gray-400" />
                </div>
                
                <p className="text-gray-600 text-base mb-8 leading-relaxed">
                  Create and manage parking reservations.
                  Schedule vehicle entries and assign specific bays.
                </p>
              </div>
              
              <div className="mt-auto">
                <button
                  onClick={() => openCardManual(moduleDefinitions.find(m => m.key === 'booking')!)}
                  className="bg-black hover:bg-gray-800 text-white px-8 py-4 rounded-lg text-base font-medium transition-colors inline-flex items-center w-full justify-center"
                >
                  Manual
                  <ArrowRight className="w-5 h-5 ml-3" />
                </button>
              </div>
            </div>

            {/* Validations Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 hover:shadow-lg transition-shadow flex flex-col h-full">
              <div className="flex-1">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-amber-50 rounded-xl">
                      <ShieldCheck className="w-8 h-8 text-amber-600" />
                    </div>
                    <h2 className="text-2xl font-semibold text-gray-800">
                      Validations
                    </h2>
                  </div>
                  <Info className="w-5 h-5 text-gray-400" />
                </div>
                
                <p className="text-gray-600 text-base mb-8 leading-relaxed">
                  Apply discounts and waivers to parking sessions.
                  Manage special permissions and fee adjustments.
                </p>
              </div>
              
              <div className="mt-auto">
                <button
                  onClick={() => openCardManual(moduleDefinitions.find(m => m.key === 'validations')!)}
                  className="bg-black hover:bg-gray-800 text-white px-8 py-4 rounded-lg text-base font-medium transition-colors inline-flex items-center w-full justify-center"
                >
                  Manual
                  <ArrowRight className="w-5 h-5 ml-3" />
                </button>
              </div>
            </div>

            {/* Staff & Tenants Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 hover:shadow-lg transition-shadow flex flex-col h-full">
              <div className="flex-1">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-indigo-50 rounded-xl">
                      <Users className="w-8 h-8 text-indigo-600" />
                    </div>
                    <h2 className="text-2xl font-semibold text-gray-800">
                      Staff & Tenants
                    </h2>
                  </div>
                  <Info className="w-5 h-5 text-gray-400" />
                </div>
                
                <p className="text-gray-600 text-base mb-8 leading-relaxed">
                  Manage tenant contracts and staff permissions.
                  Configure facility access and parking allocations.
                </p>
              </div>
              
              <div className="mt-auto">
                <button
                  onClick={() => openCardManual(moduleDefinitions.find(m => m.key === 'staff-tenants')!)}
                  className="bg-black hover:bg-gray-800 text-white px-8 py-4 rounded-lg text-base font-medium transition-colors inline-flex items-center w-full justify-center"
                >
                  Manual
                  <ArrowRight className="w-5 h-5 ml-3" />
                </button>
              </div>
            </div>

            {/* Financials Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 hover:shadow-lg transition-shadow flex flex-col h-full">
              <div className="flex-1">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-teal-50 rounded-xl">
                      <Landmark className="w-8 h-8 text-teal-600" />
                    </div>
                    <h2 className="text-2xl font-semibold text-gray-800">
                      Financials
                    </h2>
                  </div>
                  <Info className="w-5 h-5 text-gray-400" />
                </div>
                
                <p className="text-gray-600 text-base mb-8 leading-relaxed">
                  Generate invoices and track tenant payments.
                  Monitor outstanding balances and payment history.
                </p>
              </div>
              
              <div className="mt-auto">
                <button
                  onClick={() => openCardManual(moduleDefinitions.find(m => m.key === 'financials')!)}
                  className="bg-black hover:bg-gray-800 text-white px-8 py-4 rounded-lg text-base font-medium transition-colors inline-flex items-center w-full justify-center"
                >
                  Manual
                  <ArrowRight className="w-5 h-5 ml-3" />
                </button>
              </div>
            </div>

            {/* Rates Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 hover:shadow-lg transition-shadow flex flex-col h-full">
              <div className="flex-1">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-cyan-50 rounded-xl">
                      <DollarSign className="w-8 h-8 text-cyan-600" />
                    </div>
                    <h2 className="text-2xl font-semibold text-gray-800">
                      Rates
                    </h2>
                  </div>
                  <Info className="w-5 h-5 text-gray-400" />
                </div>
                
                <p className="text-gray-600 text-base mb-8 leading-relaxed">
                  Configure parking rates and pricing rules.
                  Set base fees, hourly charges, and special rates.
                </p>
              </div>
              
              <div className="mt-auto">
                <button
                  onClick={() => openCardManual(moduleDefinitions.find(m => m.key === 'rates')!)}
                  className="bg-black hover:bg-gray-800 text-white px-8 py-4 rounded-lg text-base font-medium transition-colors inline-flex items-center w-full justify-center"
                >
                  Manual
                  <ArrowRight className="w-5 h-5 ml-3" />
                </button>
              </div>
            </div>

            {/* History Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 hover:shadow-lg transition-shadow flex flex-col h-full">
              <div className="flex-1">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-orange-50 rounded-xl">
                      <Clock className="w-8 h-8 text-orange-600" />
                    </div>
                    <h2 className="text-2xl font-semibold text-gray-800">
                      History
                    </h2>
                  </div>
                  <Info className="w-5 h-5 text-gray-400" />
                </div>
                
                <p className="text-gray-600 text-base mb-8 leading-relaxed">
                  View complete parking session history.
                  Filter by date range and export transaction data.
                </p>
              </div>
              
              <div className="mt-auto">
                <button
                  onClick={() => openCardManual(moduleDefinitions.find(m => m.key === 'history')!)}
                  className="bg-black hover:bg-gray-800 text-white px-8 py-4 rounded-lg text-base font-medium transition-colors inline-flex items-center w-full justify-center"
                >
                  Manual
                  <ArrowRight className="w-5 h-5 ml-3" />
                </button>
              </div>
            </div>

            {/* Reports Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 hover:shadow-lg transition-shadow flex flex-col h-full">
              <div className="flex-1">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-pink-50 rounded-xl">
                      <BarChart3 className="w-8 h-8 text-pink-600" />
                    </div>
                    <h2 className="text-2xl font-semibold text-gray-800">
                      Reports
                    </h2>
                  </div>
                  <Info className="w-5 h-5 text-gray-400" />
                </div>
                
                <p className="text-gray-600 text-base mb-8 leading-relaxed">
                  Generate comprehensive parking reports.
                  Analyze revenue trends and occupancy statistics.
                </p>
              </div>
              
              <div className="mt-auto">
                <button
                  onClick={() => openCardManual(moduleDefinitions.find(m => m.key === 'reports')!)}
                  className="bg-black hover:bg-gray-800 text-white px-8 py-4 rounded-lg text-base font-medium transition-colors inline-flex items-center w-full justify-center"
                >
                  Manual
                  <ArrowRight className="w-5 h-5 ml-3" />
                </button>
              </div>
            </div>

          </div>

          {openManual && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={closeModal} />
              <div className="relative w-full max-w-4xl mx-auto bg-white rounded-3xl shadow-2xl border border-slate-200 p-8 max-h-[90vh] overflow-hidden flex flex-col">
                
                {/* Modal Header */}
                <div className="bg-slate-900 text-white p-6 text-center text-white relative overflow-hidden flex-shrink-0">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-10 rounded-full -mr-10 -mt-10 blur-2xl"></div>
                  <h2 className="text-2xl font-black tracking-tight drop-shadow-sm">{openManual.title}</h2>
                  <p className="text-slate-300 font-medium mt-1">{openManual.description}</p>
                </div>

                {/* Modal Content */}
                <div className="flex-1 overflow-y-auto">
                  <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 mb-6">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-lg font-bold text-slate-900">
                        {openManual.steps[currentStep].title}
                      </span>
                      <span className="text-sm text-gray-500 bg-white px-3 py-1 rounded-lg border border-slate-200">
                        {currentStep + 1} / {openManual.steps.length}
                      </span>
                    </div>
                    <p className="text-gray-700 text-base leading-relaxed mb-6">{openManual.steps[currentStep].instruction}</p>

                    {/* Demo Component */}
                    <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm min-h-[400px] max-h-[600px] flex items-start justify-center w-full overflow-hidden">
                      <div className="w-full max-w-2xl flex-1">
                        {openManual.title.includes('Dashboard') && <DashboardDemo step={currentStep} />}
                        {openManual.title.includes('Check In') && <CheckInDemo step={currentStep} />}
                        {openManual.title.includes('Parking Map') && <ParkingMapDemo step={currentStep} />}
                        {openManual.title.includes('Check Out') && <CheckOutDemo step={currentStep} />}
                        {openManual.title.includes('Booking') && <BookingDemo step={currentStep} />}
                        {openManual.title.includes('Validations') && <ValidationsDemo step={currentStep} />}
                        {openManual.title.includes('Staff & Tenants') && <StaffTenantsDemo step={currentStep} />}
                        {openManual.title.includes('Financials') && <FinancialsDemo step={currentStep} />}
                        {openManual.title.includes('Rates') && <RatesDemo step={currentStep} />}
                        {openManual.title.includes('History') && <HistoryDemo step={currentStep} />}
                        {openManual.title.includes('Reports') && <ReportsDemo step={currentStep} />}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Modal Footer */}
                <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-100">
                  <button
                    onClick={() => setCurrentStep((prev) => (prev === 0 ? openManual!.steps.length - 1 : prev - 1))}
                    className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-gray-700 hover:bg-slate-50 transition-colors flex items-center gap-2"
                  >
                    <SkipBack size={16} />
                    Previous
                  </button>
                  <button
                    onClick={() => setCurrentStep((prev) => (prev + 1) % openManual!.steps.length)}
                    className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-gray-700 hover:bg-slate-50 transition-colors flex items-center gap-2"
                  >
                    Next
                    <SkipForward size={16} />
                  </button>
                  <button
                    onClick={() => goToModule(moduleDefinitions.find((m) => `${m.title} Manual` === openManual?.title)?.key || '')}
                    className="px-4 py-2 rounded-xl border border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors flex items-center gap-2"
                  >
                    <ExternalLink size={16} />
                    Go to Module
                  </button>
                  <button
                    onClick={closeModal}
                    className="ml-auto px-6 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 transition-colors font-semibold"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </PageWrapper>
    </Layout>
  );

};

export default Help;
