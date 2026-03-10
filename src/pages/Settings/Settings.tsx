import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout'
import PageWrapper from '@/components/PageWrapper';
import { History, Users, Settings as SettingsIcon, ArrowRight} from 'lucide-react';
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
        <Breadcrumb className="mb-4">
          <BreadcrumbList className="text-sm">
            <BreadcrumbItem>
              <BreadcrumbLink 
                href="/dashboard"
                className="text-blue-500/80 hover:text-blue-600 transition-colors"
              >
                Dashboard
              </BreadcrumbLink>
            </BreadcrumbItem>

            <BreadcrumbSeparator className="text-blue-600" />

            <BreadcrumbItem>
              <BreadcrumbPage className="font-medium text-blue-600">
                Settings
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      <PageWrapper>
      <div className="min-h-screen bg-gray-50">
        {/* Settings Grid - Two Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Account Trails Card */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-50 rounded-lg">
                  <History className="w-5 h-5 text-blue-600" />
                </div>
                <h2 className="text-lg font-semibold text-gray-800">
                  Audit Trails
                </h2>
              </div>
              <SettingsIcon className="w-4 h-4 text-gray-400" />
            </div>
            
            <p className="text-gray-600 text-sm mb-6">
              Track all account activities, audit logs, and transaction histories.
              Monitor system access and changes made to records.
            </p>
            
            <Link 
              to="/settings/audit-trails"
              className="bg-black hover:bg-gray-800 text-white px-6 py-2.5 rounded-md text-sm font-medium transition-colors inline-flex items-center"
            >
              Configure Audit Trails
              <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
          </div>

          {/* Users Card */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-purple-50 rounded-lg">
                  <Users className="w-5 h-5 text-purple-600" />
                </div>
                <h2 className="text-lg font-semibold text-gray-800">
                  Users
                </h2>
              </div>
              <SettingsIcon className="w-4 h-4 text-gray-400" />
            </div>
            
            <p className="text-gray-600 text-sm mb-6">
              Manage users, roles, and permissions within the system. 
              Control access levels and user assignments.
            </p>
            
            <Link 
              to="/settings/users"
              className="bg-black hover:bg-gray-800 text-white px-6 py-2.5 rounded-md text-sm font-medium transition-colors inline-flex items-center"
            >
              Manage Users
              <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
          </div>

        </div>
      </div>
      </PageWrapper>
    </Layout>
    
  );
};

export default Settings;