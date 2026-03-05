import { Github, Globe, Mail } from 'lucide-react';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-auto w-full border-t bg-white py-6">
      <div className="flex flex-col items-center justify-between gap-4 px-8 md:flex-row">
        {/* Copyright Section */}
        <div className="text-sm text-slate-500">
          © {currentYear} <span className="font-semibold text-slate-800">PARKsys</span>. All rights reserved.
        </div>

        {/* Links Section */}
        <div className="flex items-center gap-6 text-sm font-medium text-slate-600">
          <a href="#" className="hover:text-blue-600 transition-colors">Privacy Policy</a>
          <a href="#" className="hover:text-blue-600 transition-colors">Terms of Service</a>
          <a href="#" className="hover:text-blue-600 transition-colors">Support</a>
        </div>

        {/* Social/Link Icons */}
        <div className="flex items-center gap-4 text-slate-400">
          <a href="https://github.com/Nieef" target="_blank" rel="noreferrer" className="hover:text-slate-800">
            <Github size={18} />
          </a>
          <a href="#" className="hover:text-slate-800">
            <Globe size={18} />
          </a>
          <a href="mailto:support@parkit.com" className="hover:text-slate-800">
            <Mail size={18} />
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;