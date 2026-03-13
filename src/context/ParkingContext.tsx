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
  id: string;
  name: string;
  plateNumber: string;
  vehicleType: VehicleType;
  brand: string;
  model: string;
  color: string;
  schedule: string;
  slotId: string;
  // optional raw times (ISO) if needed elsewhere
  start?: string;
  end?: string;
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
    // <-- ADDED TOKEN AND HEADERS HERE -->
    const token = sessionStorage.getItem('token');
    const headers = { 'Authorization': `Bearer ${token}` };

    Promise.all([
      fetch('/api/parking-spaces/lots', { headers }).then((r) => (r.ok ? r.json() : [])), // <-- ATTACHED
      fetch('/api/parking-spaces', { headers }).then((r) => (r.ok ? r.json() : [])),      // <-- ATTACHED
    ])
      .then(([lots, spaces]: [any[], any[]]) => {
        if (!Array.isArray(lots) || !Array.isArray(spaces)) return;

        const lotsById: Record<number, any> = {};
        (lots || []).forEach((lot: any) => {
          if (lot && typeof lot.lot_id === 'number') lotsById[lot.lot_id] = lot;
        });

        const slotList: Slot[] = spaces.map((s: any) => {
          const { zone, level, number } = parseSpaceCode(s.space_code || '');
          const lotRow = lotsById[s.lot_id as number];
          const lotVehicleType = lotRow?.vehicle_type;
          const spaceVehicleType = s.space_type;
          const vehicleType: VehicleType | string =
            lotVehicleType && ['Motorcycle', 'Car', 'Van', 'Truck'].includes(lotVehicleType)
              ? lotVehicleType
              : (spaceVehicleType === 'Motorcycle' || spaceVehicleType === 'Van' || spaceVehicleType === 'Truck')
                ? spaceVehicleType
                : 'Car';
          return {
            id: s.space_code,
            zone,
            level,
            number,
            status: mapDbStatus(s.status),
            vehicleType,
          };
        });

        const spacesByLot = spaces.reduce((acc: Record<number, any[]>, s: any) => {
          const lid = s.lot_id;
          if (lid != null) {
            if (!acc[lid]) acc[lid] = [];
            acc[lid].push(s);
          }
          return acc;
        }, {});

        // Build a reliable map of zoneId -> lot row by looking at ALL spaces in each lot.
        // (Using only the first space can be wrong if ordering changes.)
        const lotByZoneId: Record<string, any> = {};
        for (const lid of Object.keys(spacesByLot)) {
          const lotIdNum = Number(lid);
          const lotRow = lots.find((l: any) => l.lot_id === lotIdNum);
          if (!lotRow) continue;

          const lotSpaces = spacesByLot[lotIdNum] || [];
          const zoneCounts = lotSpaces.reduce((acc: Record<string, number>, s: any) => {
            const { zone } = parseSpaceCode(s.space_code || '');
            if (zone) acc[zone] = (acc[zone] || 0) + 1;
            return acc;
          }, {});

          const topZone = Object.entries(zoneCounts).sort((a, b) => b[1] - a[1])[0]?.[0];
          if (topZone) lotByZoneId[topZone] = lotRow;
        }

        // Zone id must match slot.zone (from space_code). Build zone list from unique zone ids in slots.
        const zoneIds = [...new Set(slotList.map((s) => s.zone))].filter(Boolean);
        const zoneList: Zone[] = zoneIds.map((zoneId) => {
          const zoneSlots = slotList.filter((s) => s.zone === zoneId && s.level === 1);
          const count = zoneSlots.length;
          const lot: any = lotByZoneId[zoneId] || null;
          const cols = lot?.cols != null ? Number(lot.cols) : 5;
          const rows = lot?.rows != null ? Number(lot.rows) : Math.max(1, Math.ceil(count / cols));
          const vehicleType = (lot?.vehicle_type && ['Motorcycle', 'Car', 'Van', 'Truck'].includes(lot.vehicle_type))
            ? lot.vehicle_type
            : 'Car';
          return {
            id: zoneId,
            lotId: lot?.lot_id ?? -1,
            name: lot?.name || `Zone ${zoneId}`,
            vehicleType,
            rows,
            cols,
          };
        });

        setSlots(slotList);
        setZones(zoneList);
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