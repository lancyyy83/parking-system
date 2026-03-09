import { User, Bell, Search } from 'lucide-react';

const Navbar = () => {
  const user = JSON.parse(localStorage.getItem('user') || '{"name": "Admin User"}');

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 sticky top-0 z-30">
      {/* Left side spacer or search */}
      <div className="flex items-center text-gray-400">
        <Search size={18} className="mr-2" />
        <span className="text-sm hidden md:block">Search for tickets, plates...</span>
      </div>
      
      {/* Right side Profile */}
      <div className="flex items-center gap-5">
        <button className="relative text-gray-400 hover:text-gray-600 transition-colors">
          <Bell size={20} />
          <span className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
        </button>
        
        <div className="h-8 w-[1px] bg-gray-200 mx-1"></div>

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-gray-900 leading-none">{user.name}</p>
            <p className="text-[11px] text-gray-500 mt-1 uppercase font-medium">Administrator</p>
          </div>
          <div className="w-10 h-10 bg-gray-100 border border-gray-200 rounded-full flex items-center justify-center text-gray-600 shadow-sm">
            <User size={20} />
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;