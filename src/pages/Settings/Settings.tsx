import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout'
import PageWrapper from '@/components/PageWrapper';
import { History, Users, Shield, Settings as SettingsIcon, ArrowRight, ClipboardClock, Map, Car, Plus } from 'lucide-react';


const Settings = () => {
const navigate = useNavigate();

  return (
    <Layout>
      <PageWrapper>
        <div className="w-full mx-auto">

          {/* Settings Grid - Responsive Layout */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 mx-auto">
            
            {/* Audit Trails Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 hover:shadow-lg transition-shadow flex flex-col h-full">
              <div className="flex-1">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-blue-50 rounded-xl">
                      <History className="w-8 h-8 text-blue-600" />
                    </div>
                    <h2 className="text-2xl font-semibold text-gray-800">
                      Audit Trails
                    </h2>
                  </div>
                  <SettingsIcon className="w-5 h-5 text-gray-400" />
                </div>
                
                <p className="text-gray-600 text-base mb-8 leading-relaxed">
                  Track all account activities, audit logs, and transaction histories.
                  Monitor system access and changes made to records.
                </p>
              </div>
              
              <div className="mt-auto">
                <Link 
                  to="/settings/audit-trails"
                  className="bg-black hover:bg-gray-800 text-white px-8 py-4 rounded-lg text-base font-medium transition-colors inline-flex items-center w-full justify-center"
                >
                  Configure Audit Trails
                  <ArrowRight className="w-5 h-5 ml-3" />
                </Link>
              </div>
            </div>

            {/* Users Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 hover:shadow-lg transition-shadow flex flex-col h-full">
              <div className="flex-1">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-purple-50 rounded-xl">
                      <Users className="w-8 h-8 text-purple-600" />
                    </div>
                    <h2 className="text-2xl font-semibold text-gray-800">
                      Users
                    </h2>
                  </div>
                  <SettingsIcon className="w-5 h-5 text-gray-400" />
                </div>
                
                <p className="text-gray-600 text-base mb-8 leading-relaxed">
                  Manage users, roles, and permissions within the system. 
                  Control access levels and user assignments.
                </p>
              </div>
              
              <div className="mt-auto">
                <Link 
                  to="/settings/users"
                  className="bg-black hover:bg-gray-800 text-white px-8 py-4 rounded-lg text-base font-medium transition-colors inline-flex items-center w-full justify-center"
                >
                  Manage Users
                  <ArrowRight className="w-5 h-5 ml-3" />
                </Link>
              </div>
            </div>

            {/* Role Management Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 hover:shadow-lg transition-shadow flex flex-col h-full">
              <div className="flex-1">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-amber-50 rounded-xl">
                      <Shield className="w-8 h-8 text-amber-600" />
                    </div>
                    <h2 className="text-2xl font-semibold text-gray-800">
                      Role Management
                    </h2>
                  </div>
                  <SettingsIcon className="w-5 h-5 text-gray-400" />
                </div>
                
                <p className="text-gray-600 text-base mb-8 leading-relaxed">
                  Create and manage roles, configure permissions, and control 
                  access levels for different user types.
                </p>
              </div>
              
              <div className="mt-auto">
                <Link 
                  to="/settings/role-management"
                  className="bg-black hover:bg-gray-800 text-white px-8 py-4 rounded-lg text-base font-medium transition-colors inline-flex items-center w-full justify-center"
                >
                  Manage Roles
                  <ArrowRight className="w-5 h-5 ml-3" />
                </Link>
              </div>
            </div>

            {/* Rates Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 hover:shadow-lg transition-shadow flex flex-col h-full">
              <div className="flex-1">

                {/* Header */}
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-emerald-50 rounded-xl">
                      <ClipboardClock className="w-8 h-8 text-emerald-600" />
                    </div>
                    <h2 className="text-2xl font-semibold text-gray-800">
                      Parking Rates
                    </h2>
                  </div>

                  <SettingsIcon className="w-5 h-5 text-gray-400" />
                </div>

                {/* Description */}
                <p className="text-gray-600 text-base mb-8 leading-relaxed">
                  Manage base rates, hourly charges, grace periods, and overnight fees.
                  Configure pricing rules for different vehicle types and parking durations.
                </p>

              </div>

              {/* Button */}
              <div className="mt-auto">
                <Link
                  to="/settings/rates"
                  className="bg-black hover:bg-gray-800 text-white px-8 py-4 rounded-lg text-base font-medium transition-colors inline-flex items-center w-full justify-center"
                >
                  Configure Rates
                  <ArrowRight className="w-5 h-5 ml-3" />
                </Link>
              </div>
            </div>  
            
            {/* Vehicle Types Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 hover:shadow-lg transition-shadow flex flex-col h-full">

              <div className="flex-1">

                {/* Header */}
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-sky-50 rounded-xl">
                      <Car className="w-8 h-8 text-sky-600" />
                    </div>

                    <h2 className="text-2xl font-semibold text-gray-800">
                      Vehicle Types
                    </h2>
                  </div>

                  <SettingsIcon className="w-5 h-5 text-gray-400" />
                </div>

                {/* Description */}
                <p className="text-gray-600 text-base mb-8 leading-relaxed">
                  Manage vehicle classifications used for parking rates such as cars, motorcycles, vans, and trucks.
                </p>

              </div>

              {/* Buttons */}
              <div className="mt-auto space-y-3">

                {/* VIEW LIST */}
                <Link
                  to="/settings/vehicle-types/add"
                  className="bg-black hover:bg-gray-800 text-white px-8 py-4 rounded-lg text-base font-medium transition-colors inline-flex items-center w-full justify-center"
                >
                  View Vehicle Types
                  <ArrowRight className="w-5 h-5 ml-3" />
                </Link>
              </div>

            </div>

            {/* Parking Lot Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 hover:shadow-lg transition-shadow flex flex-col h-full">
              <div className="flex-1">

                {/* Header */}
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-indigo-50 rounded-xl">
                      <Map className="w-8 h-8 text-indigo-600" />
                    </div>
                    <h2 className="text-2xl font-semibold text-gray-800">
                      Parking Lot
                    </h2>
                  </div>

                  <SettingsIcon className="w-5 h-5 text-gray-400" />
                </div>

                {/* Description */}
                <p className="text-gray-600 text-base mb-8 leading-relaxed">
                  Define and manage parking lot within the facility. 
                  Set zone capacities, designate staff areas, and map physical parking locations.
                </p>

              </div>

              {/* Button */}
              <div className="mt-auto">
                <Link
                  to="/settings/zones"
                  className="bg-black hover:bg-gray-800 text-white px-8 py-4 rounded-lg text-base font-medium transition-colors inline-flex items-center w-full justify-center"
                >
                  Manage Lots
                  <ArrowRight className="w-5 h-5 ml-3" />
                </Link>
              </div>
            </div>

          </div>    
        </div>
      </PageWrapper>
    </Layout>
  );
};
export default Settings;