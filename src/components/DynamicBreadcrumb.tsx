import { Link, useLocation } from 'react-router-dom';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

const DynamicBreadcrumb = () => {
  const location = useLocation();
  const pathnames = location.pathname.split('/').filter((x) => x);

  const formatLabel = (str: string) => {
    return str.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  };

  if (location.pathname === '/dashboard') return <div className="h-6 mb-4" />;

  return (
    <Breadcrumb className="mb-4">
      <BreadcrumbList className="text-sm">
        <BreadcrumbItem>
        
          <BreadcrumbLink asChild>
            <Link to="/dashboard" className="text-blue-500/80 hover:text-blue-600 transition-colors">
              Dashboard
            </Link>
          </BreadcrumbLink>
        </BreadcrumbItem>

        {pathnames.map((value, index) => {
          const last = index === pathnames.length - 1;
          const to = `/${pathnames.slice(0, index + 1).join('/')}`;
          if (value === 'dashboard') return null;

          return (
            <div key={to} className="flex items-center gap-2">
              <BreadcrumbSeparator className="text-blue-600/30" />
              <BreadcrumbItem>
                {last ? (
                  <BreadcrumbPage className="font-medium text-blue-600">{formatLabel(value)}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link to={to} className="text-blue-500/80 hover:text-blue-600">{formatLabel(value)}</Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </div>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
};

export default DynamicBreadcrumb;