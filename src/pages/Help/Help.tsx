import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import PageWrapper from '@/components/PageWrapper';
import { BookOpen, MapPin, ArrowRight, ArrowLeft, CalendarPlus, ShieldCheck, Users, Landmark, DollarSign, Clock, BarChart3, Info, Play, Pause, SkipForward, SkipBack, ExternalLink } from 'lucide-react';

// Demo Components
const DashboardDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="text-2xl font-bold text-blue-600">$2,450</div>
          <div className="text-sm text-gray-600">Total Revenue</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="text-2xl font-bold text-green-600">24</div>
          <div className="text-sm text-gray-600">Active Vehicles</div>
        </div>
      </div>
      <div className="text-center text-gray-500">← Real-time metrics display</div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="space-y-2">
        <div className="flex justify-between items-center bg-white p-3 rounded border">
          <span className="font-medium">ABC-123</span>
          <span className="text-sm text-gray-600">Car • Slot A-12</span>
          <button className="bg-blue-600 text-white px-3 py-1 rounded text-sm">Check Out</button>
        </div>
        <div className="flex justify-between items-center bg-white p-3 rounded border">
          <span className="font-medium">XYZ-789</span>
          <span className="text-sm text-gray-600">Motorcycle • Slot B-05</span>
          <button className="bg-blue-600 text-white px-3 py-1 rounded text-sm">Check Out</button>
        </div>
      </div>
      <div className="text-center text-gray-500 mt-2">↑ Click vehicle to checkout</div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-green-100 p-2 rounded text-center text-xs">Zone A<br/>85% Full</div>
        <div className="bg-yellow-100 p-2 rounded text-center text-xs">Zone B<br/>60% Full</div>
        <div className="bg-red-100 p-2 rounded text-center text-xs">Zone C<br/>95% Full</div>
      </div>
      <div className="text-center text-gray-500 mt-2">Zone occupancy overview</div>
    </div>
  );
  return <div className="text-center text-gray-500">Quick action buttons for Check-in/Out</div>;
};

const CheckInDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">License Plate</label>
          <input type="text" className="w-full p-2 border rounded" placeholder="ABC-1234" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Vehicle Type</label>
          <select className="w-full p-2 border rounded">
            <option>Car</option>
            <option>Motorcycle</option>
            <option>Van</option>
          </select>
        </div>
        <button className="w-full bg-blue-600 text-white py-2 rounded">Next</button>
      </div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="grid grid-cols-4 gap-2 mb-3">
        <div className="bg-green-200 p-2 rounded text-center text-xs cursor-pointer hover:bg-green-300">A-01</div>
        <div className="bg-red-200 p-2 rounded text-center text-xs">A-02</div>
        <div className="bg-green-200 p-2 rounded text-center text-xs cursor-pointer hover:bg-green-300">A-03</div>
        <div className="bg-yellow-200 p-2 rounded text-center text-xs">A-04</div>
      </div>
      <div className="text-center text-gray-500">Available slots highlighted</div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="space-y-2">
        <div className="bg-white p-3 rounded border">
          <div className="text-sm"><strong>Plate:</strong> ABC-1234</div>
          <div className="text-sm"><strong>Slot:</strong> A-03</div>
          <div className="text-sm"><strong>Fee:</strong> $5.00</div>
        </div>
        <button className="w-full bg-green-600 text-white py-2 rounded">Confirm Check-in</button>
      </div>
    </div>
  );
  return <div className="text-center text-gray-500">Print receipt</div>;
};

const ParkingMapDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="grid grid-cols-6 gap-1 mb-2">
        {Array.from({length: 24}, (_, i) => (
          <div key={i} className={`p-1 rounded text-xs text-center ${
            i % 4 === 0 ? 'bg-red-200' : i % 3 === 0 ? 'bg-yellow-200' : 'bg-green-200'
          }`}>
            {String.fromCharCode(65 + Math.floor(i/6))}-{String(i%6 + 1).padStart(2,'0')}
          </div>
        ))}
      </div>
      <div className="text-center text-gray-500 text-xs">Parking grid with status colors</div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="flex gap-2 mb-3">
        <button className="px-3 py-1 bg-blue-100 text-blue-700 rounded text-sm">All</button>
        <button className="px-3 py-1 bg-gray-100 text-gray-700 rounded text-sm">Available</button>
        <button className="px-3 py-1 bg-gray-100 text-gray-700 rounded text-sm">Occupied</button>
      </div>
      <div className="text-center text-gray-500">Filter controls</div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="bg-white p-3 rounded border">
        <div className="text-sm font-medium">Slot A-03</div>
        <div className="text-xs text-gray-600">Vehicle: ABC-1234</div>
        <div className="text-xs text-gray-600">Type: Car</div>
        <button className="mt-2 w-full bg-blue-600 text-white py-1 rounded text-sm">Reserve</button>
      </div>
    </div>
  );
  return <div className="text-center text-gray-500">Maintenance status updates</div>;
};

const CheckOutDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="mb-3">
        <input type="text" className="w-full p-2 border rounded" placeholder="Search by plate or slot..." />
      </div>
      <div className="bg-white p-3 rounded border">
        <div className="text-sm"><strong>ABC-1234</strong> - Car</div>
        <div className="text-xs text-gray-600">Slot A-03 • 2 hours parked</div>
      </div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="bg-white p-3 rounded border space-y-2">
        <div className="flex justify-between text-sm">
          <span>Base Fee:</span>
          <span>$5.00</span>
        </div>
        <div className="flex justify-between text-sm">
          <span>Hourly (2hrs):</span>
          <span>$8.00</span>
        </div>
        <div className="flex justify-between font-medium">
          <span>Total:</span>
          <span>$13.00</span>
        </div>
      </div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="space-y-2">
        <div className="flex gap-2">
          <button className="flex-1 p-2 border rounded text-sm">Cash</button>
          <button className="flex-1 p-2 border rounded text-sm bg-blue-50">Card</button>
        </div>
        <button className="w-full bg-green-600 text-white py-2 rounded">Complete Payment</button>
      </div>
    </div>
  );
  return <div className="text-center text-gray-500">Print receipt confirmation</div>;
};

const BookingDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <button className="w-full bg-blue-600 text-white py-2 rounded mb-3">New Reservation</button>
      <div className="text-center text-gray-500">Create reservation button</div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="space-y-3">
        <div>
          <label className="block text-xs text-gray-600">Start Date/Time</label>
          <input type="datetime-local" className="w-full p-2 border rounded text-sm" />
        </div>
        <div>
          <label className="block text-xs text-gray-600">License Plate</label>
          <input type="text" className="w-full p-2 border rounded text-sm" placeholder="ABC-1234" />
        </div>
        <div>
          <label className="block text-xs text-gray-600">Vehicle Type</label>
          <select className="w-full p-2 border rounded text-sm">
            <option>Car</option>
            <option>Motorcycle</option>
          </select>
        </div>
      </div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="grid grid-cols-4 gap-1 mb-2">
        <div className="bg-green-200 p-1 rounded text-center text-xs">A-01</div>
        <div className="bg-green-200 p-1 rounded text-center text-xs bg-blue-200">A-02</div>
        <div className="bg-green-200 p-1 rounded text-center text-xs">A-03</div>
        <div className="bg-red-200 p-1 rounded text-center text-xs">A-04</div>
      </div>
      <div className="text-center text-gray-500 text-xs">Selected slot highlighted</div>
    </div>
  );
  return <div className="text-center text-gray-500">Manage existing reservations</div>;
};

const ValidationsDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="mb-3">
        <input type="text" className="w-full p-2 border rounded" placeholder="Search active sessions..." />
      </div>
      <div className="bg-white p-3 rounded border">
        <div className="text-sm"><strong>ABC-1234</strong> - Car</div>
        <div className="text-xs text-gray-600">Slot A-03 • $13.00 total</div>
      </div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="space-y-2">
        <button className="w-full p-2 border rounded text-sm bg-green-50 text-green-700">50% Discount</button>
        <button className="w-full p-2 border rounded text-sm">100% Waiver</button>
      </div>
      <div className="text-center text-gray-500 text-xs mt-2">Select validation type</div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="space-y-2">
        <textarea className="w-full p-2 border rounded text-sm" placeholder="Reason for validation..." rows={2}></textarea>
        <button className="w-full bg-blue-600 text-white py-2 rounded text-sm">Apply Validation</button>
      </div>
    </div>
  );
  return <div className="text-center text-gray-500">Validation logged in audit trail</div>;
};

const StaffTenantsDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="space-y-2">
        <div className="bg-white p-3 rounded border">
          <div className="text-sm font-medium">City Hospital</div>
          <div className="text-xs text-gray-600">Contract: Jan 2024 - Dec 2024</div>
          <div className="text-xs text-gray-600">Max Slots: 50</div>
        </div>
        <div className="bg-white p-3 rounded border">
          <div className="text-sm font-medium">Medical Center</div>
          <div className="text-xs text-gray-600">Contract: Mar 2024 - Feb 2025</div>
          <div className="text-xs text-gray-600">Max Slots: 30</div>
        </div>
      </div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="space-y-3">
        <div>
          <label className="block text-xs text-gray-600">Tenant Name</label>
          <input type="text" className="w-full p-2 border rounded text-sm" placeholder="New Hospital" />
        </div>
        <div>
          <label className="block text-xs text-gray-600">Contract Period</label>
          <input type="text" className="w-full p-2 border rounded text-sm" placeholder="Jan 2024 - Dec 2024" />
        </div>
        <button className="w-full bg-blue-600 text-white py-2 rounded text-sm">Add Tenant</button>
      </div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="space-y-2">
        <div className="bg-white p-3 rounded border">
          <div className="text-sm"><strong>Dr. Smith</strong> - City Hospital</div>
          <div className="text-xs text-gray-600">Role: Admin • Active</div>
        </div>
        <div className="bg-white p-3 rounded border">
          <div className="text-sm"><strong>Nurse Johnson</strong> - Medical Center</div>
          <div className="text-xs text-gray-600">Role: Staff • Active</div>
        </div>
      </div>
    </div>
  );
  return <div className="text-center text-gray-500">Contract renewal tracking</div>;
};

const FinancialsDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="text-xl font-bold text-green-600">$2,450</div>
          <div className="text-sm text-gray-600">Total Revenue</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="text-xl font-bold text-blue-600">$1,200</div>
          <div className="text-sm text-gray-600">Outstanding</div>
        </div>
      </div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="space-y-3">
        <div>
          <label className="block text-xs text-gray-600">Invoice Period</label>
          <input type="text" className="w-full p-2 border rounded text-sm" placeholder="March 2024" />
        </div>
        <div>
          <label className="block text-xs text-gray-600">Amount</label>
          <input type="text" className="w-full p-2 border rounded text-sm" placeholder="$500.00" />
        </div>
        <button className="w-full bg-blue-600 text-white py-2 rounded text-sm">Create Invoice</button>
      </div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="space-y-2">
        <div className="bg-white p-3 rounded border flex justify-between items-center">
          <div>
            <div className="text-sm font-medium">City Hospital - March</div>
            <div className="text-xs text-gray-600">$500.00</div>
          </div>
          <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded text-xs">Pending</span>
        </div>
        <button className="w-full bg-green-600 text-white py-2 rounded text-sm">Mark as Paid</button>
      </div>
    </div>
  );
  return <div className="text-center text-gray-500">Email invoice notifications</div>;
};

const RatesDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="space-y-2">
        <div className="bg-white p-3 rounded border">
          <div className="text-sm font-medium">🚗 Car</div>
          <div className="text-xs text-gray-600">Base: $5.00 • Hourly: $4.00</div>
        </div>
        <div className="bg-white p-3 rounded border">
          <div className="text-sm font-medium">🏍️ Motorcycle</div>
          <div className="text-xs text-gray-600">Base: $3.00 • Hourly: $2.00</div>
        </div>
      </div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="space-y-3">
        <div>
          <label className="block text-xs text-gray-600">Base Rate ($)</label>
          <input type="number" className="w-full p-2 border rounded text-sm" defaultValue="5.00" />
        </div>
        <div>
          <label className="block text-xs text-gray-600">Hourly Rate ($)</label>
          <input type="number" className="w-full p-2 border rounded text-sm" defaultValue="4.00" />
        </div>
        <div>
          <label className="block text-xs text-gray-600">Grace Period (min)</label>
          <input type="number" className="w-full p-2 border rounded text-sm" defaultValue="30" />
        </div>
      </div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <button className="w-full bg-green-600 text-white py-2 rounded text-sm mb-3">Save Changes</button>
      <div className="text-center text-gray-500 text-xs">Rates apply immediately</div>
    </div>
  );
  return <div className="text-center text-gray-500">Test rate calculations</div>;
};

const HistoryDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="flex gap-2 mb-3">
        <input type="date" className="p-2 border rounded text-sm" />
        <input type="date" className="p-2 border rounded text-sm" />
        <button className="px-4 py-2 bg-blue-600 text-white rounded text-sm">Filter</button>
      </div>
      <div className="text-center text-gray-500 text-xs">Date range filtering</div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="space-y-2">
        <div className="bg-white p-3 rounded border">
          <div className="text-sm"><strong>ABC-1234</strong> - Car</div>
          <div className="text-xs text-gray-600">Mar 15, 2:00 PM - 4:00 PM • $13.00</div>
        </div>
        <div className="bg-white p-3 rounded border">
          <div className="text-sm"><strong>XYZ-789</strong> - Motorcycle</div>
          <div className="text-xs text-gray-600">Mar 15, 1:30 PM - 3:30 PM • $7.00</div>
        </div>
      </div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="space-y-2">
        <input type="text" className="w-full p-2 border rounded text-sm" placeholder="Search by plate..." />
        <select className="w-full p-2 border rounded text-sm">
          <option>All Types</option>
          <option>Car</option>
          <option>Motorcycle</option>
          <option>Van</option>
        </select>
      </div>
    </div>
  );
  return <div className="text-center text-gray-500">Export to CSV</div>;
};

const ReportsDemo = ({ step }: { step: number }) => {
  if (step === 0) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="flex gap-2 mb-3">
        <button className="px-3 py-1 bg-blue-100 text-blue-700 rounded text-sm">Last 7 Days</button>
        <button className="px-3 py-1 bg-gray-100 text-gray-700 rounded text-sm">This Month</button>
        <button className="px-3 py-1 bg-gray-100 text-gray-700 rounded text-sm">This Year</button>
      </div>
      <div className="text-center text-gray-500 text-xs">Preset time periods</div>
    </div>
  );
  if (step === 1) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="space-y-4">
        <div className="bg-white p-4 rounded border">
          <div className="text-lg font-bold text-green-600">$1,250</div>
          <div className="text-sm text-gray-600">Revenue Trend</div>
          <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
            <div className="bg-green-600 h-2 rounded-full" style={{width: '75%'}}></div>
          </div>
        </div>
        <div className="bg-white p-4 rounded border">
          <div className="text-lg font-bold text-blue-600">85%</div>
          <div className="text-sm text-gray-600">Avg Occupancy</div>
        </div>
      </div>
    </div>
  );
  if (step === 2) return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="space-y-2">
        <div className="flex justify-between items-center bg-white p-3 rounded border">
          <span className="text-sm">Cash</span>
          <span className="text-sm font-medium">$850</span>
        </div>
        <div className="flex justify-between items-center bg-white p-3 rounded border">
          <span className="text-sm">Card</span>
          <span className="text-sm font-medium">$400</span>
        </div>
        <div className="flex justify-between items-center bg-white p-3 rounded border font-medium">
          <span className="text-sm">Digital</span>
          <span className="text-sm">$0</span>
        </div>
      </div>
    </div>
  );
  return <div className="text-center text-gray-500">Export reports</div>;
};

const moduleDefinitions = [
  {
    key: 'dashboard',
    title: 'Dashboard',
    description: 'Real-time metrics and quick actions for parking operations.',
    steps: [
      { title: 'Step 1', instruction: 'Open Dashboard from sidebar to view key metrics.' },
      { title: 'Step 2', instruction: 'Check occupancy and revenue cards in the top row.' },
      { title: 'Step 3', instruction: 'Use the parked vehicles list to access quick checkout and status.' },
      { title: 'Step 4', instruction: 'Review zone-level occupancy for hotspot management.' },
    ],
  },
  {
    key: 'parking-map',
    title: 'Parking Map',
    description: 'Visual map of parking spaces with status indicators.',
    steps: [
      { title: 'Step 1', instruction: 'Navigate to Parking Map to see grid overview of parking lots.' },
      { title: 'Step 2', instruction: 'Toggle filters to narrow by zone, type, or status.' },
      { title: 'Step 3', instruction: 'Click available slots to reserve or inspect details.' },
      { title: 'Step 4', instruction: 'Update maintenance status or preferences from slot card if needed.' },
    ],
  },
  {
    key: 'check-in',
    title: 'Check In',
    description: 'Three-step process to register vehicle entry.',
    steps: [
      { title: 'Step 1', instruction: 'Enter license plate (or use AI camera detection if available).' },
      { title: 'Step 2', instruction: 'Select vehicle type and optional brand/model/color.' },
      { title: 'Step 3', instruction: 'Pick an available slot (or confirm reserved slot).' },
      { title: 'Step 4', instruction: 'Confirm and print the receipt to complete check-in.' },
    ],
  },
  {
    key: 'check-out',
    title: 'Check Out',
    description: 'Exit processing with fee calculation and payment.',
    steps: [
      { title: 'Step 1', instruction: 'Find the vehicle via plate or slot search.' },
      { title: 'Step 2', instruction: 'Review parking duration and fee breakdown.' },
      { title: 'Step 3', instruction: 'Choose payment method and enter payment details.' },
      { title: 'Step 4', instruction: 'Finalize checkout and print receipt.' },
    ],
  },
  {
    key: 'booking',
    title: 'Booking',
    description: 'Reserve parking in advance for future dates.',
    steps: [
      { title: 'Step 1', instruction: 'Go to Booking and click new reservation.' },
      { title: 'Step 2', instruction: 'Fill in date/time, name, vehicle type, and plate.' },
      { title: 'Step 3', instruction: 'Select the preferred slot and confirm booking.' },
      { title: 'Step 4', instruction: 'Edit or cancel reservations from active list as needed.' },
    ],
  },
  {
    key: 'validations',
    title: 'Validations',
    description: 'Apply discounts and waivers to active sessions.',
    steps: [
      { title: 'Step 1', instruction: 'Find active session by plate number.' },
      { title: 'Step 2', instruction: 'Select the session, then choose a discount or waiver.' },
      { title: 'Step 3', instruction: 'Provide a reason and submit to log it.' },
      { title: 'Step 4', instruction: 'Verify the updated total before checkout.' },
    ],
  },
  {
    key: 'staff-tenants',
    title: 'Staff and Tenants',
    description: 'Manage staff accounts and tenant contracts.',
    steps: [
      { title: 'Step 1', instruction: 'Open Staff & Tenants to view all tenant records.' },
      { title: 'Step 2', instruction: 'Add new tenant contract details and billing setup.' },
      { title: 'Step 3', instruction: 'Assign staff members and roles to tenant accounts.' },
      { title: 'Step 4', instruction: 'Review contract status and edit renewals.' },
    ],
  },
  {
    key: 'financials',
    title: 'Financials',
    description: 'Revenue tracking and invoice management.',
    steps: [
      { title: 'Step 1', instruction: 'Open Financials to view payment summaries and stats.' },
      { title: 'Step 2', instruction: 'Create invoices for tenants with billing period and amounts.' },
      { title: 'Step 3', instruction: 'Track outstanding / paid status and send reminders.' },
      { title: 'Step 4', instruction: 'Record payments and update ledger records.' },
    ],
  },
  {
    key: 'rates',
    title: 'Rates',
    description: 'Set parking fees for different vehicle types.',
    steps: [
      { title: 'Step 1', instruction: 'Go to Rates to see current vehicle rate cards.' },
      { title: 'Step 2', instruction: 'Edit base, hourly, overnight, and grace period values.' },
      { title: 'Step 3', instruction: 'Save rate changes to apply immediately to checkout calculations.' },
      { title: 'Step 4', instruction: 'Validate a sample checkout to confirm behavior.' },
    ],
  },
  {
    key: 'history',
    title: 'History',
    description: 'Full parking session records and reporting.',
    steps: [
      { title: 'Step 1', instruction: 'Open History and set your date range filter.' },
      { title: 'Step 2', instruction: 'Search by plate, slot, or status for specific sessions.' },
      { title: 'Step 3', instruction: 'Inspect session fee details and adjustments.' },
      { title: 'Step 4', instruction: 'Export filtered results to CSV if needed.' },
    ],
  },
  {
    key: 'reports',
    title: 'Reports',
    description: 'Analytics and KPI dashboards.',
    steps: [
      { title: 'Step 1', instruction: 'Open Reports and pick a timeframe.' },
      { title: 'Step 2', instruction: 'Review revenue and occupancy charts.' },
      { title: 'Step 3', instruction: 'Use filter controls for vehicle types and zones.' },
      { title: 'Step 4', instruction: 'Export charts or data for stakeholders.' },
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
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 sm:gap-8 mb-6">
            <div className="space-y-2">
              
              <p className="text-gray-600">Browse the module cards below and click Manual for interactive step-by-step guidance.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {moduleDefinitions.map((module) => {
              const Icon = getIcon(module.key);
              return (
                <div key={module.key} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-lg transition-shadow flex flex-col h-full">
                  <div className="flex items-center mb-4 gap-3">
                    <div className="rounded-lg bg-blue-50 p-2"><Icon className="text-blue-600 w-6 h-6" /></div>
                    <h2 className="text-xl font-semibold text-gray-800">{module.title}</h2>
                  </div>
                  <p className="text-gray-600 mb-6 flex-1">{module.description}</p>
                  <button
                    onClick={() => openCardManual(module)}
                    className="bg-black hover:bg-gray-800 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
                  >
                    Manual
                  </button>
                </div>
              );
            })}
          </div>

          {openManual && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={closeModal} />
              <div className="relative w-full max-w-2xl mx-auto bg-white rounded-2xl shadow-2xl border border-gray-200 p-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-1">{openManual.title}</h2>
                <p className="text-sm text-gray-500 mb-5">{openManual.description}</p>

                <div className="border rounded-xl p-4 bg-gray-50 animate-[fadeIn_0.3s_ease]">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-semibold text-blue-600">
                      {openManual.steps[currentStep].title}
                    </span>
                    <span className="text-sm text-gray-500">{currentStep + 1} / {openManual.steps.length}</span>
                  </div>
                  <p className="text-gray-700 text-base leading-relaxed mb-4">{openManual.steps[currentStep].instruction}</p>
                  
                  {/* Demo Component */}
                  <div className="mt-4">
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

                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setCurrentStep((prev) => (prev === 0 ? openManual.steps.length - 1 : prev - 1))}
                    className="px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 transition"
                  >
                    <SkipBack className="w-4 h-4 inline mr-1" />
                    Previous
                  </button>
                  <button
                    onClick={() => setCurrentStep((prev) => (prev + 1) % openManual.steps.length)}
                    className="px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 transition"
                  >
                    Next
                    <SkipForward className="w-4 h-4 inline ml-1" />
                  </button>
                  {/* <button
                    onClick={() => setAutoPlay((prev) => !prev)}
                    className={`px-4 py-2 rounded-lg font-semibold ${autoPlay ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-800'} transition`}
                  >
                    {autoPlay ? <><Pause className="w-4 h-4 inline mr-1" />Pause</> : <><Play className="w-4 h-4 inline mr-1" />Play</>}
                  </button> */}
                  <button
                    onClick={() => goToModule(moduleDefinitions.find((m) => `${m.title} Manual` === openManual?.title)?.key || '')}
                    className="px-4 py-2 rounded-lg border border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100 transition"
                  >
                    <ExternalLink className="w-4 h-4 inline mr-1" />
                    Go to Module
                  </button>
                  <button
                    onClick={closeModal}
                    className="ml-auto px-4 py-2 rounded-lg bg-black text-white hover:bg-gray-800 transition"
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
