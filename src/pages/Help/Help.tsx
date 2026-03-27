import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import PageWrapper from '@/components/PageWrapper';
import { Button } from "@/components/ui/button";
import { BookOpen, MapPin, ArrowRight, ArrowLeft, CalendarPlus, ShieldCheck, Users, Landmark, DollarSign, Clock, BarChart3, Info, SkipForward, SkipBack, ExternalLink, Car, Bike, Bus, ChevronRight, AlertTriangle, Camera, CheckCircle, XCircle, CreditCard, Printer, Ticket, Building2, Layers, X, Hash, Tag, Lightbulb, Search, PlusCircle, Edit2, Trash2, FileText, TrendingUp, Motorbike, Download, Truck, Sparkles, Wrench } from 'lucide-react';

// Demo Components
const DashboardDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 h-full overflow-y-auto">
        <div className="grid grid-cols-2 gap-6 mb-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Total Revenue</p>
              <p className="text-4xl font-bold text-gray-900 tracking-tight">$2,450</p>
              <p className="text-[10px] font-semibold text-gray-500 mt-1">Net Collection</p>
            </div>
            <div className="p-4 rounded-xl bg-green-50 text-green-600">
              <DollarSign size={16} />
            </div>
          </div>
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Active Vehicles</p>
              <p className="text-4xl font-bold text-gray-900 tracking-tight">24</p>
              <p className="text-[10px] font-semibold text-gray-500 mt-1">Currently Parked</p>
            </div>
            <div className="p-4 rounded-xl bg-blue-50 text-blue-600">
              <Car size={16} />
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
                <p className="font-bold text-gray-900 text-2xl tracking-tight leading-none uppercase">ABC-123</p>
              </div>
              <p className="text-sm text-gray-500 font-semibold mt-2 uppercase tracking-wide">
                Toyota Camry <span className="mx-2 text-gray-300">|</span> Car
              </p>
            </div>
          </div>
          <div className="flex items-center gap-10">
            <div className="text-right">
              <p className="text-sm text-gray-400 font-bold uppercase tracking-widest mb-1">Assigned Slot</p>
              <p className="font-bold text-blue-600 text-2xl tracking-tight leading-none uppercase">A-12</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-gray-50 flex items-center justify-center text-gray-300 group-hover:bg-blue-600 group-hover:text-white transition-all shadow-inner">
              <ChevronRight size={24} />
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
                <p className="font-bold text-gray-900 text-2xl tracking-tight leading-none uppercase">XYZ-789</p>
              </div>
              <p className="text-sm text-gray-500 font-semibold mt-2 uppercase tracking-wide">
                Honda CBR <span className="mx-2 text-gray-300">|</span> Motorcycle
              </p>
            </div>
          </div>
          <div className="flex items-center gap-10">
            <div className="text-right">
              <p className="text-sm text-gray-400 font-bold uppercase tracking-widest mb-1">Assigned Slot</p>
              <p className="font-bold text-blue-600 text-2xl tracking-tight leading-none uppercase">B-05</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-gray-50 flex items-center justify-center text-gray-300 group-hover:bg-blue-600 group-hover:text-white transition-all shadow-inner">
              <ChevronRight size={24} />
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
          <div className="text-xl font-bold text-gray-900 mb-1">Lot A</div>
          <div className="text-3xl font-bold text-green-600 mb-1">75%</div>
          <div className="text-sm text-gray-500 font-semibold">32/43 spaces</div>
          <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
            <div className="bg-green-600 h-2 rounded-full" style={{width: '75%'}}></div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm text-center">
          <div className="text-xl font-bold text-gray-900 mb-1">Lot B</div>
          <div className="text-3xl font-bold text-red-600 mb-1">95%</div>
          <div className="text-sm text-gray-500 font-semibold">38/40 spaces</div>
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
          <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-1">
            Quick Tip
          </p>
          <p className="text-lg font-bold mb-4 leading-relaxed">
            Click any parked car to instantly process their checkout payment.
          </p>
        </div>
        <Lightbulb
          className="absolute -right-6 -bottom-6 text-white/5 group-hover:text-white/10 transition-colors"
          size={140}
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
          <label className="text-[10px] font-bold tracking-widest text-slate-400 uppercase mb-3 block">License Plate</label>
          <div className="relative">
            <input
              type="text"
              className="w-full text-center text-5xl font-black font-mono tracking-wider text-slate-900 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:border-blue-600 focus:bg-white py-4 outline-none transition-all uppercase placeholder:text-slate-300 shadow-inner"
              placeholder="ABC 1234"
            />
            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
              <button className="p-2 bg-white text-slate-600 rounded-xl shadow-sm border border-slate-200 hover:border-blue-600 hover:text-blue-600 transition-all">
                <Camera size={16} />
              </button>
            </div>
          </div>
        </div>
        <div className="text-center text-gray-500 text-[10px]">Enter plate or use camera detection</div>
      </div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-6">
        <div>
          <label className="text-[10px] font-bold tracking-widest text-slate-400 uppercase mb-4 block">Vehicle Type</label>
          <div className="grid grid-cols-3 gap-3">
            {[
              { type: 'Motorcycle', icon: Bike },
              { type: 'Car', icon: Car },
              { type: 'Van', icon: Bus }
            ].map(({ type, icon: Icon }) => (
              <button
                key={type}
                className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all bg-slate-50 border-slate-200 text-slate-600 hover:border-blue-600/50`}
              >
                <Icon size={16} className="mb-2" />
                <span className="font-bold text-[10px] uppercase tracking-wider text-center">{type}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="text-center text-gray-500 text-[10px]">Select vehicle category</div>
      </div>
    </div>
  );
  if (step === 3) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="bg-slate-900 text-white p-6 flex items-center justify-between z-20 shrink-0 shadow-md">
         <div className="flex items-center gap-3">
           <MapPin className="text-emerald-400" size={28} />
           <div>
             <h2 className="font-bold text-xl leading-tight">Assign Parking Bay</h2>
             <p className="text-slate-400 text-sm font-medium">Select an available spot on the map below.</p>
           </div>
         </div>
         <div className="bg-white/10 px-4 py-2 rounded-lg border border-white/20 text-right">
           <p className="text-sm uppercase tracking-widest text-slate-300 font-bold mb-0.5">Selected</p>
           <p className="text-3xl font-black text-emerald-400 leading-none">A-03</p>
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
                <span className="font-bold text-base">{lot.name}</span>
                <span className={`text-sm px-2 py-0.5 rounded-full font-black bg-primary text-white`}>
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
             <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-1">Assigned Bay</p>
             <p className="text-7xl font-black text-primary tracking-tighter">A-03</p>
             <p className="text-lg font-bold text-slate-500 mt-2 uppercase">Main Building</p>
           </div>

           <div className="space-y-4 border-t-2 border-dashed border-slate-100 pt-6 text-left">
              <div className="flex justify-between items-end">
                <span className="text-slate-400 text-sm font-bold uppercase tracking-wider">License Plate</span>
                <span className="font-black font-mono text-2xl text-slate-800">ABC-1234</span>
              </div>
              <div className="flex justify-between items-end">
                <span className="text-slate-400 text-sm font-bold uppercase tracking-wider">Type</span>
                <span className="font-bold text-slate-700 text-lg">Car</span>
              </div>
              <div className="flex justify-between items-end">
                <span className="text-slate-400 text-sm font-bold uppercase tracking-wider">Time</span>
                <span className="font-bold text-slate-700 text-lg">2:00 PM</span>
              </div>
           </div>
        </div>

        <div className="p-6 bg-slate-50 flex gap-4 border-t border-slate-200">
           <button className="flex-1 py-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-700 hover:border-slate-300 hover:bg-slate-100 flex items-center justify-center gap-2 transition-colors"><Printer size={20}/> Print Ticket</button>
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
          <h3 className="flex items-center gap-2 text-[10px] font-black uppercase text-slate-400 tracking-widest mb-4">
            <Building2 size={16}/> Parking Lots
          </h3>
          <div className="space-y-2">
            <div className="p-3 rounded-xl border border-blue-600 bg-blue-50">
              <div className="font-bold text-blue-700 text-[10px]">Main Building</div>
              <div className="text-[10px] text-blue-600">45 Total Bays</div>
            </div>
            <div className="p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
              <div className="font-bold text-gray-700 text-[10px]">Annex Building</div>
              <div className="text-[10px] text-gray-500">28 Total Bays</div>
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
          <select className="px-4 py-2 border border-slate-200 rounded-xl outline-none text-[10px] focus:border-blue-600">
            <option>All Types</option>
            <option>General</option>
            <option>Reserved</option>
            <option>EV</option>
          </select>
          <select className="px-4 py-2 border border-slate-200 rounded-xl outline-none text-[10px] focus:border-blue-600">
            <option>All Status</option>
            <option>Available</option>
            <option>Occupied</option>
            <option>Reserved</option>
          </select>
        </div>
      </div>
      <div className="text-center text-gray-500 text-[10px]">Filter controls for parking spaces</div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 h-full overflow-y-auto">
      <div className="p-4 md:p-5 border-b border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between bg-white shadow-sm z-10 shrink-0">
        <div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-800 flex items-center gap-2">
            <Layers className="text-indigo-600" size={16} />
            Main Building
          </h2>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
            Displaying 45 bays across 3 zones
          </p>
        </div>
        <div className="flex gap-2">
           <div className="px-4 py-2 bg-slate-50 rounded-lg border border-slate-200 text-center flex items-center gap-3">
              <p className="text-sm font-black text-slate-400 uppercase tracking-tighter">Available</p>
              <p className="text-2xl font-black text-emerald-500 leading-none">
                32
              </p>
           </div>
           
           <div className="px-4 py-2 bg-orange-50 rounded-lg border border-orange-200 text-center flex items-center gap-3">
              <p className="text-sm font-black text-orange-400 uppercase tracking-tighter">Reserved</p>
              <p className="text-2xl font-black text-orange-500 leading-none">
                8
              </p>
           </div>

           <div className="px-4 py-2 bg-rose-50 rounded-lg border border-rose-200 text-center flex items-center gap-3">
              <p className="text-sm font-black text-rose-400 uppercase tracking-tighter">Occupied</p>
              <p className="text-2xl font-black text-rose-500 leading-none">
                5
              </p>
           </div>
        </div>
      </div>

      <div className="flex flex-col gap-6 p-4 md:p-6">
        <div className="p-4 rounded-2xl bg-white border-2 border-blue-200">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-1.5 h-1.5 rounded-full shadow-sm bg-blue-500"></div>
            <h3 className="text-sm font-black uppercase tracking-widest text-blue-600">Zone A</h3>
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
        <span className="text-sm font-black text-slate-400 uppercase tracking-widest mr-1 whitespace-nowrap">
          Highlight Zone:
        </span>
        <button className="px-3 py-1.5 rounded-md text-sm font-bold transition-all whitespace-nowrap border-2 bg-slate-800 border-slate-800 text-white shadow-sm">
          Show All
        </button>
        <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-bold transition-all whitespace-nowrap border-2 bg-white border-blue-500 text-slate-900 shadow-sm scale-105">
          <div className="w-2.5 h-2.5 rounded-full shadow-inner bg-blue-500"></div>
          Zone A
        </button>
        <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-bold transition-all whitespace-nowrap border-2 bg-white border-slate-200 text-slate-500 hover:border-slate-300">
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
      <div className="text-[10px] font-bold text-gray-700 mb-4">Vehicles waiting for checkout</div>
      <div className="space-y-3">
        {[
          { plate: 'ABC-1234', type: 'Car', parked: '5h 12m', slot: 'A-03' },
          { plate: 'XYZ-5678', type: 'Van', parked: '8h 04m', slot: 'B-08' },
          { plate: 'MNO-9012', type: 'Car', parked: '10h 58m', slot: 'C-01' }
        ].map((v) => (
          <div key={v.plate} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between">
            <div>
              <p className="text-lg font-black uppercase tracking-wide">{v.plate}</p>
              <p className="text-[10px] text-slate-500">{v.type} • {v.parked}</p>
            </div>
            <span className="text-[10px] font-bold text-blue-600">Slot {v.slot}</span>
          </div>
        ))}
      </div>
      <div className="text-center text-gray-500 text-[10px] mt-4">Select a vehicle to checkout</div>
    </div>
  );

  if (step === 1) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="flex gap-2 mb-4">
        {['All Parked', 'Over 4 Hrs', 'Overnight'].map((label, idx) => (
          <button key={label} className={`px-6 py-3 rounded-xl font-bold text-[10px] ${idx === 0 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
            {label}
          </button>
        ))}
      </div>
      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
        <p className="text-[10px] font-semibold text-slate-700">Filter active list and highlight overdue vehicles. (same as `CheckOut` module)</p>
      </div>
    </div>
  );

  if (step === 2) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="mx-auto max-w-md space-y-4">
        <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50">
          <div className="flex justify-between items-start mb-2">
            <p className="text-sm font-black uppercase tracking-widest text-slate-400">Plate</p>
            <p className="text-2xl font-black text-slate-900">ABC-1234</p>
          </div>
          <div className="text-sm text-slate-500">Slot A-03 • Car • 7h 22m</div>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-2">
          <div className="flex justify-between text-base text-slate-600"><span>Base Rate (4h)</span><span>₱120.00</span></div>
          <div className="flex justify-between text-base text-slate-600"><span>Extra Hours</span><span>₱80.00</span></div>
          <div className="flex justify-between text-base text-slate-600"><span>Overnight Fee</span><span>₱150.00</span></div>
          <div className="border-t border-slate-200 pt-2 flex justify-between font-black text-xl"><span>Total</span><span>₱350.00</span></div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {['Cash', 'GCash', 'PayMaya'].map((method) => (
            <button key={method} className="py-3 rounded-xl border border-slate-200 text-base font-bold hover:bg-blue-50">{method}</button>
          ))}
        </div>

        <button className="w-full py-3 bg-primary text-white rounded-xl font-black hover:bg-primary/90">Process Payment</button>
      </div>
    </div>
  );

  if (step === 3) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="max-w-md mx-auto rounded-2xl border border-slate-200 bg-white shadow-lg overflow-hidden">
        <div className="bg-slate-900 text-white p-5">
          <h3 className="font-black text-3xl">Confirm Payment</h3>
          <p className="text-sm text-slate-300">Review and approve transaction</p>
        </div>
        <div className="p-5 space-y-3">
          <div className="flex justify-between"><span className="text-slate-500 text-base">Amount Due</span><span className="font-black text-lg">₱350.00</span></div>
          <div className="flex justify-between"><span className="text-slate-500 text-base">Tender</span><span className="font-bold text-lg">GCash</span></div>
          <div className="flex justify-between"><span className="text-slate-500 text-base">Plate</span><span className="font-bold text-lg">ABC-1234</span></div>
        </div>
        <div className="p-5 border-t border-slate-100">
          <button className="w-full py-3 bg-green-600 text-white rounded-xl font-black hover:bg-green-700">Confirm Payment</button>
        </div>
      </div>
    </div>
  );

  if (step === 4) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="max-w-sm mx-auto text-center pt-8 pb-6">
        <div className="w-20 h-20 mx-auto rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center mb-4 border border-emerald-100">
          <CheckCircle size={40} />
        </div>
        <h3 className="text-2xl font-black text-slate-900 mb-2">Payment Cleared</h3>
        <p className="text-base text-slate-500 mb-5">Gate barrier raised. Session closed successfully.</p>
        <button className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-black">Close & Next</button>
      </div>
    </div>
  );

  return null;
};

const BookingDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="flex flex-col gap-4 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex bg-zinc-100 rounded-2xl p-1.5 gap-1.5 w-fit shadow-inner">
            {['all', 'Active', 'Completed', 'Cancelled'].map(f => (
              <button key={f} className={`px-6 py-2 text-sm font-black rounded-xl transition-all uppercase tracking-widest ${f === 'all' ? "bg-white shadow-md text-indigo-700 ring-1 ring-black/5" : "text-zinc-400 hover:text-zinc-600 hover:bg-white/50"}`}>
                {f}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button className="p-2 rounded-xl border border-zinc-200 hover:bg-zinc-50 text-zinc-400 hover:text-zinc-600 transition-all">
              <Search size={16} />
            </button>
            <Button className="p-2 bg-slate-900 hover:bg-black rounded-xl shadow-lg shadow-slate-200 transition-all active:scale-95">
              <PlusCircle size={16} />
            </Button>
          </div>
        </div>
      </div>
      <div className="space-y-3">
        {[
          { plate: 'ABC-1234', name: 'John Doe', brand: 'Toyota', model: 'Camry', status: 'Active', spaceCode: 'A-01' },
          { plate: 'XYZ-5678', name: 'Jane Smith', brand: 'Honda', model: 'Civic', status: 'Active', spaceCode: 'B-03' },
          { plate: 'DEF-9012', name: 'Bob Johnson', brand: 'Ford', model: 'Focus', status: 'Completed', spaceCode: 'C-02' }
        ].map((r, i) => (
          <div key={i} className="bg-white p-5 rounded-2xl border border-zinc-200 flex items-center justify-between hover:shadow-md transition-all group">
            <div className="flex items-center gap-4">
              <div className="bg-indigo-50 text-indigo-700 font-mono font-black px-4 py-2.5 rounded-xl border border-indigo-100 text-xl">
                {r.plate}
              </div>
              <div>
                <p className="font-bold text-slate-800 text-lg">{r.name}</p>
                <p className="text-sm text-slate-400 font-black uppercase tracking-widest">{r.brand} {r.model}</p>
              </div>
            </div>
            <div className="flex items-center gap-12">
              <div className="text-right hidden md:block">
                <p className="text-base font-bold text-slate-700">Mar 15, 2024</p>
                <p className="text-sm text-slate-400 font-bold uppercase">2:00 PM</p>
              </div>
              <div className="text-right w-24">
                <p className="text-3xl font-black text-indigo-600 leading-none">{r.spaceCode}</p>
                <p className="text-sm font-black text-slate-400 uppercase tracking-widest">Main Lot</p>
              </div>
              <div className="w-24 text-center">
                <span className={`px-3 py-1 text-sm font-black rounded-full border uppercase tracking-tighter ${r.status === 'Active' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-sky-100 text-sky-700 border-sky-200'}`}>
                  {r.status}
                </span>
              </div>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button className="p-2 rounded-lg hover:bg-indigo-50 text-slate-400 hover:text-indigo-600">
                  <Edit2 size={16} />
                </button>
                <button className="p-2 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Main booking interface with filters, search icon, and add icon</div>
    </div>
  );

  if (step === 1) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="text-center text-gray-500 text-sm mb-4">Click "New Booking" to open the booking modal</div>

      {/* Modal shown inline within the demo */}
      <div className="border-2 border-dashed border-indigo-200 rounded-2xl p-4 bg-indigo-50/30">
        <div className="relative w-full max-w-4xl mx-auto bg-white rounded-3xl shadow-2xl flex flex-col max-h-[500px] overflow-hidden">
          <div className="px-8 py-6 border-b flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-black">Create Multi-Period Booking</h2>
              <p className="text-zinc-500 text-sm">Multi-date • Per-date time</p>
            </div>
            <button className="text-3xl text-zinc-400 hover:text-zinc-600">✕</button>
          </div>
          <div className="flex-1 overflow-y-auto px-8 py-6 space-y-8">
            <div>
              <h3 className="font-bold mb-4">Vehicle Information</h3>
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Plate Number</label>
                  <input className="w-full h-12 pl-11 pr-4 border border-zinc-200 rounded-2xl font-black text-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm" placeholder="ABC 1234" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Driver Name</label>
                  <input className="w-full h-12 pl-11 pr-4 border border-zinc-200 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm" placeholder="Full Name" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <input placeholder="Brand" className="h-12 px-4 border border-zinc-200 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-sm" />
                <input placeholder="Model" className="h-12 px-4 border border-zinc-200 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-sm" />
                <input placeholder="Color" className="h-12 px-4 border border-zinc-200 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-sm" />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">New booking modal with vehicle details form</div>
    </div>
  );

  if (step === 2) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="flex-1 flex flex-col min-h-0 bg-slate-50">
        <div className="flex overflow-x-auto bg-white border-b border-slate-200 shrink-0 custom-scroll z-10">
          <button className="px-8 py-5 font-black text-xs uppercase tracking-widest transition-all border-b-4 border-indigo-600 text-indigo-600 bg-indigo-50/50">
            Main Building <span className="ml-2 opacity-40">(45)</span>
          </button>
        </div>
        <div className="flex-1 relative overflow-hidden">
          <div className="grid grid-cols-8 gap-2 p-4">
            {Array.from({length: 32}, (_, i) => (
              <div key={i} className={`aspect-square rounded-lg border flex flex-col items-center justify-center p-1 transition-all ${i % 5 === 0 ? 'bg-rose-500 text-white shadow-rose-100 border-rose-600' : i % 4 === 0 ? 'bg-orange-500 text-white shadow-orange-100 border-orange-600' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-emerald-500'}`}>
                <div className="opacity-40 mb-0.5"><Car size={12} /></div>
                <span className="font-black text-[11px] leading-none tracking-tighter">A-{String(i + 1).padStart(2,'0')}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Parking bay selection grid</div>
    </div>
  );

  if (step === 3) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="text-center text-gray-500 text-sm mb-4">Click edit button on a reservation to modify it</div>

      {/* Modal shown inline within the demo */}
      <div className="border-2 border-dashed border-indigo-200 rounded-2xl p-4 bg-indigo-50/30">
        <div className="bg-white w-full max-w-2xl rounded-3xl p-6 space-y-4">
          <h2 className="text-xl font-black">Edit Reservation</h2>
          <div className="grid grid-cols-2 gap-3">
            <input className="border p-2 rounded-xl" placeholder="Plate Number" defaultValue="ABC-1234" />
            <input className="border p-2 rounded-xl" placeholder="Name" defaultValue="John Doe" />
            <input className="border p-2 rounded-xl" placeholder="Brand" defaultValue="Toyota" />
            <input className="border p-2 rounded-xl" placeholder="Model" defaultValue="Camry" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input type="date" className="border p-2 rounded-xl" />
            <input type="time" className="border p-2 rounded-xl" />
            <input type="date" className="border p-2 rounded-xl" />
            <input type="time" className="border p-2 rounded-xl" />
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <button className="px-4 py-2 rounded-xl border">Cancel</button>
            <button className="px-4 py-2 rounded-xl bg-indigo-600 text-white">Save Changes</button>
          </div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Edit reservation modal</div>
    </div>
  );

  if (step === 4) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="text-center text-gray-500 text-sm mb-4">Click delete button on a reservation to cancel it</div>

      {/* Modal shown inline within the demo */}
      <div className="border-2 border-dashed border-red-200 rounded-2xl p-4 bg-red-50/30 flex items-center justify-center min-h-[300px]">
        <div className="bg-white w-full max-w-md rounded-2xl p-8 text-center shadow-lg">
          <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle size={32} />
          </div>
          <h3 className="text-xl font-black text-slate-900 mb-2">Cancel Reservation?</h3>
          <p className="text-slate-500 text-sm mb-6">This will mark the reservation as cancelled.</p>
          <div className="flex gap-3">
            <button className="flex-1 py-3 border border-slate-200 rounded-xl font-bold text-slate-700">No, Keep It</button>
            <button className="flex-1 py-3 bg-red-600 text-white rounded-xl font-bold">Yes, Cancel</button>
          </div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Delete/cancel reservation confirmation modal</div>
    </div>
  );

  return null;
};

const ValidationsDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <input
        type="text"
        className="w-full p-4 border border-slate-200 rounded-xl outline-none text-[10px] font-medium focus:border-blue-600 focus:bg-blue-50/30 transition-all bg-slate-50"
        placeholder="Enter plate number..."
      />
      <div className="text-center text-gray-500 text-[10px] mt-3">Search active session (validations module).</div>
    </div>
  );

  if (step === 1) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-3">
        <button className="w-full p-4 border border-slate-300 rounded-xl text-[10px] font-bold hover:bg-slate-100">Full Waiver (100%)</button>
        <button className="w-full p-4 border border-slate-300 rounded-xl text-[10px] font-bold hover:bg-slate-100">Discount (50%)</button>
      </div>
      <div className="text-center text-gray-500 text-[10px] mt-4">Choose discount type.</div>
    </div>
  );

  if (step === 2) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <textarea
        className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none text-base font-medium focus:border-blue-600 focus:bg-white transition-all resize-none"
        placeholder="Reason for validation..."
        rows={3}
      />
      <button className="w-full mt-4 py-4 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700">Apply Validation</button>
      <div className="text-center text-gray-500 text-sm mt-3">Apply waiver to selected session.</div>
    </div>
  );

  if (step === 3) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="text-center py-8">
        <div className="mx-auto mb-4 w-20 h-20 rounded-full bg-emerald-50 flex items-center justify-center border border-emerald-100 text-emerald-500">
          <CheckCircle size={36} />
        </div>
        <div className="text-xl font-black text-slate-900">Validation Applied</div>
        <p className="text-sm text-slate-500 mt-2">Session has been updated with waived rate.</p>
      </div>
      <button className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-black">Done</button>
    </div>
  );

  return null;
};

const StaffTenantsDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-2xl border border-blue-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="p-4 bg-blue-500 text-white rounded-xl">
              <Users size={24} />
            </div>
            <span className="text-sm font-black text-blue-600 uppercase tracking-widest">Active</span>
          </div>
          <div className="text-4xl font-black text-blue-900 mb-1">24</div>
          <div className="text-base font-bold text-blue-700 uppercase tracking-widest">Total Staff</div>
        </div>
        <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-2xl border border-green-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="p-4 bg-green-500 text-white rounded-xl">
              <Building2 size={24} />
            </div>
            <span className="text-sm font-black text-green-600 uppercase tracking-widest">Active</span>
          </div>
          <div className="text-4xl font-black text-green-900 mb-1">8</div>
          <div className="text-base font-bold text-green-700 uppercase tracking-widest">Tenants</div>
        </div>
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-2xl border border-purple-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="p-4 bg-purple-500 text-white rounded-xl">
              <FileText size={24} />
            </div>
            <span className="text-sm font-black text-purple-600 uppercase tracking-widest">Active</span>
          </div>
          <div className="text-4xl font-black text-purple-900 mb-1">12</div>
          <div className="text-base font-bold text-purple-700 uppercase tracking-widest">Contracts</div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Key metrics overview</div>
    </div>
  );

  if (step === 1) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="flex bg-zinc-100 rounded-2xl p-1.5 gap-1.5 w-fit mb-4">
        {['Staff', 'Tenants', 'Contracts'].map(f => (
          <button key={f} className={`px-6 py-2 text-sm font-black rounded-xl transition-all uppercase tracking-widest ${f === 'Staff' ? "bg-white shadow-md text-indigo-700 ring-1 ring-black/5" : "text-zinc-400 hover:text-zinc-600 hover:bg-white/50"}`}>
            {f}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-4 mb-4">
        <div className="relative w-full lg:w-72">
          <Search className="absolute left-3.5 top-3 text-zinc-400" size={18} />
          <input className="w-full h-11 pl-11 py-2 border border-zinc-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all bg-zinc-50/50" placeholder="Search..." />
        </div>
        <Button className="bg-slate-900 hover:bg-black gap-2 font-black uppercase tracking-widest px-8 h-11 rounded-2xl shadow-lg shadow-slate-200 transition-all active:scale-95 text-xs">
          <PlusCircle size={18} /> Add New
        </Button>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Filtering tabs and search with add button</div>
    </div>
  );

  if (step === 2) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-3">
        <div className="bg-white p-5 rounded-2xl border border-zinc-200 flex items-center justify-between hover:shadow-md transition-all group">
          <div className="flex items-center gap-4">
            <div className="bg-indigo-50 text-indigo-700 font-mono font-black px-4 py-2.5 rounded-xl border border-indigo-100 text-lg">
              ST-001
            </div>
            <div>
              <p className="font-bold text-slate-800">John Smith</p>
              <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Administrator</p>
            </div>
          </div>
          <div className="flex items-center gap-12">
            <div className="text-right hidden md:block">
              <p className="text-sm font-bold text-slate-700">City Hospital</p>
              <p className="text-[10px] text-slate-400 font-bold uppercase">Jan 15, 2024</p>
            </div>
            <div className="w-24 text-center">
              <span className={`px-3 py-1 text-[10px] font-black rounded-full border uppercase tracking-tighter bg-emerald-100 text-emerald-700 border-emerald-200`}>
                Active
              </span>
            </div>
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button className="p-2 rounded-lg hover:bg-indigo-50 text-slate-400 hover:text-indigo-600">
                <Edit2 size={16} />
              </button>
              <button className="p-2 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600">
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-zinc-200 flex items-center justify-between hover:shadow-md transition-all group">
          <div className="flex items-center gap-4">
            <div className="bg-indigo-50 text-indigo-700 font-mono font-black px-4 py-2.5 rounded-xl border border-indigo-100 text-lg">
              TN-002
            </div>
            <div>
              <p className="font-bold text-slate-800">Medical Center</p>
              <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Healthcare Facility</p>
            </div>
          </div>
          <div className="flex items-center gap-12">
            <div className="text-right hidden md:block">
              <p className="text-sm font-bold text-slate-700">50 Slots</p>
              <p className="text-[10px] text-slate-400 font-bold uppercase">Mar 01, 2024</p>
            </div>
            <div className="w-24 text-center">
              <span className={`px-3 py-1 text-[10px] font-black rounded-full border uppercase tracking-tighter bg-emerald-100 text-emerald-700 border-emerald-200`}>
                Active
              </span>
            </div>
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button className="p-2 rounded-lg hover:bg-indigo-50 text-slate-400 hover:text-indigo-600">
                <Edit2 size={16} />
              </button>
              <button className="p-2 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600">
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Records table with action buttons</div>
    </div>
  );

  if (step === 3) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="text-center text-gray-500 text-sm mb-4">Click "Add New" to create a new staff member or tenant</div>

      {/* Modal shown inline within the demo */}
      <div className="border-2 border-dashed border-indigo-200 rounded-2xl p-4 bg-indigo-50/30">
        <div className="relative w-full max-w-4xl mx-auto bg-white rounded-3xl shadow-2xl flex flex-col max-h-[500px] overflow-hidden">
          <div className="px-8 py-6 border-b flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-black">Add New Staff Member</h2>
              <p className="text-zinc-500 text-sm">Create staff account with permissions</p>
            </div>
            <button className="text-3xl text-zinc-400 hover:text-zinc-600">✕</button>
          </div>
          <div className="flex-1 overflow-y-auto px-8 py-6 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Full Name</label>
                <input className="w-full h-12 pl-4 pr-4 border border-zinc-200 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm" placeholder="John Smith" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Email</label>
                <input className="w-full h-12 pl-4 pr-4 border border-zinc-200 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm" placeholder="john@hospital.com" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Phone</label>
                <input className="w-full h-12 pl-4 pr-4 border border-zinc-200 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm" placeholder="+1 234 567 8900" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Role</label>
                <select className="w-full h-12 pl-4 pr-4 border border-zinc-200 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm">
                  <option>Administrator</option>
                  <option>Staff</option>
                  <option>Security</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Add new staff/tenant modal</div>
    </div>
  );

  if (step === 4) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="text-center text-gray-500 text-sm mb-4">Click edit button on a record to modify it</div>

      {/* Modal shown inline within the demo */}
      <div className="border-2 border-dashed border-indigo-200 rounded-2xl p-4 bg-indigo-50/30">
        <div className="relative w-full max-w-4xl mx-auto bg-white rounded-3xl shadow-2xl flex flex-col max-h-[500px] overflow-hidden">
          <div className="px-8 py-6 border-b flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-black">Edit Staff Member</h2>
              <p className="text-zinc-500 text-sm">Update staff information and permissions</p>
            </div>
            <button className="text-3xl text-zinc-400 hover:text-zinc-600">✕</button>
          </div>
          <div className="flex-1 overflow-y-auto px-8 py-6 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Full Name</label>
                <input className="w-full h-12 pl-4 pr-4 border border-zinc-200 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm" defaultValue="John Smith" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Email</label>
                <input className="w-full h-12 pl-4 pr-4 border border-zinc-200 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm" defaultValue="john@hospital.com" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Phone</label>
                <input className="w-full h-12 pl-4 pr-4 border border-zinc-200 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm" defaultValue="+1 234 567 8900" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Role</label>
                <select className="w-full h-12 pl-4 pr-4 border border-zinc-200 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm" defaultValue="Administrator">
                  <option>Administrator</option>
                  <option>Staff</option>
                  <option>Security</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Edit staff/tenant modal</div>
    </div>
  );

  if (step === 5) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="text-center text-gray-500 text-sm mb-4">Click delete button on a record to remove it</div>

      {/* Modal shown inline within the demo */}
      <div className="border-2 border-dashed border-red-200 rounded-2xl p-4 bg-red-50/30 flex items-center justify-center min-h-[300px]">
        <div className="bg-white w-full max-w-md rounded-2xl p-8 text-center shadow-lg">
          <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle size={32} />
          </div>
          <h3 className="text-xl font-black text-slate-900 mb-2">Remove Staff Member?</h3>
          <p className="text-slate-500 text-sm mb-6">This will permanently remove John Smith from the system.</p>
          <div className="flex gap-3">
            <button className="flex-1 py-3 border border-slate-200 rounded-xl font-bold text-slate-700">Cancel</button>
            <button className="flex-1 py-3 bg-red-600 text-white rounded-xl font-bold">Remove</button>
          </div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Delete confirmation modal</div>
    </div>
  );

  return null;
};

const FinancialsDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-2xl border border-green-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-green-500 text-white rounded-xl">
              <DollarSign size={16} />
            </div>
            <span className="text-[10px] font-black text-green-600 uppercase tracking-widest">Revenue</span>
          </div>
          <div className="text-2xl font-black text-green-900 mb-1">$12,450</div>
          <div className="text-[10px] font-bold text-green-700 uppercase tracking-widest">This Month</div>
        </div>
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-2xl border border-blue-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-blue-500 text-white rounded-xl">
              <CreditCard size={16} />
            </div>
            <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Payments</span>
          </div>
          <div className="text-2xl font-black text-blue-900 mb-1">89</div>
          <div className="text-[10px] font-bold text-blue-700 uppercase tracking-widest">Processed</div>
        </div>
        <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-6 rounded-2xl border border-orange-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-orange-500 text-white rounded-xl">
              <FileText size={16} />
            </div>
            <span className="text-[10px] font-black text-orange-600 uppercase tracking-widest">Invoices</span>
          </div>
          <div className="text-2xl font-black text-orange-900 mb-1">23</div>
          <div className="text-[10px] font-bold text-orange-700 uppercase tracking-widest">Outstanding</div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Financial metrics overview</div>
    </div>
  );

  if (step === 1) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="flex bg-zinc-100 rounded-2xl p-1.5 gap-1.5 w-fit mb-4">
        {['Overview', 'Invoices'].map(f => (
          <button key={f} className={`px-6 py-2 text-xs font-black rounded-xl transition-all uppercase tracking-widest ${f === 'Overview' ? "bg-white shadow-md text-indigo-700 ring-1 ring-black/5" : "text-zinc-400 hover:text-zinc-600 hover:bg-white/50"}`}>
            {f}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-4 mb-4">
        <div className="relative w-full lg:w-72">
          <Search className="absolute left-3.5 top-3 text-zinc-400" size={18} />
          <input className="w-full h-11 pl-11 py-2 border border-zinc-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all bg-zinc-50/50" placeholder="Search..." />
        </div>
        <Button className="bg-slate-900 hover:bg-black gap-2 font-black uppercase tracking-widest px-8 h-11 rounded-2xl shadow-lg shadow-slate-200 transition-all active:scale-95 text-xs">
          <PlusCircle size={18} /> New Payment
        </Button>
        <Button className="bg-slate-900 hover:bg-black gap-2 font-black uppercase tracking-widest px-8 h-11 rounded-2xl shadow-lg shadow-slate-200 transition-all active:scale-95 text-xs">
          <FileText size={18} /> New Invoice
        </Button>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">View toggle and action buttons</div>
    </div>
  );

  if (step === 2) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="space-y-3">
        <div className="bg-white p-5 rounded-2xl border border-zinc-200 flex items-center justify-between hover:shadow-md transition-all group">
          <div className="flex items-center gap-4">
            <div className="bg-indigo-50 text-indigo-700 font-mono font-black px-4 py-2.5 rounded-xl border border-indigo-100 text-lg">
              INV-001
            </div>
            <div>
              <p className="font-bold text-slate-800">City Hospital</p>
              <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">March 2024</p>
            </div>
          </div>
          <div className="flex items-center gap-12">
            <div className="text-right hidden md:block">
              <p className="text-sm font-bold text-slate-700">$2,450.00</p>
              <p className="text-[10px] text-slate-400 font-bold uppercase">Due: Mar 31</p>
            </div>
            <div className="w-24 text-center">
              <span className={`px-3 py-1 text-[10px] font-black rounded-full border uppercase tracking-tighter bg-orange-100 text-orange-700 border-orange-200`}>
                Pending
              </span>
            </div>
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button className="p-2 rounded-lg hover:bg-indigo-50 text-slate-400 hover:text-indigo-600">
                <Edit2 size={16} />
              </button>
              <button className="p-2 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600">
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-zinc-200 flex items-center justify-between hover:shadow-md transition-all group">
          <div className="flex items-center gap-4">
            <div className="bg-indigo-50 text-indigo-700 font-mono font-black px-4 py-2.5 rounded-xl border border-indigo-100 text-lg">
              PAY-002
            </div>
            <div>
              <p className="font-bold text-slate-800">Medical Center</p>
              <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Payment Received</p>
            </div>
          </div>
          <div className="flex items-center gap-12">
            <div className="text-right hidden md:block">
              <p className="text-sm font-bold text-slate-700">$1,200.00</p>
              <p className="text-[10px] text-slate-400 font-bold uppercase">Mar 15, 2024</p>
            </div>
            <div className="w-24 text-center">
              <span className={`px-3 py-1 text-[10px] font-black rounded-full border uppercase tracking-tighter bg-emerald-100 text-emerald-700 border-emerald-200`}>
                Paid
              </span>
            </div>
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button className="p-2 rounded-lg hover:bg-indigo-50 text-slate-400 hover:text-indigo-600">
                <Edit2 size={16} />
              </button>
              <button className="p-2 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600">
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Financial records table</div>
    </div>
  );

  if (step === 3) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="text-center text-gray-500 text-sm mb-4">Click "New Invoice" to create a tenant invoice</div>

      {/* Modal shown inline within the demo */}
      <div className="border-2 border-dashed border-indigo-200 rounded-2xl p-4 bg-indigo-50/30">
        <div className="relative w-full max-w-4xl mx-auto bg-white rounded-3xl shadow-2xl flex flex-col max-h-[500px] overflow-hidden">
          <div className="px-8 py-6 border-b flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-black">Create New Invoice</h2>
              <p className="text-zinc-500 text-sm">Generate invoice for tenant</p>
            </div>
            <button className="text-3xl text-zinc-400 hover:text-zinc-600">✕</button>
          </div>
          <div className="flex-1 overflow-y-auto px-8 py-6 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Tenant</label>
                <select className="w-full h-12 pl-4 pr-4 border border-zinc-200 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm">
                  <option>City Hospital</option>
                  <option>Medical Center</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Amount</label>
                <input className="w-full h-12 pl-4 pr-4 border border-zinc-200 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm" placeholder="$2,450.00" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Period</label>
                <input className="w-full h-12 pl-4 pr-4 border border-zinc-200 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm" placeholder="March 2024" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Due Date</label>
                <input type="date" className="w-full h-12 pl-4 pr-4 border border-zinc-200 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm" />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">New invoice modal</div>
    </div>
  );

  if (step === 4) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="text-center text-gray-500 text-sm mb-4">Click "New Payment" to record a tenant payment</div>

      {/* Modal shown inline within the demo */}
      <div className="border-2 border-dashed border-green-200 rounded-2xl p-4 bg-green-50/30">
        <div className="relative w-full max-w-4xl mx-auto bg-white rounded-3xl shadow-2xl flex flex-col max-h-[500px] overflow-hidden">
          <div className="px-8 py-6 border-b flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-black">Record Payment</h2>
              <p className="text-zinc-500 text-sm">Process tenant payment</p>
            </div>
            <button className="text-3xl text-zinc-400 hover:text-zinc-600">✕</button>
          </div>
          <div className="flex-1 overflow-y-auto px-8 py-6 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Tenant</label>
                <select className="w-full h-12 pl-4 pr-4 border border-zinc-200 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm">
                  <option>City Hospital</option>
                  <option>Medical Center</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Amount</label>
                <input className="w-full h-12 pl-4 pr-4 border border-zinc-200 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm" placeholder="$1,200.00" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Payment Method</label>
                <select className="w-full h-12 pl-4 pr-4 border border-zinc-200 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm">
                  <option>Cash</option>
                  <option>Bank Transfer</option>
                  <option>Credit Card</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Reference</label>
                <input className="w-full h-12 pl-4 pr-4 border border-zinc-200 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm" placeholder="Payment reference" />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">New payment modal</div>
    </div>
  );

  return null;
};

const RatesDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-white p-2 rounded-3xl shadow-sm border border-slate-200">
      {/* Rates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
        {[
          { vehicle_type: 'Car', base_rate: 50, hourly_rate: 40, overnight_rate: null, color: 'emerald' },
          { vehicle_type: 'Motorcycle', base_rate: 30, hourly_rate: 20, overnight_rate: null, color: 'blue' },
          { vehicle_type: 'Van', base_rate: 80, hourly_rate: 60, overnight_rate: 200, color: 'purple' },
          { vehicle_type: 'Truck', base_rate: 100, hourly_rate: 80, overnight_rate: 300, color: 'rose' }
        ].map((rate, index) => {
          const Icon = rate.vehicle_type === 'Motorcycle' ? Bike : rate.vehicle_type === 'Van' ? Truck : rate.vehicle_type === 'Truck' ? Truck : Car;
          const gradientColor = `from-${rate.color}-500 to-${rate.color}-600`;
          const borderColor = `border-${rate.color}-500`;

          return (
            <div
              key={rate.vehicle_type}
              className={`group relative bg-white rounded-3xl shadow-lg transition-all duration-300 overflow-hidden border-2 ${borderColor}`}
            >
              {/* Gradient Header Bar */}
              <div className={`absolute top-0 left-0 right-0 h-2 bg-gradient-to-r ${gradientColor}`}></div>

              {/* Decorative Corner */}
              <div className={`absolute top-0 right-0 w-40 h-40 bg-gradient-to-bl ${gradientColor} opacity-5 rounded-bl-full`}></div>

              <div className="relative p-3">
                <div className="relative p-3">
                  <div className="flex items-center gap-4 mb-6">
                    <div className={`w-16 h-16 bg-gradient-to-br ${gradientColor} rounded-2xl flex items-center justify-center shadow-lg`}>
                      <Icon size={20} className="text-white" strokeWidth={2} />
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-gray-900 tracking-tight">
                        {rate.vehicle_type}
                      </h3>
                      <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                        Vehicle Type
                      </p>
                    </div>
                  </div>

                  {/* RATES */}
                  <div className="space-y-5">
                    <div className="bg-gradient-to-br from-gray-50 to-white rounded-2xl p-1 border-2 border-gray-100">
                      <div className="flex items-baseline justify-between mb-2">
                        <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                          Base Rate
                        </span>
                        <span className="text-xs font-medium text-gray-400">
                          max. 4 hours
                        </span>
                      </div>
                      <p className="text-xl font-black text-gray-900">
                        ₱{rate.base_rate}
                      </p>
                    </div>

                    {/* Extended + Overnight */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-gradient-to-br from-blue-50 to-white rounded-xl p-1 border border-blue-100">
                        <span className="text-xs font-bold text-blue-600 uppercase tracking-wider block mb-2">
                          Extended
                        </span>
                        <p className="text-sm font-black text-gray-900">
                          ₱{rate.hourly_rate}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">per hour</p>
                      </div>

                      <div className="bg-gradient-to-br from-purple-50 to-white rounded-xl p-1 border border-purple-100">
                        <span className="text-xs font-bold text-purple-600 uppercase tracking-wider block mb-2">
                          Overnight
                        </span>
                        <p className="text-sm font-black text-gray-900">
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
      <div className="text-center text-gray-500 text-sm mt-4">Vehicle rates display with base, extended, and overnight pricing</div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-white p-2 rounded-3xl shadow-sm border border-slate-200">
      {/* Important Information */}
      <div className="bg-white rounded-3xl shadow-xl border-2 border-gray-100 p-8 mb-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-primary/5 to-transparent rounded-bl-full"></div>

        <div className="relative">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl flex items-center justify-center shadow-lg">
              <Info size={30} className="text-white" strokeWidth={2} />
            </div>
            <div>
              <h2 className="text-2xl font-black text-gray-900 tracking-tight">Important Information</h2>
              <p className="text-base text-gray-500">Please read carefully before parking</p>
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
                <div key={idx} className="flex items-start gap-3 p-4 bg-gradient-to-br from-gray-50 to-white rounded-xl border border-gray-100">
                  <div className={`w-12 h-12 bg-gradient-to-br ${item.color} rounded-xl flex items-center justify-center flex-shrink-0`}>
                    <IconComponent size={24} className="text-white" />
                  </div>
                  <div className="text-base text-gray-700 font-medium leading-relaxed">
                    {item.text}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Important parking information and rules</div>
    </div>
  );
  return null;
};

const HistoryDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-white p-3 rounded-3xl shadow-sm border border-slate-200">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 p-3 rounded-2xl border border-emerald-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-emerald-500 text-white rounded-xl">
              <DollarSign size={20} />
            </div>
            <span className="text-sm font-black text-emerald-600 uppercase tracking-widest">Revenue</span>
          </div>
          <div className="text-xl font-black text-emerald-900 mb-1">₱12,450</div>
          <div className="text-xs font-bold text-emerald-700 uppercase tracking-widest">This Month</div>
        </div>

        <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-3 rounded-2xl border border-blue-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-blue-500 text-white rounded-xl">
              <TrendingUp size={20} />
            </div>
            <span className="text-sm font-black text-blue-600 uppercase tracking-widest">Avg Fee</span>
          </div>
          <div className="text-xl font-black text-blue-900 mb-1">₱85</div>
          <div className="text-xs font-bold text-blue-700 uppercase tracking-widest">Per Vehicle</div>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-3 rounded-2xl border border-purple-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-purple-500 text-white rounded-xl">
              <Car size={20} />
            </div>
            <span className="text-xs font-black text-purple-600 uppercase tracking-widest">Sessions</span>
          </div>
          <div className="text-xl font-black text-purple-900 mb-1">1,247</div>
          <div className="text-xs font-bold text-purple-700 uppercase tracking-widest">Total Visits</div>
        </div>

        <div className="bg-gradient-to-br from-amber-50 to-amber-100 p-3 rounded-2xl border border-amber-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-amber-500 text-white rounded-xl">
              <Clock size={20} />
            </div>
            <span className="text-sm font-black text-amber-600 uppercase tracking-widest">Avg Stay</span>
          </div>
          <div className="text-xl font-black text-amber-900 mb-1">2.5h</div>
          <div className="text-xs font-bold text-amber-700 uppercase tracking-widest">Duration</div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Key performance metrics and statistics</div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      {/* Search and Filters */}
      <div className="flex flex-col lg:flex-row gap-4 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            className="w-full h-12 pl-11 pr-4 border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-gray-50/50 font-medium"
            placeholder="Search by plate number..."
          />
        </div>

        <select className="h-12 px-4 border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-gray-50/50 font-medium min-w-[140px]">
          <option>All Types</option>
          <option>Car</option>
          <option>Motorcycle</option>
          <option>Van</option>
          <option>Truck</option>
        </select>

        <select className="h-12 px-4 border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-gray-50/50 font-medium min-w-[140px]">
          <option>All Time</option>
          <option>This Month</option>
          <option>Last Month</option>
          <option>Last 3 Months</option>
        </select>

        <Button className="h-12 px-6 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold gap-2 whitespace-nowrap">
          <Download size={20} />
          Export CSV
        </Button>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Search bar, vehicle type filter, time period filter, and export button</div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      {/* Status Tabs */}
      <div className="flex bg-gray-100 rounded-2xl p-1.5 mb-6 w-fit">
        <button className="px-6 py-2 text-xs font-black rounded-xl transition-all uppercase tracking-widest bg-white shadow-md text-blue-700 ring-1 ring-black/5">
          All
        </button>
        <button className="px-6 py-2 text-xs font-black rounded-xl transition-all uppercase tracking-widest text-gray-400 hover:text-gray-600 hover:bg-white/50">
          Parked
        </button>
        <button className="px-6 py-2 text-xs font-black rounded-xl transition-all uppercase tracking-widest text-gray-400 hover:text-gray-600 hover:bg-white/50">
          Completed
        </button>
      </div>

      {/* Records Table */}
      <div className="space-y-3">
        {[
          { plate: 'ABC-1234', vehicle_type: 'Car', entry_time: 'Mar 15, 2024 2:00 PM', exit_time: 'Mar 15, 2024 4:30 PM', duration: '2h 30m', fee: '₱130', status: 'Completed', slot: 'A-01' },
          { plate: 'XYZ-5678', vehicle_type: 'Motorcycle', entry_time: 'Mar 15, 2024 1:15 PM', exit_time: null, duration: '3h 45m', fee: '₱75', status: 'Parked', slot: 'B-03' },
          { plate: 'DEF-9012', vehicle_type: 'Van', entry_time: 'Mar 14, 2024 9:00 AM', exit_time: 'Mar 14, 2024 6:00 PM', duration: '9h', fee: '₱280', status: 'Completed', slot: 'C-02' }
        ].map((record, i) => (
          <div key={i} className="bg-white p-2 rounded-2xl border border-gray-200 flex items-center justify-between hover:shadow-md transition-all group">
            <div className="flex items-center gap-4">
              <div className="bg-blue-50 text-blue-700 font-mono font-black px-4 py-2.5 rounded-xl border border-blue-100 text-xl">
                {record.plate}
              </div>
              <div>
                <p className="font-bold text-gray-800 flex items-center gap-2 text-xs pr-2">
                  {record.vehicle_type === 'Motorcycle' ? <Motorbike size={20} /> : <Car size={20} />}
                  {record.vehicle_type}
                </p>
                <p className="text-sm text-gray-400 font-black uppercase tracking-widest">
                  Slot {record.slot}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-8">
              <div className="text-xs hidden md:block">
                <p className="text-sm font-bold text-gray-700">{record.entry_time}</p>
                <p className="text-sm text-gray-400 font-bold uppercase">Entry</p>
              </div>
              <div className="text-right w-20">
                <p className="text-sm font-black text-blue-600">{record.duration}</p>
                <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">Duration</p>
              </div>
              <div className="text-right w-20">
                <p className="text-sm font-black text-emerald-600">{record.fee}</p>
                <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">Fee</p>
              </div>
              <div className="w-24 text-center">
                <span className={`px-1 py-1 text-xs font-black rounded-full border uppercase tracking-tighter ${
                  record.status === 'Completed' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
                  record.status === 'Parked' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                  'bg-gray-100 text-gray-700 border-gray-200'
                }`}>
                  {record.status}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Status filtering tabs and parking history records</div>
    </div>
  );
  return null;
};

const ReportsDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      {/* Date Range Filters */}
      <div className="flex flex-col gap-6 mb-6">
        <div>
          <label className="text-sm font-bold tracking-widest text-gray-400 uppercase mb-4 block">Quick Filters</label>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {[
              { label: 'Last 7 days', value: 'last7' },
              { label: 'This Month', value: 'thisMonth' },
              { label: 'Last Month', value: 'lastMonth' },
              { label: 'This Year', value: 'thisYear' },
              { label: 'Last Year', value: 'lastYear' }
            ].map((filter) => (
              <button key={filter.value} className="px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-base font-bold hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition-all">
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-sm font-bold tracking-widest text-gray-400 uppercase mb-4 block">Custom Date Range</label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-sm font-bold text-gray-500 mb-2 block">Start Date</label>
              <input
                type="date"
                className="w-full h-12 px-4 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-gray-50/50 font-medium"
              />
            </div>
            <div>
              <label className="text-sm font-bold text-gray-500 mb-2 block">End Date</label>
              <input
                type="date"
                className="w-full h-12 px-4 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-gray-50/50 font-medium"
              />
            </div>
            <div className="flex items-end">
              <Button className="w-full h-12 bg-gray-600 hover:bg-gray-700 text-white rounded-xl font-bold">
                Reset
              </Button>
            </div>
          </div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Date filtering buttons and custom date range selector with reset</div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-white p-3 rounded-3xl shadow-sm border border-slate-200">
      {/* Key Metrics KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 p-3 rounded-2xl border border-emerald-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-emerald-500 text-white rounded-xl">
              <DollarSign size={20} />
            </div>
            <span className="text-xs font-black text-emerald-600 uppercase tracking-widest">Revenue</span>
          </div>
          <div className="text-xl font-black text-emerald-900 mb-1">₱12,450</div>
          <div className="text-xs font-bold text-emerald-700 uppercase tracking-widest">Total Revenue</div>
        </div>

        <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-3 rounded-2xl border border-blue-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-blue-500 text-white rounded-xl">
              <TrendingUp size={20} />
            </div>
            <span className="text-sm font-black text-blue-600 uppercase tracking-widest">Avg Revenue</span>
          </div>
          <div className="text-xl font-black text-blue-900 mb-1">₱85</div>
          <div className="text-xs font-bold text-blue-700 uppercase tracking-widest">Per Vehicle</div>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-3 rounded-2xl border border-purple-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-purple-500 text-white rounded-xl">
              <Car size={20} />
            </div>
            <span className="text-xs font-black text-purple-600 uppercase tracking-widest">Sessions</span>
          </div>
          <div className="text-xl font-black text-purple-900 mb-1">1,247</div>
          <div className="text-xs font-bold text-purple-700 uppercase tracking-widest">Total Visits</div>
        </div>

        <div className="bg-gradient-to-br from-amber-50 to-amber-100 p-3 rounded-2xl border border-amber-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-amber-500 text-white rounded-xl">
              <Clock size={20} />
            </div>
            <span className="text-sm font-black text-amber-600 uppercase tracking-widest">Avg Duration</span>
          </div>
          <div className="text-xl font-black text-amber-900 mb-1">147m</div>
          <div className="text-xs font-bold text-amber-700 uppercase tracking-widest">Stay Time</div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Key performance metrics and KPI cards</div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      {/* Tab Navigation */}
      <div className="flex bg-gray-100 rounded-2xl p-1.5 mb-6 w-fit">
        <button className="px-6 py-2 text-xs font-black rounded-xl transition-all uppercase tracking-widest text-gray-400 hover:text-gray-600 hover:bg-white/50">
          Revenue
        </button>
        <button className="px-6 py-2 text-xs font-black rounded-xl transition-all uppercase tracking-widest bg-white shadow-md text-emerald-700 ring-1 ring-black/5">
          Revenue
        </button>
        <button className="px-6 py-2 text-xs font-black rounded-xl transition-all uppercase tracking-widest text-gray-400 hover:text-gray-600 hover:bg-white/50">
          Peak Hours
        </button>
        <button className="px-6 py-2 text-xs font-black rounded-xl transition-all uppercase tracking-widest text-gray-400 hover:text-gray-600 hover:bg-white/50">
          Payment Methods
        </button>
      </div>

      {/* Revenue Chart */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <div className="text-center mb-6">
          <h3 className="text-xl font-black text-gray-900 mb-2">Revenue Overview</h3>
          <p className="text-xs text-gray-500">Daily parking revenue trend and totals</p>
        </div>

        <div className="h-64 mb-6 px-2">
          <div className="h-full flex items-end justify-between gap-3">
            {[
              { day: 'Mon', value: 62 },
              { day: 'Tue', value: 74 },
              { day: 'Wed', value: 68 },
              { day: 'Thu', value: 81 },
              { day: 'Fri', value: 92 },
              { day: 'Sat', value: 88 },
              { day: 'Sun', value: 70 }
            ].map((point) => (
              <div key={point.day} className="flex-1 flex flex-col items-center justify-end gap-2">
                <div
                  className="w-full rounded-t-xl bg-gradient-to-t from-emerald-500 to-emerald-300 shadow-sm"
                  style={{ height: `${point.value}%` }}
                ></div>
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">{point.day}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <div className="text-xs font-black text-emerald-600 uppercase tracking-widest mb-1">Total Revenue</div>
            <div className="text-2xl font-black text-emerald-900">P 12,450</div>
          </div>
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
            <div className="text-xs font-black text-blue-600 uppercase tracking-widest mb-1">Average Daily</div>
            <div className="text-2xl font-black text-blue-900">P 1,779</div>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <div className="text-xs font-black text-amber-600 uppercase tracking-widest mb-1">Highest Day</div>
            <div className="text-2xl font-black text-amber-900">Fri - P 2,110</div>
          </div>
        </div>
      </div>
      <div className="text-center text-gray-500 text-sm mt-4">Revenue tab with bar chart and KPI summary cards</div>
    </div>
  );
  return null;
};

const TroubleshootingDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex flex-col items-center justify-center min-h-[300px]">
       <div className="bg-slate-100 p-4 rounded-xl flex items-center gap-3 font-mono text-sm border border-slate-200 w-full">
         <span className="text-slate-600 font-semibold select-all break-all text-center w-full">chrome://flags/#unsafely-treat-insecure-origin-as-secure</span>
       </div>
       <div className="text-center text-gray-500 text-sm mt-6">Highlight and copy this exact URL into a new Chrome tab.</div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex flex-col justify-center min-h-[300px]">
       <div className="border border-yellow-400 bg-yellow-50 p-6 rounded-2xl mb-4 shadow-sm">
         <h4 className="font-bold text-slate-800 mb-2 text-lg">Insecure origins treated as secure</h4>
         <p className="text-sm text-slate-500 mb-4 leading-relaxed">Treat given (insecure) origins as secure origins. Multiple origins can be supplied as a comma-separated list...</p>
         <input type="text" className="w-full p-3 border border-slate-300 rounded-lg bg-white text-base font-mono shadow-inner outline-none focus:ring-2 focus:ring-blue-500" defaultValue="http://100.111.208.31:5176" />
       </div>
       <div className="text-center text-gray-500 text-sm">Enter the local IP address and port of your application here.</div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex flex-col justify-center min-h-[300px]">
       <div className="border border-yellow-400 bg-yellow-50 p-6 rounded-2xl mb-4 shadow-sm flex justify-between items-start gap-4">
         <div className="flex-1">
           <h4 className="font-bold text-slate-800 mb-1 text-lg">Insecure origins treated as secure</h4>
           <input type="text" className="w-full p-3 border border-slate-300 rounded-lg bg-white text-base font-mono shadow-inner text-slate-400 mt-2" defaultValue="http://100.111.208.31:5176" disabled />
         </div>
         <select className="p-3 border-2 border-blue-600 bg-blue-600 text-white rounded-lg font-bold text-base shadow-md cursor-pointer outline-none w-32">
           <option>Enabled</option>
         </select>
       </div>
       <div className="text-center text-gray-500 text-sm">Change the dropdown menu from "Disabled" to "Enabled".</div>
    </div>
  );
  if (step === 3) return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex flex-col items-center justify-center min-h-[300px]">
       <div className="w-full bg-blue-50/50 p-6 rounded-2xl flex flex-col sm:flex-row justify-between items-center border border-blue-100 gap-4">
         <span className="text-base text-slate-700 font-medium">Your changes will take effect the next time you relaunch Chrome.</span>
         <button className="bg-blue-600 text-white px-8 py-3 rounded-full font-bold hover:bg-blue-700 shadow-md transition-all active:scale-95 whitespace-nowrap">Relaunch</button>
       </div>
       <div className="text-center text-gray-500 text-sm mt-6">Click the Relaunch button to apply changes and allow camera access.</div>
    </div>
  );
  return null;
}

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
      { title: 'Step 1', instruction: 'Select 2+ parked vehicles pending checkout.' },
      { title: 'Step 2', instruction: 'Use filters: All Parked, Over 4 Hrs, Overnight.' },
      { title: 'Step 3', instruction: 'Show fee breakdown, choose payment mode and press Process Payment.' },
      { title: 'Step 4', instruction: 'Approval modal appears for payment confirmation.' },
      { title: 'Step 5', instruction: 'Show payment cleared success modal with Close button.' },
    ],
  },
  {
    key: 'booking',
    title: 'Booking',
    description: 'Create and manage parking reservations.',
    steps: [
      { title: 'Step 1', instruction: 'View booking records with filters (All, Active, Completed, Cancelled) and search by plate.' },
      { title: 'Step 2', instruction: 'Click "New Booking" to open the booking modal and enter vehicle information.' },
      { title: 'Step 3', instruction: 'Select parking bay from the interactive map grid.' },
      { title: 'Step 4', instruction: 'Edit existing reservations using the edit button on each record.' },
      { title: 'Step 5', instruction: 'Cancel reservations using the delete button with confirmation modal.' },
    ],
  },
  {
    key: 'validations',
    title: 'Validations',
    description: 'Apply discounts and waivers to parking sessions.',
    steps: [
      { title: 'Step 1', instruction: 'Lookup active session by entering plate number.' },
      { title: 'Step 2', instruction: 'Select validation option (full waiver or discount).' },
      { title: 'Step 3', instruction: 'Add reason and apply validation.' },
      { title: 'Step 4', instruction: 'Show success status and confirm completion.' },
    ],
  },
  {
    key: 'staff-tenants',
    title: 'Staff & Tenants',
    description: 'Manage tenant contracts and staff permissions.',
    steps: [
      { title: 'Step 1', instruction: 'View key metrics showing total staff, tenants, and active contracts.' },
      { title: 'Step 2', instruction: 'Use filtering tabs (Staff/Tenants/Contracts) and search bar with "Add New" button.' },
      { title: 'Step 3', instruction: 'Browse records table with ID, name, organization, status, and action buttons.' },
      { title: 'Step 4', instruction: 'Click "Add New" to open modal for creating new staff member or tenant.' },
      { title: 'Step 5', instruction: 'Edit existing records using the edit button on each row.' },
      { title: 'Step 6', instruction: 'Remove records using the delete button with confirmation modal.' },
    ],
  },
  {
    key: 'financials',
    title: 'Financials',
    description: 'Generate invoices and track tenant payments.',
    steps: [
      { title: 'Step 1', instruction: 'View financial metrics showing revenue, payments, and outstanding invoices.' },
      { title: 'Step 2', instruction: 'Use view toggle (Overview/Invoices) and search with "New Payment" and "New Invoice" buttons.' },
      { title: 'Step 3', instruction: 'Browse financial records table with ID, tenant, amount, status, and action buttons.' },
      { title: 'Step 4', instruction: 'Click "New Invoice" to open modal for creating tenant invoices.' },
      { title: 'Step 5', instruction: 'Click "New Payment" to open modal for recording tenant payments.' },
    ],
  },
  {
    key: 'rates',
    title: 'Rates',
    description: 'Configure parking rates and pricing rules.',
    steps: [
      { title: 'Step 1', instruction: 'View current rates for different vehicle types with base, extended, and overnight pricing.' },
      { title: 'Step 2', instruction: 'Review important information and parking rules.' },
    ],
  },
  {
    key: 'history',
    title: 'History',
    description: 'View complete parking session history.',
    steps: [
      { title: 'Step 1', instruction: 'View key performance metrics and statistics.' },
      { title: 'Step 2', instruction: 'Use search bar, vehicle type filter, time period filter, and export CSV button.' },
      { title: 'Step 3', instruction: 'Filter by status tabs and view detailed parking history records.' },
    ],
  },
  {
    key: 'reports',
    title: 'Reports',
    description: 'Generate comprehensive parking reports.',
    steps: [
      { title: 'Step 1', instruction: 'Select time period using quick filters or custom date range with reset button.' },
      { title: 'Step 2', instruction: 'View key performance metrics and KPI cards.' },
      { title: 'Step 3', instruction: 'Select vehicle types tab to view circular distribution chart.' },
    ],
  },
  {
    key: 'troubleshooting',
    title: 'Troubleshooting',
    description: 'Fix common issues including camera access on local network or Virtual Machines.',
    steps: [
      { title: 'Step 1: Open Chrome Flags', instruction: 'If the camera is not working on a VM, copy and paste this exact URL into your Chrome browser: chrome://flags/#unsafely-treat-insecure-origin-as-secure' },
      { title: 'Step 2: Add IP Address', instruction: 'In the text box under "Insecure origins treated as secure", enter your application\'s local IP address and port (e.g., http://100.111.208.31:5176).' },
      { title: 'Step 3: Enable Flag', instruction: 'Change the dropdown menu next to the text box from "Disabled" to "Enabled".' },
      { title: 'Step 4: Relaunch Chrome', instruction: 'Click the blue "Relaunch" button at the bottom of the screen to apply the changes and allow camera access.' },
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

  const openCardManual = (module: { title: string; steps: { title: string; instruction: string }[]; description: string }) => {
    setOpenManual({ title: `${module.title} Manual`, steps: module.steps, description: module.description });
    setCurrentStep(0);
  };

  const navigate = useNavigate();

  const closeModal = () => {
    setOpenManual(null);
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
      // Troubleshooting doesn't navigate to a specific functional route
    };

    if (openManual && mapping[key]) {
      navigate(mapping[key]);
      closeModal();
    }
  };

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

            {/* 👉 NEW: Troubleshooting Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 hover:shadow-lg transition-shadow flex flex-col h-full">
              <div className="flex-1">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-red-50 rounded-xl">
                      <Wrench className="w-8 h-8 text-red-600" />
                    </div>
                    <h2 className="text-2xl font-semibold text-gray-800">
                      Troubleshooting
                    </h2>
                  </div>
                  <Info className="w-5 h-5 text-gray-400" />
                </div>
                
                <p className="text-gray-600 text-base mb-8 leading-relaxed">
                  Fix common issues including enabling camera access on local networks or Virtual Machines (VMs).
                </p>
              </div>
              
              <div className="mt-auto">
                <button
                  onClick={() => openCardManual(moduleDefinitions.find(m => m.key === 'troubleshooting')!)}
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
                        
                        {/* 👉 NEW: Troubleshooting Demo rendering */}
                        {openManual.title.includes('Troubleshooting') && <TroubleshootingDemo step={currentStep} />}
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
                  {/* Hide Go to Module button for Troubleshooting since it's an external Chrome fix */}
                  {!openManual.title.includes('Troubleshooting') && (
                    <button
                      onClick={() => goToModule(moduleDefinitions.find((m) => `${m.title} Manual` === openManual?.title)?.key || '')}
                      className="px-4 py-2 rounded-xl border border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors flex items-center gap-2"
                    >
                      <ExternalLink size={16} />
                      Go to Module
                    </button>
                  )}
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