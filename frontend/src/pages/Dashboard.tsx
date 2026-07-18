import { useState, useEffect } from 'react';
import { Users, AlertTriangle, Activity, ShieldCheck } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { api, WS_BASE_URL } from '../lib/api';

export const Dashboard = () => {
  const [liveData, setLiveData] = useState({
    count: 0,
    riskLevel: 'SAFE',
    riskScore: 0,
    isActive: false,
    reason: 'Waiting for camera feed...'
  });

  const [chartData, setChartData] = useState<any[]>([]);

  // Fetch initial historical data
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const response = await api.get('/analytics');
        const formattedData = response.data.map((item: any) => ({
          time: new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          count: item.people_count,
          risk: item.risk_score
        }));
        setChartData(formattedData);
      } catch (error) {
        console.error("Failed to fetch historical analytics", error);
      }
    };
    fetchHistory();
  }, []);

  // Connect to WebSocket for real-time updates
  useEffect(() => {
    const ws = new WebSocket(`${WS_BASE_URL}/stream`);

    ws.onopen = () => {
      console.log('Connected to WebSocket stream');
      setLiveData((prev) => ({ ...prev, isActive: false, reason: 'Connected, waiting for active stream...' }));
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.finished) {
          setLiveData((prev) => ({ ...prev, isActive: false, reason: 'Stream finished' }));
          return;
        }
        if (data.error) {
          setLiveData((prev) => ({ ...prev, isActive: false, reason: data.error }));
          return;
        }

        const metrics = data.metrics || {};
        const risk = data.risk || {};

        setLiveData({
          count: metrics.people_count || 0,
          riskLevel: risk.risk_level?.toUpperCase() || 'SAFE',
          riskScore: risk.risk_score || 0,
          isActive: true,
          reason: data.reason || 'Normal conditions'
        });

        // Update chart dynamically
        setChartData((prev) => {
          const newData = [...prev, {
            time: new Date(data.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            count: metrics.people_count || 0,
            risk: risk.risk_score || 0
          }];
          // Keep only last 20 data points for live chart performance
          return newData.slice(-20);
        });

      } catch (err) {
        console.error("WebSocket message parsing error:", err);
      }
    };

    ws.onerror = (err) => {
      console.error('WebSocket Error:', err);
      setLiveData((prev) => ({ ...prev, isActive: false, reason: 'Connection error' }));
    };

    ws.onclose = () => {
      console.log('WebSocket connection closed');
      setLiveData((prev) => ({ ...prev, isActive: false, reason: 'Disconnected' }));
    };

    return () => {
      ws.close();
    };
  }, []);

  const getRiskColor = (level: string) => {
    switch (level?.toUpperCase()) {
      case 'CRITICAL':
      case 'HIGH': return 'text-destructive';
      case 'MODERATE': return 'text-amber-500';
      case 'SAFE': return 'text-emerald-500';
      default: return 'text-emerald-500';
    }
  };

  const getRiskBorder = (level: string) => {
    switch (level?.toUpperCase()) {
      case 'CRITICAL':
      case 'HIGH': return 'border-destructive shadow-sm';
      case 'MODERATE': return 'border-amber-500 shadow-sm';
      default: return 'border-border shadow-sm';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Dashboard</h2>
        <p className="text-muted-foreground">Real-time crowd metrics and risk assessment.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric Cards */}
        <div className="p-6 bg-card rounded-xl border border-border shadow-sm flex flex-col">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Total Crowd Count</p>
              <p className="text-3xl font-bold text-foreground">{liveData.count}</p>
            </div>
            <div className="p-2 bg-primary/10 text-primary rounded-lg">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-4 flex items-center">
            <span className="text-primary font-medium flex items-center mr-1">
              <Activity className="w-3 h-3 mr-1"/> Live
            </span>
          </p>
        </div>

        <div className={`p-6 bg-card rounded-xl border flex flex-col relative overflow-hidden ${getRiskBorder(liveData.riskLevel)}`}>
          {(liveData.riskLevel === 'HIGH' || liveData.riskLevel === 'CRITICAL') && (
             <div className="absolute inset-0 bg-destructive/5 animate-pulse rounded-xl"></div>
          )}
          <div className="flex justify-between items-start relative z-10">
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Current Risk Level</p>
              <p className={`text-3xl font-bold ${getRiskColor(liveData.riskLevel)}`}>{liveData.riskLevel}</p>
            </div>
            <div className={`p-2 rounded-lg ${(liveData.riskLevel === 'HIGH' || liveData.riskLevel === 'CRITICAL') ? 'bg-destructive/10 text-destructive' : liveData.riskLevel === 'MODERATE' ? 'bg-amber-500/10 text-amber-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <p className={`text-xs font-medium mt-4 relative z-10 ${getRiskColor(liveData.riskLevel)}`}>{liveData.reason}</p>
        </div>

        <div className="p-6 bg-card rounded-xl border border-border shadow-sm flex flex-col">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">System Status</p>
              <p className={`text-3xl font-bold ${liveData.isActive ? 'text-emerald-500' : 'text-destructive'}`}>
                {liveData.isActive ? 'Active' : 'Offline'}
              </p>
            </div>
            <div className={`p-2 rounded-lg ${liveData.isActive ? 'bg-emerald-500/10 text-emerald-500' : 'bg-destructive/10 text-destructive'}`}>
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-4">
             {liveData.isActive ? 'Connected to stream backend' : 'Waiting for connection...'}
          </p>
        </div>
      </div>

      {/* Main Chart */}
      <div className="p-6 bg-card rounded-xl border border-border shadow-sm">
        <h3 className="text-lg font-semibold text-foreground mb-4">Crowd Density Trend</h3>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorRisk" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--destructive))" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="time" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <Tooltip 
                contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', color: 'hsl(var(--foreground))', borderRadius: '0.5rem' }}
                itemStyle={{ color: 'hsl(var(--foreground))' }}
              />
              <Area type="monotone" dataKey="count" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorCount)" strokeWidth={2} name="People Count" />
              <Area type="monotone" dataKey="risk" stroke="hsl(var(--destructive))" fillOpacity={1} fill="url(#colorRisk)" strokeWidth={2} name="Risk Score" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
