import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

// --- Types ---
export type VehicleType = 'Motorcycle' | 'Car' | 'Van' | 'Truck';



export interface Slot {
  id: string;
  zone: string;
  level: number;
  number: string;
  status: 'available' | 'occupied' | 'reserved' | 'maintenance';
  vehicleType: VehicleType | string;
}

export interface Zone {
  id: string;
  name: string;
  vehicleType: VehicleType | string;
  rows: number;
  cols: number;
}

export interface Reservation {
  id: string;
  name: string;
  plateNumber: string;
  vehicleType: VehicleType;
  brand: string;
  model: string;
  color: string;
  schedule: string;
  slotId: string;
}

export interface ParkedVehicle {
  id: string;
  plateNumber: string;
  vehicleType: VehicleType | string;
  brand: string;
  model: string;
  color: string;
  slot: string;
  zone: string;
  entryTime: string;
  duration: string;
  fee: number;
  isExtended: boolean;
}

export interface HistoryEntry {
  id: string;
  dateTime: string;
  plateNumber: string;
  vehicleType: string;
  slot: string;
  duration: string;
  fee: number;
  paymentMethod: string;
  status: string;
}

interface ParkingContextType {
  reservations: Reservation[];
  addReservation: (data: Reservation) => void;
  slots: Slot[];
  zones: Zone[];
  parkedVehicles: ParkedVehicle[];
  history: HistoryEntry[];
  checkIn: (vehicleInfo: any, selectedSlot: string, remarks: string) => void;
  checkOut: (vehicleId: string, paymentMethod: string) => void;

  createZone: (zone: string, vehicleType: VehicleType, rows: number, cols: number, level: number, zoneName?: string) => void;
  updateZone: (zone: string, vehicleType: VehicleType, rows: number, cols: number, level: number) => void;
  updateSlotStatus: (slotId: string, status: Slot['status']) => void;
}

// --- Initial Mock Data ---
const generateMockSlots = (): Slot[] => {
  const mockSlots: Slot[] = [];
  for (let i = 1; i <= 20; i++) {
    mockSlots.push({
      id: `A1-${i.toString().padStart(2, '0')}`,
      zone: 'A', level: 1, number: i.toString().padStart(2, '0'),
      status: 'available', vehicleType: 'Motorcycle',
    });
  }
  for (let i = 1; i <= 20; i++) {
    mockSlots.push({
      id: `B1-${i.toString().padStart(2, '0')}`,
      zone: 'B', level: 1, number: i.toString().padStart(2, '0'),
      status: 'available', vehicleType: 'Car',
    });
  }
  for (let i = 1; i <= 15; i++) {
    mockSlots.push({
      id: `C1-${i.toString().padStart(2, '0')}`,
      zone: 'C', level: 1, number: i.toString().padStart(2, '0'),
      status: 'available', vehicleType: 'Car', // Treating Vans under car slots for simplicity or adjust as needed
    });
  }
  for (let i = 1; i <= 15; i++) {
    mockSlots.push({
      id: `D1-${i.toString().padStart(2, '0')}`,
      zone: 'D', level: 1, number: i.toString().padStart(2, '0'),
      status: 'available', vehicleType: 'Truck',
    });
  }
  return mockSlots;
};

const initialVehicles: ParkedVehicle[] = [
  {
    id: '1', plateNumber: 'XYZ 5678', vehicleType: 'Motorcycle',
    brand: 'Honda', model: 'Wave', color: 'Red', slot: 'A1-05', zone: 'A',
    entryTime: new Date(Date.now() - 49 * 60000).toISOString(),
    duration: '49 mins', fee: 20.0, isExtended: false,
  },
  {
    id: '2', plateNumber: 'DEF 9012', vehicleType: 'Car',
    brand: 'Nissan', model: 'Urvan', color: 'White', slot: 'B1-05', zone: 'B',
    entryTime: new Date(Date.now() - 5 * 60 * 60000).toISOString(),
    duration: '5 hrs 4 mins', fee: 175.0, isExtended: true,
  },
];

const initialHistory: HistoryEntry[] = [
  {
    id: 'h1', dateTime: new Date(Date.now() - 86400000).toISOString(),
    plateNumber: 'ABC 1234', vehicleType: 'Car', slot: 'B1-01',
    duration: '2 hrs 4 mins', fee: 80.0, paymentMethod: 'Cash', status: 'Completed',
  }
];



// --- Context Provider ---
const ParkingContext = createContext<ParkingContextType | undefined>(undefined);

export const ParkingProvider = ({ children }: { children: ReactNode }) => {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const addReservation = (data: Reservation) => {
    setReservations(prev => [...prev, data]);
  };
  const createZone = (
    zone: string,
    vehicleType: VehicleType,
    rows: number,
    cols: number,
    level: number,
    zoneName?: string
  ) => {
    const newSlots: Slot[] = [];

    for (let r = 1; r <= rows; r++) {
      for (let c = 1; c <= cols; c++) {
        const index = (r - 1) * cols + c;
        const codeNumber = String(index).padStart(2, '0');
        newSlots.push({
          id: `${zone}${level}-${codeNumber}`,
          zone,
          level,
          number: `${r}-${c}`,
          status: 'available',
          vehicleType,
        });
      }
    }

    setSlots(prev => [...prev, ...newSlots]);
    setZones(prev => [...prev, { id: zone, name: zoneName || `Zone ${zone}`, vehicleType, rows, cols }]);

    // Persist zone to DB: parkinglot (zone) + parkingspace (slots)
    fetch('/api/parking-spaces/zone', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        zone,
        zoneName: zoneName || `Zone ${zone}`,
        rows,
        cols,
        level,
        clinic_id: null, // set to your clinic_id if required
        space_type: 'General',
      }),
    })
      .then((res) => {
        if (!res.ok) return res.json().then((e) => { throw new Error(e.details || e.error || 'Failed'); });
      })
      .catch((err) => {
        console.error('Failed to persist zone to backend:', err);
      });
  };

  const updateSlotStatus = (slotId: string, status: Slot['status']) => {
    setSlots(prev =>
      prev.map(s =>
        s.id === slotId ? { ...s, status } : s
      )
    );
  };

  const updateZone = (
    zone: string,
    vehicleType: VehicleType,
    rows: number,
    cols: number,
    level: number
  ) => {
    // Remove old zone slots
    setSlots(prev => prev.filter(s => s.zone !== zone));

    // Recreate
    const updatedSlots: Slot[] = [];

    for (let r = 1; r <= rows; r++) {
      for (let c = 1; c <= cols; c++) {
        updatedSlots.push({
          id: `${zone}-${r}-${c}`,
          zone,
          level,
          number: `${r}-${c}`,
          status: 'available',
          vehicleType,
        });
      }
    }

    setSlots(prev => [...prev, ...updatedSlots]);
  };

  const [slots, setSlots] = useState<Slot[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);

  // Load parking lots and spaces from DB on mount so map persists after reload
  useEffect(() => {
    let cancelled = false;

    const mapDbStatus = (s: string): Slot['status'] => {
      const v = (s || '').toLowerCase();
      if (v === 'available') return 'available';
      if (v === 'occupied') return 'occupied';
      if (v === 'reserved') return 'reserved';
      if (v === 'maintenance') return 'maintenance';
      return 'available';
    };

    const parseSpaceCode = (code: string): { zone: string; level: number; number: string } => {
      const match = code && code.match(/^([A-Za-z]+)(\d+)-(.+)$/);
      if (match) return { zone: match[1].toUpperCase(), level: parseInt(match[2], 10), number: match[3] };
      return { zone: 'A', level: 1, number: code || '01' };
    };

    Promise.all([
      fetch('/api/parking-spaces/lots').then((r) => (r.ok ? r.json() : [])),
      fetch('/api/parking-spaces').then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([lots, spaces]: [any[], any[]]) => {
        if (cancelled || !Array.isArray(lots) || !Array.isArray(spaces)) return;

        const slotList: Slot[] = spaces.map((s: any) => {
          const { zone, level, number } = parseSpaceCode(s.space_code || '');
          return {
            id: s.space_code,
            zone,
            level,
            number,
            status: mapDbStatus(s.status),
            vehicleType: (s.space_type === 'Motorcycle' || s.space_type === 'Van' || s.space_type === 'Truck') ? s.space_type : 'Car',
          };
        });

        const spacesByLot = spaces.reduce((acc: Record<number, any[]>, s: any) => {
          const lid = s.lot_id;
          if (!acc[lid]) acc[lid] = [];
          acc[lid].push(s);
          return acc;
        }, {});

        const zoneList: Zone[] = lots.map((lot: any) => {
          const lotSpaces = spacesByLot[lot.lot_id] || [];
          const firstCode = lotSpaces[0]?.space_code || '';
          const { zone: zoneLetter } = parseSpaceCode(firstCode);
          const fromName = lot.name && lot.name.replace(/^Zone\s+/i, '').trim();
          const capacity = lot.capacity || lotSpaces.length || 1;
          const cols = 5;
          const rows = Math.max(1, Math.ceil(capacity / cols));
          return {
            id: fromName || zoneLetter || String(lot.lot_id),
            name: lot.name || `Zone ${fromName || zoneLetter || lot.lot_id}`,
            vehicleType: 'Car',
            rows,
            cols,
          };
        });

        setSlots(slotList);
        setZones(zoneList);
      })
      .catch((err) => console.error('Failed to load parking data:', err));

    return () => { cancelled = true; };
  }, []);

  const [parkedVehicles, setParkedVehicles] = useState<ParkedVehicle[]>(initialVehicles);
  const [history, setHistory] = useState<HistoryEntry[]>(initialHistory);

  const checkIn = (vehicleInfo: any, selectedSlot: string, remarks: string) => {
    const slotData = slots.find(s => s.id === selectedSlot);
    const newVehicle: ParkedVehicle = {
      ...vehicleInfo,
      id: Date.now().toString(),
      slot: selectedSlot,
      zone: slotData?.zone || 'A',
      entryTime: new Date().toISOString(),
      duration: 'Just now',
      fee: 0,
      isExtended: false,
    };

    setParkedVehicles(prev => [...prev, newVehicle]);
    setSlots(prev => prev.map(s => s.id === selectedSlot ? { ...s, status: 'occupied' } : s));
  };

  const checkOut = (vehicleId: string, paymentMethod: string) => {
    const vehicle = parkedVehicles.find(v => v.id === vehicleId);
    if (!vehicle) return;

    // Calculate a dummy fee if 0
    const finalFee = vehicle.fee > 0 ? vehicle.fee : 50.0;

    const historyEntry: HistoryEntry = {
      id: Date.now().toString(),
      dateTime: new Date().toISOString(),
      plateNumber: vehicle.plateNumber,
      vehicleType: vehicle.vehicleType,
      slot: vehicle.slot,
      duration: vehicle.duration,
      fee: finalFee,
      paymentMethod,
      status: 'Completed',
    };

    setHistory(prev => [historyEntry, ...prev]);
    setParkedVehicles(prev => prev.filter(v => v.id !== vehicleId));
    setSlots(prev => prev.map(s => s.id === vehicle.slot ? { ...s, status: 'available' } : s));
  };

  return (
    <ParkingContext.Provider
      value={{
        slots,
        zones,
        parkedVehicles,
        history,
        checkIn,
        checkOut,
        createZone,
        updateZone,
        updateSlotStatus,
        reservations,
        addReservation
      }}
    >
      {children}
    </ParkingContext.Provider>
  );
};

export const useParking = () => {
  const context = useContext(ParkingContext);
  if (!context) throw new Error('useParking must be used within a ParkingProvider');
  return context;
};