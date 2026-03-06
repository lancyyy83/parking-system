import { DollarSign, Car, Bike, Truck, Clock } from 'lucide-react';
import Layout from '../../components/Layout';  // assuming same Layout wrapper as Dashboard

const rates = [
  {
    type: 'Motorcycle',
    icon: Bike,
    firstHours: '₱15 for first 2 hrs',
    succeeding: '₱10 / hr',
    dailyMax: '₱150',
    overnight: '₱100 (8PM–6AM)',
    color: 'border-blue-500',
  },
  {
    type: 'Car / SUV (≤7 seats)',
    icon: Car,
    firstHours: '₱35 for first 2 hrs',
    succeeding: '₱25 / hr',
    dailyMax: '₱350',
    overnight: '₱250',
    color: 'border-green-500',
  },
  {
    type: 'Van / MPV (8+ seats)',
    icon: Car,
    firstHours: '₱50 for first 2 hrs',
    succeeding: '₱35 / hr',
    dailyMax: '₱500',
    overnight: '₱400',
    color: 'border-purple-500',
  },
  {
    type: 'Truck / Delivery',
    icon: Truck,
    firstHours: '₱80 for first 2 hrs',
    succeeding: '₱50 / hr',
    dailyMax: '₱800',
    overnight: 'Subject to approval',
    color: 'border-red-500',
  },
];

const Rates = () => {
  return (
    <Layout>
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center">
            <DollarSign className="text-white" size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Parking Rates</h1>
            <p className="text-gray-600 mt-1">
              Effective March 2026 – Subject to change without prior notice
            </p>
          </div>
        </div>
      </div>

      {/* Rates Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {rates.map((rate) => (
          <div
            key={rate.type}
            className={`bg-white p-6 rounded-xl shadow-sm border-l-4 ${rate.color}`}
          >
            <div className="flex items-center gap-3 mb-4">
              <rate.icon size={24} className="text-gray-700" />
              <h3 className="text-lg font-semibold text-gray-900">{rate.type}</h3>
            </div>

            <div className="space-y-3 text-gray-700">
              <div>
                <span className="font-medium">First 2 hours:</span>
                <p className="text-xl font-bold">{rate.firstHours}</p>
              </div>
              <div>
                <span className="font-medium">Succeeding hours:</span>
                <p className="text-lg">{rate.succeeding}</p>
              </div>
              <div>
                <span className="font-medium">Daily maximum:</span>
                <p className="text-lg font-semibold">{rate.dailyMax}</p>
              </div>
              <div>
                <span className="font-medium">Overnight:</span>
                <p className="text-lg">{rate.overnight}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Additional Notes */}
      <div className="mt-10 bg-white p-6 rounded-xl shadow-sm border">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Clock size={20} className="text-gray-600" />
          Important Information
        </h2>
        <ul className="space-y-2 text-gray-700">
          <li>• 15-minute grace period for quick drop-off/pick-up</li>
          <li>• Lost ticket fee: ₱1,000 or maximum daily rate (whichever is higher)</li>
          <li>• Overnight parking encouraged in designated areas only</li>
          <li>• Trucks / commercial vehicles require prior coordination with parking admin</li>
          <li>• Rates may vary during special events or peak hours</li>
        </ul>
      </div>

      <div className="mt-6 text-center text-sm text-gray-500">
        For monthly parking inquiries or special arrangements, please visit the Parking Office or contact administration.
      </div>
    </Layout>
  );
};

export default Rates;