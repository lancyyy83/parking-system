import { Bell, User, Search } from 'lucide-react';

const Navbar = () => {
  return (
    <header className="h-16 border-b bg-white flex items-center justify-between px-8">
      {/* Search Bar */}
      <div className="relative w-96">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input 
          type="text" 
          placeholder="Search spots..." 
          className="w-full pl-10 pr-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Profile & Notifications */}
      <div className="flex items-center gap-6">
        <button className="relative text-slate-600 hover:text-blue-600">
          <Bell size={22} />
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center">3</span>
        </button>
        <div className="flex items-center gap-3 border-l pl-6">
          <div className="text-right">
            <p className="text-sm font-bold">Admin User</p>
            <p className="text-xs text-slate-500">Manager</p>
          </div>
          <div className="w-10 h-10 bg-slate-200 rounded-full flex items-center justify-center">
            <User size={24} className="text-slate-600" />
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;