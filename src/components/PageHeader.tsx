import { useEffect, useState } from 'react';
import { Clock, type LucideIcon } from 'lucide-react';

interface PageHeaderProps {
  title: string;
  description: string;
  icon: LucideIcon;
  iconColor: string; // Tailwind gradient classes
}

export const PageHeader = ({ title, description, icon: Icon, iconColor }: PageHeaderProps) => {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="mb-8 flex items-center space-x-4 animate-in fade-in slide-in-from-left duration-500">
      <div className={`p-3 bg-gradient-to-br ${iconColor} rounded-xl shadow-md`}>
        <Icon className="w-8 h-8 text-white" />
      </div>
      <div>
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight mb-1">{title}</h1>
        <p className="text-gray-500 text-sm">{description}</p>
      </div>
      <div className="ml-auto flex items-center gap-3 bg-white px-4 py-2 rounded-lg border border-blue-100 shadow-sm">
        <Clock className="text-blue-600" size={18} />
        <span className="font-mono font-bold text-blue-700">{time.toLocaleTimeString()}</span>
      </div>
    </div>
  );
};