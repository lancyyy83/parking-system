import { useEffect, useState } from 'react';
import { Clock, type LucideIcon } from 'lucide-react';

interface PageHeaderProps {
  title: string;
  description: string;
  icon: LucideIcon;
  iconColor: string;
}

export const PageHeader = ({ title, description, icon: Icon, iconColor }: PageHeaderProps) => {
  const [time, setTime] = useState(new Date());
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);

    // ✅ trigger animation after mount
    setIsLoaded(true);

    return () => clearInterval(timer);
  }, []);

  return (
    <div
      className={`w-full max-w-8xl mx-auto mb-8 transition-all duration-700 ${isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'
        }`}
    >
      <div className="flex items-center gap-4">

        {/* ICON */}
        <div className={`p-4 bg-gradient-to-br ${iconColor} rounded-2xl shadow-lg items-center justify-center`}>
          <Icon className="w-7 h-7 text-white" />
        </div>

        {/* TITLE */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-1">
            {title}
          </h1>
          <p className="text-gray-600">
            {description}
          </p>
        </div>

        {/* CLOCK */}
        <div className="ml-auto flex items-center gap-3 bg-gradient-to-br from-blue-50 to-white px-4 py-2 rounded-lg border border-blue-200 shadow-md">
          <Clock className="text-blue-600" size={18} />
          <span className="font-mono font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
            {time.toLocaleTimeString()}
          </span>
        </div>

      </div>
    </div>
  );
};