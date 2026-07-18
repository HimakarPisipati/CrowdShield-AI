import { useState, useEffect } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { api } from '../lib/api';
import { LayoutDashboard, BarChart3, Map, Camera, Upload, ShieldAlert, Settings, Info } from 'lucide-react';

const navItems = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Analytics', path: '/analytics', icon: BarChart3 },
  { name: 'Heatmap', path: '/heatmap', icon: Map },
  { name: 'Live Camera', path: '/live-camera', icon: Camera },
  { name: 'Video Upload', path: '/video-upload', icon: Upload },
  { name: 'Synthetic Sentinel', path: '/synthetic-sentinel', icon: ShieldAlert },
  { name: 'Settings', path: '/settings', icon: Settings },
  { name: 'About', path: '/about', icon: Info },
];

export const DashboardLayout = () => {
  const [isMonitoring, setIsMonitoring] = useState(false);

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await api.get('/camera/status');
        setIsMonitoring(res.data.is_running);
      } catch (err) {
        setIsMonitoring(false);
      }
    };
    
    // Initial check
    checkStatus();
    
    // Poll every 5 seconds
    const interval = setInterval(checkStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex h-screen w-full bg-background">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-card flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-border">
          <ShieldAlert className="w-6 h-6 text-primary mr-3" />
          <h1 className="font-bold text-lg text-foreground tracking-tight">CrowdShield AI</h1>
        </div>
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center px-3 py-2.5 text-sm font-medium rounded-md transition-colors ${
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                }`
              }
            >
              <item.icon className="w-5 h-5 mr-3 flex-shrink-0" />
              {item.name}
            </NavLink>
          ))}
        </nav>

      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 border-b border-border bg-card/50 backdrop-blur-sm flex items-center justify-between px-8 sticky top-0 z-10">
          <h2 className="text-lg font-semibold text-foreground">Overview</h2>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="relative flex h-3 w-3">
                {isMonitoring && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                )}
                <span className={`relative inline-flex rounded-full h-3 w-3 ${isMonitoring ? 'bg-red-500' : 'bg-muted-foreground'}`}></span>
              </span>
              <span className="text-sm font-medium text-muted-foreground">
                {isMonitoring ? 'Live Monitoring Active' : 'Monitoring Offline'}
              </span>
            </div>
          </div>
        </header>
        <div className="flex-1 overflow-auto p-8 bg-background">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
};
