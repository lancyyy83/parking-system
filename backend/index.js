const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// In-memory data store (replace with database in production)
let vehicles = [];
let slots = [];
let history = [];

// Initialize slots
const initializeSlots = () => {
  slots = [];
  
  // Zone A - Motorcycles (60 slots across 3 levels)
  for (let level = 1; level <= 3; level++) {
    for (let i = 1; i <= 20; i++) {
      slots.push({
        id: `A${level}-${i.toString().padStart(2, '0')}`,
        zone: 'A',
        level,
        number: i.toString().padStart(2, '0'),
        status: 'available',
        vehicleType: 'Motorcycle',
      });
    }
  }
  
  // Zone B - Cars (60 slots across 3 levels)
  for (let level = 1; level <= 3; level++) {
    for (let i = 1; i <= 20; i++) {
      slots.push({
        id: `B${level}-${i.toString().padStart(2, '0')}`,
        zone: 'B',
        level,
        number: i.toString().padStart(2, '0'),
        status: 'available',
        vehicleType: 'Car',
      });
    }
  }
  
  // Zone C - Cars & Vans (45 slots across 3 levels)
  for (let level = 1; level <= 3; level++) {
    for (let i = 1; i <= 15; i++) {
      slots.push({
        id: `C${level}-${i.toString().padStart(2, '0')}`,
        zone: 'C',
        level,
        number: i.toString().padStart(2, '0'),
        status: 'available',
        vehicleType: 'Car',
      });
    }
  }
  
  // Zone D - Vans & Trucks (45 slots across 3 levels)
  for (let level = 1; level <= 3; level++) {
    for (let i = 1; i <= 15; i++) {
      slots.push({
        id: `D${level}-${i.toString().padStart(2, '0')}`,
        zone: 'D',
        level,
        number: i.toString().padStart(2, '0'),
        status: 'available',
        vehicleType: 'Truck',
      });
    }
  }
};

// Initialize with some sample data
initializeSlots();

// Helper function to calculate parking fee
const calculateFee = (entryTime, vehicleType) => {
  const now = new Date();
  const entry = new Date(entryTime);
  const durationMinutes = Math.floor((now - entry) / 60000);
  
  const rates = {
    Motorcycle: { firstHour: 20, perHour: 20 },
    Car: { firstHour: 40, perHour: 40 },
    Van: { firstHour: 60, perHour: 60 },
    Truck: { firstHour: 80, perHour: 80 },
  };
  
  const rate = rates[vehicleType] || rates.Car;
  
  if (durationMinutes <= 60) {
    return rate.firstHour;
  }
  
  const hours = Math.ceil(durationMinutes / 60);
  return rate.firstHour + (hours - 1) * rate.perHour;
};

// Helper function to format duration
const formatDuration = (entryTime) => {
  const now = new Date();
  const entry = new Date(entryTime);
  const durationMinutes = Math.floor((now - entry) / 60000);
  
  if (durationMinutes < 60) {
    return `${durationMinutes} mins`;
  }
  
  const hours = Math.floor(durationMinutes / 60);
  const minutes = durationMinutes % 60;
  
  if (minutes === 0) {
    return `${hours} hr${hours > 1 ? 's' : ''}`;
  }
  
  return `${hours} hr${hours > 1 ? 's' : ''} ${minutes} min${minutes > 1 ? 's' : ''}`;
};

// Routes

// Dashboard
app.get('/api/dashboard', (req, res) => {
  const totalSpaces = 210;
  const occupied = vehicles.length;
  const available = totalSpaces - occupied;
  const occupancyRate = ((occupied / totalSpaces) * 100).toFixed(0);
  
  // Calculate revenue today
  const today = new Date().toDateString();
  const revenueToday = history
    .filter((h) => new Date(h.exitTime).toDateString() === today)
    .reduce((sum, h) => sum + h.fee, 0);
  
  // Calculate revenue this month
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  const revenueMonth = history
    .filter((h) => {
      const exitDate = new Date(h.exitTime);
      return exitDate.getMonth() === currentMonth && exitDate.getFullYear() === currentYear;
    })
    .reduce((sum, h) => sum + h.fee, 0);
  
  // Calculate average stay
  const totalDuration = vehicles.reduce((sum, v) => {
    const entry = new Date(v.entryTime);
    const now = new Date();
    return sum + Math.floor((now - entry) / 60000);
  }, 0);
  const avgMinutes = vehicles.length > 0 ? Math.floor(totalDuration / vehicles.length) : 0;
  const avgHours = Math.floor(avgMinutes / 60);
  const avgMins = avgMinutes % 60;
  const avgStay = `${avgHours} hrs ${avgMins} mins`;
  
  // Get parked vehicles with details
  const parkedVehicles = vehicles.map((v) => {
    const slot = slots.find((s) => s.id === v.slot);
    return {
      id: v.id,
      plateNumber: v.plateNumber,
      vehicleType: v.vehicleType,
      brand: v.brand,
      model: v.model,
      color: v.color,
      slot: v.slot,
      zone: slot ? `Zone ${slot.zone}` : '',
      entryTime: v.entryTime,
      duration: formatDuration(v.entryTime),
      isExtended: Math.floor((new Date() - new Date(v.entryTime)) / 60000) > 300, // 5 hours
    };
  });
  
  // Get zone overview
  const zones = [
    { id: 'A', name: 'Zone A', occupied: 0, total: 60, vehicleType: 'Motorcycles' },
    { id: 'B', name: 'Zone B', occupied: 0, total: 60, vehicleType: 'Cars' },
    { id: 'C', name: 'Zone C', occupied: 0, total: 45, vehicleType: 'Cars & Vans' },
    { id: 'D', name: 'Zone D', occupied: 0, total: 45, vehicleType: 'Vans & Trucks' },
  ];
  
  vehicles.forEach((v) => {
    const slot = slots.find((s) => s.id === v.slot);
    if (slot) {
      const zone = zones.find((z) => z.id === slot.zone);
      if (zone) zone.occupied++;
    }
  });
  
  res.json({
    stats: {
      totalSpaces,
      occupancyRate: parseInt(occupancyRate),
      occupied,
      available,
      revenueToday,
      revenueMonth,
      activeVehicles: occupied,
      avgStay,
    },
    parkedVehicles,
    zones,
  });
});

// Get available slots
app.get('/api/slots/available', (req, res) => {
  const { vehicleType } = req.query;
  
  const availableSlots = slots
    .filter((s) => {
      if (s.status !== 'available') return false;
      if (vehicleType === 'Motorcycle') return s.vehicleType === 'Motorcycle';
      if (vehicleType === 'Car') return s.vehicleType === 'Car' || s.zone === 'C';
      if (vehicleType === 'Van') return s.zone === 'C' || s.zone === 'D';
      if (vehicleType === 'Truck') return s.zone === 'D';
      return true;
    })
    .map((s) => s.id);
  
  res.json({ slots: availableSlots });
});

// Get slots by level
app.get('/api/slots', (req, res) => {
  const { level } = req.query;
  const levelNum = parseInt(level) || 1;
  
  const filteredSlots = slots.filter((s) => s.level === levelNum);
  
  // Update status based on vehicles
  filteredSlots.forEach((slot) => {
    const isOccupied = vehicles.some((v) => v.slot === slot.id);
    slot.status = isOccupied ? 'occupied' : 'available';
  });
  
  res.json(filteredSlots);
});

// Check-in vehicle
app.post('/api/vehicles/check-in', (req, res) => {
  const { vehicleType, plateNumber, brand, model, color, slot, remarks } = req.body;
  
  // Validate slot availability
  const slotObj = slots.find((s) => s.id === slot);
  if (!slotObj) {
    return res.status(400).json({ error: 'Invalid slot' });
  }
  
  if (slotObj.status !== 'available') {
    return res.status(400).json({ error: 'Slot is not available' });
  }
  
  // Check if vehicle is already parked
  const existingVehicle = vehicles.find((v) => v.plateNumber === plateNumber && !v.exitTime);
  if (existingVehicle) {
    return res.status(400).json({ error: 'Vehicle is already parked' });
  }
  
  // Create vehicle entry
  const vehicle = {
    id: `v${Date.now()}`,
    vehicleType,
    plateNumber,
    brand,
    model,
    color,
    slot,
    entryTime: new Date().toISOString(),
    remarks,
  };
  
  vehicles.push(vehicle);
  
  // Update slot status
  slotObj.status = 'occupied';
  
  res.json({ success: true, vehicle });
});

// Get parked vehicles
app.get('/api/vehicles/parked', (req, res) => {
  const parkedVehicles = vehicles
    .filter((v) => !v.exitTime)
    .map((v) => {
      const duration = formatDuration(v.entryTime);
      const fee = calculateFee(v.entryTime, v.vehicleType);
      
      return {
        id: v.id,
        plateNumber: v.plateNumber,
        vehicleType: v.vehicleType,
        brand: v.brand,
        model: v.model,
        color: v.color,
        slot: v.slot,
        entryTime: v.entryTime,
        duration,
        fee,
      };
    });
  
  res.json(parkedVehicles);
});

// Check-out vehicle
app.post('/api/vehicles/:id/check-out', (req, res) => {
  const { id } = req.params;
  const { paymentMethod } = req.body;
  
  const vehicle = vehicles.find((v) => v.id === id && !v.exitTime);
  if (!vehicle) {
    return res.status(404).json({ error: 'Vehicle not found' });
  }
  
  const exitTime = new Date().toISOString();
  const fee = calculateFee(vehicle.entryTime, vehicle.vehicleType);
  const duration = formatDuration(vehicle.entryTime);
  
  // Update vehicle
  vehicle.exitTime = exitTime;
  vehicle.paymentMethod = paymentMethod;
  vehicle.fee = fee;
  
  // Free up slot
  const slot = slots.find((s) => s.id === vehicle.slot);
  if (slot) {
    slot.status = 'available';
  }
  
  // Add to history
  history.push({
    id: `h${Date.now()}`,
    dateTime: exitTime,
    plateNumber: vehicle.plateNumber,
    vehicleType: vehicle.vehicleType,
    slot: vehicle.slot,
    duration,
    fee,
    paymentMethod,
    status: 'Completed',
  });
  
  res.json({ success: true, vehicle });
});

// Get history
app.get('/api/history', (req, res) => {
  const sortedHistory = [...history].sort((a, b) => {
    return new Date(b.dateTime) - new Date(a.dateTime);
  });
  
  res.json(sortedHistory);
});

// Get reports
app.get('/api/reports', (req, res) => {
  const totalRevenue = history.reduce((sum, h) => sum + h.fee, 0);
  const totalSessions = history.length;
  const avgRevenue = totalSessions > 0 ? totalRevenue / totalSessions : 0;
  
  // Calculate average duration (simplified)
  const avgDuration = 141; // This would be calculated from actual durations
  
  // Get last 7 days revenue
  const revenueData = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    
    const dayRevenue = history
      .filter((h) => {
        const exitDate = new Date(h.dateTime).toISOString().split('T')[0];
        return exitDate === dateStr;
      })
      .reduce((sum, h) => sum + h.fee, 0);
    
    revenueData.push({
      date: dateStr,
      revenue: dayRevenue,
    });
  }
  
  res.json({
    stats: {
      totalRevenue,
      avgRevenue,
      totalSessions,
      avgDuration,
    },
    revenueData,
  });
});

// Status route
app.get('/api/status', (req, res) => {
  res.json({ message: 'Backend is running! 🚗', status: 'ok' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`API available at http://localhost:${PORT}/api`);
});
