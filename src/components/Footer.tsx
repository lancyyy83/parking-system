const Footer = () => {
  return (
    /* mt-20 provides a massive gap from the last dashboard element */
    <footer className="mt-auto w-full pt-20 pb-10">
      <div className="border-t border-gray-200 pt-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 px-2">
          
          {/* Left Side: Clean Branding */}
          <div className="flex items-center gap-4">
            <p className="text-[11px] font-black text-gray-400 uppercase tracking-[0.2em]">
              © 2026 NKTIpark Administrator
            </p>
            <span className="h-3 w-px bg-gray-200 hidden md:block" />
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tight">
              All Systems Operational
            </p>
          </div>

          {/* Right Side: Technical Specs */}
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-black text-gray-300 uppercase tracking-widest">Build</span>
              <span className="text-[10px] px-2 py-0.5 bg-gray-50 text-gray-500 rounded border border-gray-100 font-mono font-bold">
                v2.4.0-REL
              </span>
            </div>
            
            <div className="flex gap-6">
              <button className="text-[10px] font-black text-gray-400 uppercase tracking-widest hover:text-blue-600 transition-colors">
                Support
              </button>
              <button className="text-[10px] font-black text-gray-400 uppercase tracking-widest hover:text-blue-600 transition-colors">
                Security
              </button>
            </div>
          </div>

        </div>
      </div>
    </footer>
  );
};

export default Footer;