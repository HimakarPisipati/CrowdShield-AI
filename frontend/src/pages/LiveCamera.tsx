import { useState, useEffect, useRef } from 'react';
import { Play, Square, Video, AlertCircle } from 'lucide-react';
import { api, WS_BASE_URL } from '../lib/api';

export const LiveCamera = () => {
  const [isActive, setIsActive] = useState(false);
  const [frameData, setFrameData] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const [liveData, setLiveData] = useState({
    count: 0,
    riskLevel: 'Safe',
    riskScore: 0,
    reason: 'Initializing stream...'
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
        if (data.metrics && data.risk) {
          setLiveData({
            count: data.metrics.people_count || 0,
            riskLevel: data.risk.risk_level || 'Safe',
            riskScore: data.risk.risk_score || 0,
            reason: data.reason || 'Normal conditions'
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

  const startCamera = async () => {
    try {
      setError(null);
      // Inform backend to start processing webcam 0
      await api.post('/camera/start', { source: "0" });
      connectWebSocket();
    } catch (err: any) {
      console.error("Failed to start camera", err);
      setError(err.response?.data?.detail || "Failed to start camera stream.");
      setIsActive(false);
    }
  };

  const stopCamera = async () => {
    try {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      await api.post('/camera/stop');
      setIsActive(false);
      setFrameData(null);
    } catch (err) {
      console.error("Failed to stop camera", err);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Live Camera</h2>
        <p className="text-muted-foreground">Monitor real-time crowd dynamics from your webcam.</p>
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
                <Video className="w-5 h-5 text-muted-foreground" />
                <span className="font-medium text-foreground">Camera Feed (Source: 0)</span>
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
            
            <div className="aspect-video bg-black flex items-center justify-center relative">
              {!isActive && !frameData ? (
                <div className="text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-secondary/50 flex items-center justify-center mx-auto">
                    <Video className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground text-sm font-medium">Camera is offline. Click Start below.</p>
                </div>
              ) : frameData ? (
                <img 
                  src={frameData} 
                  alt="Live Camera Stream" 
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="text-muted-foreground text-sm animate-pulse">Initializing stream...</div>
              )}
            </div>
            
            <div className="p-4 border-t border-border flex justify-end gap-3">
              <button 
                onClick={stopCamera}
                disabled={!isActive}
                className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed bg-secondary text-secondary-foreground hover:bg-secondary/80"
              >
                <Square className="w-4 h-4" /> Stop Camera
              </button>
              <button 
                onClick={startCamera}
                disabled={isActive}
                className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
              >
                <Play className="w-4 h-4" /> Start Camera
              </button>
            </div>
          </div>
        </div>
        
        {isActive && (
          <div className="w-full lg:w-80 flex flex-col gap-4">
             <div className="p-4 bg-card rounded-xl border border-border shadow-sm">
               <p className="text-sm font-medium text-muted-foreground mb-1">Crowd Count</p>
               <p className="text-3xl font-bold text-foreground">{liveData.count}</p>
             </div>
             
             <div className={`p-4 rounded-xl border shadow-sm ${liveData.riskLevel === 'High' || liveData.riskLevel === 'Critical' ? 'bg-destructive/10 border-destructive/50 text-destructive' : liveData.riskLevel === 'Moderate' ? 'bg-amber-500/10 border-amber-500/50 text-amber-500' : 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500'}`}>
               <p className="text-sm font-medium mb-1 opacity-80">Risk Level</p>
               <p className="text-3xl font-bold">{liveData.riskLevel}</p>
               <p className="text-xs font-medium mt-2 opacity-80">{liveData.reason}</p>
             </div>
             
             <div className="p-4 bg-card rounded-xl border border-border shadow-sm">
               <p className="text-sm font-medium text-muted-foreground mb-1">Risk Score</p>
               <p className="text-3xl font-bold text-foreground">{liveData.riskScore}%</p>
             </div>
          </div>
        )}
      </div>
    </div>
  );
};
