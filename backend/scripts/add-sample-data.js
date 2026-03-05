/**
 * Helper script to add sample data to the system
 * Run with: node scripts/add-sample-data.js
 */

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const VEHICLES_FILE = path.join(DATA_DIR, 'vehicles.json');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');

// Sample vehicles (currently parked)
const sampleVehicles = [
  {
    id: 'v1',
    vehicleType: 'Car',
    plateNumber: 'ABC 1234',
    brand: 'Toyota',
    model: 'Vios',
    color: 'Silver',
    slot: 'B1-01',
    entryTime: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
    remarks: null,
  },
  {
    id: 'v2',
    vehicleType: 'Motorcycle',
    plateNumber: 'XYZ 5678',
    brand: 'Honda',
    model: 'Wave',
    color: 'Red',
    slot: 'A1-05',
    entryTime: new Date(Date.now() - 45 * 60 * 1000).toISOString(), // 45 minutes ago
    remarks: null,
  },
  {
    id: 'v3',
    vehicleType: 'Car',
    plateNumber: 'DEF 9012',
    brand: 'Nissan',
    model: 'Urvan',
    color: 'White',
    slot: 'D1-05',
    entryTime: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(), // 5 hours ago
    remarks: null,
  },
];

// Sample history (completed sessions)
const sampleHistory = [
  {
    id: 'h1',
    dateTime: new Date('2026-03-05T08:26:00').toISOString(),
    plateNumber: 'ABC 1234',
    vehicleType: 'Car',
    slot: 'B1-01',
    duration: '2 hrs 4 mins',
    fee: 80.0,
    paymentMethod: 'Cash',
    status: 'Completed',
  },
  {
    id: 'h2',
    dateTime: new Date('2026-03-05T03:22:00').toISOString(),
    plateNumber: 'GHI 3456',
    vehicleType: 'Car',
    slot: 'B1-05',
    duration: '3 hrs',
    fee: 120.0,
    paymentMethod: 'Cash',
    status: 'Completed',
  },
  {
    id: 'h3',
    dateTime: new Date('2026-03-05T04:22:00').toISOString(),
    plateNumber: 'JKL 7890',
    vehicleType: 'Motorcycle',
    slot: 'A1-08',
    duration: '2 hrs',
    fee: 40.0,
    paymentMethod: 'Gcash',
    status: 'Completed',
  },
];

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Load existing data or initialize
let vehicles = [];
let history = [];

if (fs.existsSync(VEHICLES_FILE)) {
  try {
    vehicles = JSON.parse(fs.readFileSync(VEHICLES_FILE, 'utf8'));
  } catch (error) {
    console.error('Error reading vehicles file:', error);
  }
}

if (fs.existsSync(HISTORY_FILE)) {
  try {
    history = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
  } catch (error) {
    console.error('Error reading history file:', error);
  }
}

// Merge sample data (avoid duplicates)
sampleVehicles.forEach((sample) => {
  if (!vehicles.find((v) => v.id === sample.id)) {
    vehicles.push(sample);
  }
});

sampleHistory.forEach((sample) => {
  if (!history.find((h) => h.id === sample.id)) {
    history.push(sample);
  }
});

// Save to files
fs.writeFileSync(VEHICLES_FILE, JSON.stringify(vehicles, null, 2), 'utf8');
fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2), 'utf8');

console.log('✅ Sample data added successfully!');
console.log(`   - ${vehicles.length} vehicles in ${VEHICLES_FILE}`);
console.log(`   - ${history.length} history entries in ${HISTORY_FILE}`);
console.log('\n💡 Restart the server or call POST /api/reload-data to load the new data');
