import { useState, useEffect, useRef } from 'react';
import { Play, Square, Map, AlertCircle, Activity } from 'lucide-react';
import { api, WS_BASE_URL } from '../lib/api';

export const Heatmap = () => {
  const [isActive, setIsActive] = useState(false);
  const [frameData, setFrameData] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const [heatmapData, setHeatmapData] = useState({
    density: 0,
    count: 0,
    status: 'Initializing stream...'
  });

  const wsRef = useRef<WebSocket | null>(null);

  const connectWebSocket = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const ws = new WebSocket(`${WS_BASE_URL}/stream`);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.error) {
          setError(data.error);
          setIsActive(false);
          return;
        }
        if (data.finished) {
          setIsActive(false);
          setFrameData(null);
          return;
        }
        if (data.frame) {
          setFrameData(data.frame);
          setIsActive(true);
        }
        if (data.metrics) {
          setHeatmapData({
            density: Math.round((data.metrics.density || 0) * 100),
            count: data.metrics.people_count || 0,
            status: 'Stream Active'
          });
        }
      } catch (e) {
        console.error("Failed to parse websocket message", e);
      }
    };

    ws.onerror = () => {
      setIsActive(false);
    };

    ws.onclose = () => {
      setIsActive(false);
    };
  };

  useEffect(() => {
    connectWebSocket();

    // Cleanup on unmount
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, []);

  const startStream = async () => {
    try {
      setError(null);
      // Ensure backend starts processing webcam/video 0
      await api.post('/camera/start', { source: "0" });
      connectWebSocket();
    } catch (err: any) {
      console.error("Failed to start heatmap stream", err);
      setError(err.response?.data?.detail || "Failed to start stream.");
      setIsActive(false);
    }
  };

  const stopStream = async () => {
    try {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      await api.post('/camera/stop');
      setIsActive(false);
      setFrameData(null);
    } catch (err) {
      console.error("Failed to stop stream", err);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Spatial Heatmap</h2>
        <p className="text-muted-foreground">Real-time crowd density visualization and accumulation tracking.</p>
      </div>

      {error && (
        <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1">
          <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden flex flex-col">
            <div className="p-4 border-b border-border flex items-center justify-between bg-muted/50">
              <div className="flex items-center gap-2">
                <Map className="w-5 h-5 text-muted-foreground" />
                <span className="font-medium text-foreground">Heatmap Overlay (Source: 0)</span>
              </div>
              <div className="flex items-center gap-2">
                {isActive && (
                  <span className="flex items-center gap-2 text-sm text-emerald-500 font-medium">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                    </span>
                    LIVE
                  </span>
                )}
              </div>
            </div>
            
            <div className="aspect-video bg-black flex items-center justify-center relative overflow-hidden">
              {!isActive && !frameData ? (
                <div className="text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-secondary/50 flex items-center justify-center mx-auto">
                    <Map className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground text-sm font-medium">Stream is offline. Click Start below.</p>
                </div>
              ) : frameData ? (
                <img 
                  src={frameData} 
                  alt="Live Heatmap Stream" 
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="text-muted-foreground text-sm animate-pulse">Initializing stream...</div>
              )}

              {/* Decorative scanline overlay */}
              {isActive && (
                <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0),rgba(255,255,255,0.02)_50%,rgba(255,255,255,0))] bg-[length:100%_4px] opacity-20"></div>
              )}
            </div>
            
            <div className="p-4 border-t border-border flex justify-end gap-3">
              <button 
                onClick={stopStream}
                disabled={!isActive}
                className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed bg-secondary text-secondary-foreground hover:bg-secondary/80"
              >
                <Square className="w-4 h-4" /> Stop Heatmap
              </button>
              <button 
                onClick={startStream}
                disabled={isActive}
                className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
              >
                <Play className="w-4 h-4" /> Start Heatmap
              </button>
            </div>
          </div>
        </div>
        
        {isActive && (
          <div className="w-full lg:w-80 flex flex-col gap-4">
             <div className="p-4 bg-card rounded-xl border border-border shadow-sm">
               <div className="flex items-center gap-2 mb-1">
                 <Activity className="w-4 h-4 text-muted-foreground" />
                 <p className="text-sm font-medium text-muted-foreground">Spatial Density</p>
               </div>
               <p className="text-3xl font-bold text-foreground">{heatmapData.density}%</p>
               <div className="w-full bg-secondary h-2 mt-3 rounded-full overflow-hidden">
                 <div 
                   className={`h-full transition-all duration-500 ease-out ${heatmapData.density > 75 ? 'bg-destructive' : heatmapData.density > 50 ? 'bg-amber-500' : 'bg-primary'}`} 
                   style={{ width: `${Math.min(100, heatmapData.density)}%` }}
                 />
               </div>
             </div>
             
             <div className="p-4 bg-card rounded-xl border border-border shadow-sm">
               <p className="text-sm font-medium text-muted-foreground mb-1">Current Population</p>
               <p className="text-3xl font-bold text-foreground">{heatmapData.count}</p>
             </div>

             <div className="p-4 bg-secondary/30 rounded-xl border border-border">
               <p className="text-xs font-medium text-muted-foreground mb-2">LEGEND</p>
               <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-foreground">
                    <span className="w-3 h-3 rounded-sm bg-red-600 block"></span>
                    High Density / Dwell Time
                  </div>
                  <div className="flex items-center gap-2 text-xs text-foreground">
                    <span className="w-3 h-3 rounded-sm bg-yellow-400 block"></span>
                    Medium Activity
                  </div>
                  <div className="flex items-center gap-2 text-xs text-foreground">
                    <span className="w-3 h-3 rounded-sm bg-blue-500 block"></span>
                    Low Activity
                  </div>
               </div>
             </div>
          </div>
        )}
      </div>
    </div>
  );
};
