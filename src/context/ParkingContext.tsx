import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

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
  lotId: number;
  name: string;
  vehicleType: VehicleType | string;
  rows: number;
  cols: number;
}

export interface Reservation {
  id: string; // Internal frontend ID
  reservation_id?: number; // Backend DB ID
  name: string;
  plateNumber: string; // Used by frontend
  plate_number?: string; // Often returned by Postgres
  vehicleType: VehicleType;
  vehicle_type?: string; // Optional backend match
  brand: string;
  model: string;
  color: string;
  schedule: string;
  slotId: string; // Frontend mapping
  space_id?: number; // DB foreign key
  space_code?: string; // DB display code (e.g., C1-01)
  status: string; // CRITICAL: Added for 'Active'/'CheckedIn' checks
  start?: string;
  end?: string;
  start_at?: string; // CRITICAL: Added for the overlap math
  end_at?: string;   // CRITICAL: Added for the overlap math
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

  createZone: (zone: string, vehicleType: VehicleType, rows: number, cols: number, zoneName?: string) => void;
  updateZone: (zone: string, vehicleType: VehicleType, rows: number, cols: number, zoneName?: string, lotId?: number) => void;
  updateSlotStatus: (slotId: string, status: Slot['status']) => void;
  refreshParkingData: () => void;
}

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
    zoneName?: string
  ) => {
    const newSlots: Slot[] = [];

    for (let r = 1; r <= rows; r++) {
      for (let c = 1; c <= cols; c++) {
        const index = (r - 1) * cols + c;
        const codeNumber = String(index).padStart(2, '0');
        newSlots.push({
          // Slot code format: ZONE-NN (no level)
          id: `${zone}-${codeNumber}`,
          zone,
          level: 1,
          number: `${r}-${c}`,
          status: 'available',
          vehicleType,
        });
      }
    }

    setSlots(prev => [...prev, ...newSlots]);
    // Optimistic: add zone; backend response will be picked up by refreshParkingData()
    setZones(prev => [...prev, { id: zone, lotId: -1, name: zoneName || `Zone ${zone}`, vehicleType, rows, cols }]);

    // Persist zone to DB: parkinglot (zone) + parkingspace (slots)
    fetch('/api/parking-spaces/zone', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${sessionStorage.getItem('token')}` // <-- ADDED TOKEN
      },
      body: JSON.stringify({
        zone,
        zoneName: zoneName || `Zone ${zone}`,
        rows,
        cols,
        space_type: 'General',
        vehicle_type: vehicleType || 'Car',
      }),
    })
      .then((res) => {
        if (!res.ok) return res.json().then((e) => { throw new Error(e.details || e.error || 'Failed'); });
        return res.json();
      })
      .then((data) => {
        const lotId = data?.lot?.lot_id;
        if (lotId != null) {
          setZones((prev) => prev.map((z) => (z.id === zone ? { ...z, lotId } : z)));
        }
        loadParkingData();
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
    zoneName?: string,
    lotId?: number
  ) => {
    // Remove old zone slots
    setSlots(prev => prev.filter(s => s.zone !== zone));

    // Recreate
    const updatedSlots: Slot[] = [];

    for (let r = 1; r <= rows; r++) {
      for (let c = 1; c <= cols; c++) {
        const index = (r - 1) * cols + c;
        const codeNumber = String(index).padStart(2, '0');
        updatedSlots.push({
          id: `${zone}-${codeNumber}`,
          zone,
          level: 1,
          number: `${r}-${c}`,
          status: 'available',
          vehicleType,
        });
      }
    }

    setSlots(prev => [...prev, ...updatedSlots]);

    // Update zone display info immediately
    setZones(prev => prev.map((z) => (
      z.id === zone
        ? { ...z, name: zoneName ?? z.name, vehicleType, rows, cols }
        : z
    )));

    // Persist to DB when we know the lot id
    const effectiveLotId = (lotId != null ? lotId : zones.find((z) => z.id === zone)?.lotId);
    if (effectiveLotId == null || effectiveLotId === -1) {
      console.error('Cannot persist zone edit: missing lotId for zone', zone);
      loadParkingData();
      return;
    }
    if (effectiveLotId != null && effectiveLotId !== -1) {
      fetch(`/api/parking-spaces/zone/${effectiveLotId}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionStorage.getItem('token')}` // <-- ADDED TOKEN
        },
        body: JSON.stringify({
          zone,
          zoneName: zoneName ?? `Zone ${zone}`,
          rows,
          cols,
          space_type: 'General',
          vehicle_type: vehicleType || 'Car',
        }),
      })
        .then((res) => {
          if (!res.ok) return res.json().then((e) => { throw new Error(e.details || e.error || 'Failed'); });
          loadParkingData();
        })
        .catch((err) => console.error('Failed to persist zone update:', err));
    } else {
      // Fallback: re-sync from DB anyway (best-effort)
      loadParkingData();
    }
  };

  const [slots, setSlots] = useState<Slot[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);

  const mapDbStatus = (s: string): Slot['status'] => {
    const v = (s || '').toLowerCase();
    if (v === 'available') return 'available';
    if (v === 'occupied') return 'occupied';
    if (v === 'reserved') return 'reserved';
    if (v === 'maintenance') return 'maintenance';
    return 'available';
  };

  const parseSpaceCode = (code: string): { zone: string; level: number; number: string } => {
    // New: ZONE-NN (ZONE may include digits, e.g. M2-01)
    const matchNew = code && code.match(/^([A-Za-z0-9]+)-(.+)$/);
    if (matchNew) return { zone: matchNew[1].toUpperCase(), level: 1, number: matchNew[2] };
    // Old: ZONELEVEL-NN (ZONE letters only, e.g. ZONEA1-01)
    const matchOld = code && code.match(/^([A-Za-z]+)(\d+)-(.+)$/);
    if (matchOld) return { zone: matchOld[1].toUpperCase(), level: parseInt(matchOld[2], 10), number: matchOld[3] };
    return { zone: 'A', level: 1, number: code || '01' };
  };

  const loadParkingData = () => {
      const token = sessionStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };

      Promise.all([
        fetch('/api/parking-spaces/lots', { headers }).then((r) => (r.ok ? r.json() : [])),
        fetch('/api/parking-spaces', { headers }).then((r) => (r.ok ? r.json() : [])),
        fetch('/api/reservations', { headers }).then((r) => (r.ok ? r.json() : [])),
        // 1. New Active Sessions Fetch
        fetch('/api/parking/active-sessions', { headers }).then((r) => (r.ok ? r.json() : [])),
      ])
        .then(([lots, spaces, reservationsData, activeSessionsData]) => {
          if (!Array.isArray(lots) || !Array.isArray(spaces)) return;

          // --- YOUR ORIGINAL SLOTS LOGIC ---
          const lotsById: Record<number, any> = {};
          lots.forEach((lot) => { if (lot?.lot_id) lotsById[lot.lot_id] = lot; });

          const slotList: Slot[] = spaces.map((s: any) => {
            const { zone, level, number } = parseSpaceCode(s.space_code || '');
            const lotRow = lotsById[s.lot_id];
            const vehicleType = (lotRow?.vehicle_type || s.space_type || 'Car');
            return { id: s.space_code, zone, level, number, status: mapDbStatus(s.status), vehicleType };
          });

          // --- YOUR ORIGINAL ZONES LOGIC ---
          const spacesByLot = spaces.reduce((acc: any, s: any) => {
            if (s.lot_id) { acc[s.lot_id] = acc[s.lot_id] || []; acc[s.lot_id].push(s); }
            return acc;
          }, {});

          const lotByZoneId: Record<string, any> = {};
          Object.keys(spacesByLot).forEach(lid => {
            const lotRow = lots.find(l => l.lot_id === Number(lid));
            if (lotRow) {
              const counts = spacesByLot[lid].reduce((a: any, s: any) => {
                const { zone } = parseSpaceCode(s.space_code || '');
                if (zone) a[zone] = (a[zone] || 0) + 1;
                return a;
              }, {});
              const topZone = Object.entries(counts).sort((a: any, b: any) => b[1] - a[1])[0]?.[0];
              if (topZone) lotByZoneId[topZone] = lotRow;
            }
          });

          const zoneList: Zone[] = [...new Set(slotList.map(s => s.zone))].filter(Boolean).map(zoneId => {
            const lot = lotByZoneId[zoneId];
            return {
              id: zoneId,
              lotId: lot?.lot_id ?? -1,
              name: lot?.name || `Zone ${zoneId}`,
              vehicleType: lot?.vehicle_type || 'Car',
              rows: lot?.rows || 1,
              cols: lot?.cols || 5,
            };
          });

          // --- RESERVATIONS & SESSIONS LOGIC ---
          const fetchedReservations = Array.isArray(reservationsData) 
            ? reservationsData 
            : (reservationsData.reservations || []);

          const fetchedActiveSessions = Array.isArray(activeSessionsData) 
            ? activeSessionsData 
            : [];

          // --- SAFE STATE UPDATES ---
          setSlots(prev => JSON.stringify(prev) === JSON.stringify(slotList) ? prev : slotList);
          setZones(prev => JSON.stringify(prev) === JSON.stringify(zoneList) ? prev : zoneList);
          setReservations(prev => JSON.stringify(prev) === JSON.stringify(fetchedReservations) ? prev : fetchedReservations);
          setParkedVehicles(prev => JSON.stringify(prev) === JSON.stringify(fetchedActiveSessions) ? prev : fetchedActiveSessions);
        })
        .catch((err) => console.error('Failed to load parking data:', err));
    };

  // Load parking lots and spaces from DB on mount
  useEffect(() => {
    loadParkingData();
  }, []);

  const [parkedVehicles, setParkedVehicles] = useState<ParkedVehicle[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  const checkIn = (vehicleInfo: any, selectedSlot: string, remarks: string) => {
    const slotData = slots.find(s => s.id === selectedSlot);
    const newVehicle: ParkedVehicle = {
      ...vehicleInfo,
      id: Date.now().toString(),
      slot: selectedSlot,
      zone: slotData?.zone || 'A',
      entryTime: new Date().toLocaleString(),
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

    // if there is still an active reservation for this slot keep it reserved
    const hasRes = reservations.some(r => r.slotId === vehicle.slot);
    setSlots(prev => prev.map(s =>
      s.id === vehicle.slot
        ? { ...s, status: hasRes ? 'reserved' : 'available' }
        : s
    ));
    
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
        addReservation,
        refreshParkingData: loadParkingData,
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