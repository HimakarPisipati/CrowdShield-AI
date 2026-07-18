import { useState, useCallback, useRef, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, FileVideo, Play, Square, AlertCircle, Loader2 } from 'lucide-react';
import { api, WS_BASE_URL } from '../lib/api';

export const VideoUpload = () => {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [frameData, setFrameData] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progressText, setProgressText] = useState<string>('');
  
  const [liveData, setLiveData] = useState({
    count: 0,
    riskLevel: 'Safe',
    riskScore: 0,
    reason: 'Initializing stream...'
  });
  
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    return () => {
      stopProcessing();
    };
  }, []);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setError(null);
      // Reset stream if a new file is chosen
      stopProcessing();
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'video/*': ['.mp4', '.avi', '.mov', '.mkv']
    },
    maxFiles: 1,
    disabled: uploading || isActive
  });

  const handleProcessVideo = async () => {
    if (!file) return;

    try {
      setError(null);
      setUploading(true);
      setProgressText('Uploading video to server...');

      // 1. Upload the video
      const formData = new FormData();
      formData.append('file', file);

      const uploadRes = await api.post('/video/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      const serverFilepath = uploadRes.data.filepath;
      setProgressText('Starting AI detection engine...');

      // 2. Start the camera processing thread with the uploaded video
      await api.post('/camera/start', { source: serverFilepath });
      
      setIsActive(true);
      setUploading(false);
      setProgressText('');

      // 3. Connect to WebSocket to get the processed frames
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
            setProgressText('Video processing completed.');
            return;
          }
          if (data.frame) {
            setFrameData(data.frame);
          }
          if (data.metrics && data.risk) {
            setLiveData({
              count: data.metrics.people_count || 0,
              riskLevel: data.risk.risk_level || 'Safe',
              riskScore: data.risk.risk_score || 0,
              reason: data.risk.risk_level === 'High' || data.risk.risk_level === 'Critical' ? 'Critical density reached' : 'Normal conditions'
            });
          }
        } catch (e) {
          console.error("Failed to parse websocket message", e);
        }
      };

      ws.onerror = () => {
        setError("WebSocket connection error. Stream interrupted.");
        setIsActive(false);
      };

      ws.onclose = () => {
        setIsActive(false);
      };

    } catch (err: any) {
      console.error("Failed to process video", err);
      setError(err.response?.data?.detail || "An error occurred during video processing.");
      setUploading(false);
      setIsActive(false);
      setProgressText('');
    }
  };

  const stopProcessing = async () => {
    try {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      if (isActive) {
        await api.post('/camera/stop');
      }
      setIsActive(false);
      setFrameData(null);
      setProgressText('');
    } catch (err) {
      console.error("Failed to stop video processing", err);
    }
  };

  const cancelSelection = () => {
    stopProcessing();
    setFile(null);
    setError(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Video Upload</h2>
        <p className="text-muted-foreground">Upload pre-recorded footage for CrowdShield AI analysis.</p>
      </div>

      {error && (
        <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      {!isActive && !frameData && (
        <div 
          {...getRootProps()} 
          className={`border-2 border-dashed rounded-xl p-12 flex flex-col items-center justify-center text-center transition-colors cursor-pointer bg-card
            ${isDragActive ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50 hover:bg-accent/50'}
            ${(uploading || isActive) ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          <input {...getInputProps()} />
          
          <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-6">
            <UploadCloud className="w-8 h-8" />
          </div>
          
          <h3 className="text-xl font-semibold mb-2 text-foreground">
            {isDragActive ? 'Drop video here...' : 'Drag & drop your video file'}
          </h3>
          <p className="text-muted-foreground mb-6 max-w-sm">
            Supported formats: MP4, AVI, MOV, MKV. The video will be processed by our YOLOv11 engine.
          </p>
          
          <button 
            type="button"
            className="px-6 py-2.5 bg-secondary text-secondary-foreground font-medium rounded-lg hover:bg-secondary/80 transition-colors"
            disabled={uploading || isActive}
          >
            Browse Files
          </button>
        </div>
      )}

      {file && (
        <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 border-b border-border flex items-center justify-between bg-muted/50">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 text-primary rounded-lg">
                <FileVideo className="w-5 h-5" />
              </div>
              <div>
                <p className="font-medium text-foreground text-sm">{file.name}</p>
                <p className="text-xs text-muted-foreground">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
              </div>
            </div>
            {isActive && (
               <span className="flex items-center gap-2 text-sm text-emerald-500 font-medium px-3 py-1 bg-emerald-500/10 rounded-full">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  Processing
               </span>
            )}
          </div>

          {(isActive || frameData) && (
             <div className="p-4 border-b border-border grid grid-cols-1 lg:grid-cols-3 gap-4">
               <div className="lg:col-span-2 aspect-video bg-black rounded-lg overflow-hidden flex items-center justify-center relative">
                 {frameData ? (
                    <img 
                      src={frameData} 
                      alt="Processed Video Stream" 
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-muted-foreground space-y-4">
                      <Loader2 className="w-8 h-8 animate-spin text-primary" />
                      <p className="text-sm font-medium animate-pulse">{progressText || 'Initializing stream...'}</p>
                    </div>
                  )}
               </div>

               <div className="space-y-4">
                 <div className="p-4 bg-muted/30 rounded-lg border border-border">
                   <p className="text-sm font-medium text-muted-foreground mb-1">Crowd Count</p>
                   <p className="text-3xl font-bold text-foreground">{liveData.count}</p>
                 </div>
                 
                 <div className={`p-4 rounded-lg border ${liveData.riskLevel === 'High' || liveData.riskLevel === 'Critical' ? 'bg-destructive/10 border-destructive/50 text-destructive' : liveData.riskLevel === 'Moderate' ? 'bg-amber-500/10 border-amber-500/50 text-amber-500' : 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500'}`}>
                   <p className="text-sm font-medium mb-1 opacity-80">Risk Level</p>
                   <p className="text-3xl font-bold">{liveData.riskLevel}</p>
                   <p className="text-xs font-medium mt-2 opacity-80">{liveData.reason}</p>
                 </div>
                 
                 <div className="p-4 bg-muted/30 rounded-lg border border-border">
                   <p className="text-sm font-medium text-muted-foreground mb-1">Risk Score</p>
                   <p className="text-3xl font-bold text-foreground">{liveData.riskScore}%</p>
                 </div>
               </div>
             </div>
          )}

          <div className="p-4 border-t border-border flex justify-between items-center bg-card">
             <div className="text-sm text-muted-foreground font-medium flex items-center gap-2">
                {uploading && <Loader2 className="w-4 h-4 animate-spin text-primary" />}
                {progressText}
             </div>
             <div className="flex items-center gap-3">
                <button 
                  onClick={cancelSelection}
                  disabled={uploading}
                  className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
                >
                  {isActive ? 'Close Video' : 'Cancel'}
                </button>
                
                {isActive ? (
                  <button 
                    onClick={stopProcessing}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors bg-secondary text-secondary-foreground hover:bg-secondary/80"
                  >
                    <Square className="w-4 h-4" /> Stop
                  </button>
                ) : (
                  <button 
                    onClick={handleProcessVideo}
                    disabled={uploading}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
                  >
                    <Play className="w-4 h-4" /> Process Video
                  </button>
                )}
             </div>
          </div>
        </div>
      )}
    </div>
  );
};
