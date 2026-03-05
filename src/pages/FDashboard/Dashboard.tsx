const Dashboard = () => {
  return (
      <div className="p-6 bg-gray-50 min-h-screen">
        
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
          <p className="text-gray-500 text-sm">
            Overview of parking space status
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          
          <div className="bg-white p-6 rounded-2xl shadow-md border-l-4 border-blue-500 hover:shadow-lg transition">
            <h3 className="text-gray-500 text-sm font-medium">
              Total Spots
            </h3>
            <p className="text-3xl font-bold text-gray-800 mt-2">
              150
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-md border-l-4 border-green-500 hover:shadow-lg transition">
            <h3 className="text-gray-500 text-sm font-medium">
              Available Now
            </h3>
            <p className="text-3xl font-bold text-green-600 mt-2">
              42
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-md border-l-4 border-red-500 hover:shadow-lg transition">
            <h3 className="text-gray-500 text-sm font-medium">
              Occupied
            </h3>
            <p className="text-3xl font-bold text-red-600 mt-2">
              108
            </p>
          </div>

        </div>

        {/* Recent Activity */}
        <div className="mt-10 bg-white p-6 rounded-2xl shadow-md">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">
            Recent Activity
          </h2>
          <p className="text-gray-500">
            No recent transactions to display.
          </p>
        </div>

      </div>
  );
};

export default Dashboard;