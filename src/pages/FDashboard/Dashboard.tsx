import Layout from '../../components/Layout';

const Dashboard = () => {
  return (
    <Layout>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Simple Stats Cards */}
        <div className="bg-white p-6 rounded-xl shadow-sm border-l-4 border-blue-500">
          <h3 className="text-gray-500 text-sm font-medium">Total Spots</h3>
          <p className="text-2xl font-bold">150</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border-l-4 border-green-500">
          <h3 className="text-gray-500 text-sm font-medium">Available Now</h3>
          <p className="text-2xl font-bold">42</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border-l-4 border-red-500">
          <h3 className="text-gray-500 text-sm font-medium">Occupied</h3>
          <p className="text-2xl font-bold">108</p>
        </div>
      </div>

      <div className="mt-8 bg-white p-6 rounded-xl shadow-sm border">
        <h2 className="text-lg font-semibold mb-4">Recent Activity</h2>
        <p className="text-gray-600">No recent transactions to display.</p>
      </div>
    </Layout>
  );
};

export default Dashboard;