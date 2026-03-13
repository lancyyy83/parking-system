import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout'
import PageWrapper from '@/components/PageWrapper';
import { History, Users, Shield, Settings as SettingsIcon, ArrowRight} from 'lucide-react';
//breadcrumbs
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

const Settings = () => {
  const navigate = useNavigate();

  return (
    <Layout>
        <Breadcrumb className="mb-6">
          <BreadcrumbList className="text-base">
            <BreadcrumbItem>
              <BreadcrumbLink 
                href="/dashboard"
                className="text-blue-500/80 hover:text-blue-600 transition-colors"
              >
                Dashboard
              </BreadcrumbLink>
            </BreadcrumbItem>

            <BreadcrumbSeparator className="text-blue-600 text-lg" />

            <BreadcrumbItem>
              <BreadcrumbPage className="font-medium text-blue-600 text-base">
                Settings
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      <PageWrapper>
        <div className="min-h-screen bg-gray-50 p-6 md:p-8">
          {/* Header */}
          <div className="mb-8 flex items-center space-x-4">
            <div className="p-3 bg-gray-100 rounded-xl">
              <SettingsIcon className="w-8 h-8 text-gray-600" />
            </div>
            <div>
              <h1 className="text-3xl font-semibold text-gray-800">Settings</h1>
              <p className="text-base text-gray-500">Manage system configuration and preferences</p>
            </div>
          </div>

          {/* Settings Grid - 2x2 Layout */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 max-w-6xl mx-auto">
            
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

          </div>    
        </div>
      </PageWrapper>
    </Layout>
  );
};
export default Settings;