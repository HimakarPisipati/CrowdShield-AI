import { useState, useEffect } from 'react';
import { Save, Sliders, AlertCircle, CheckCircle2, Activity } from 'lucide-react';
import { api } from '../lib/api';

interface SettingsData {
  confidence_threshold: number;
  iou_threshold: number;
  risk_threshold: number;
  frame_skipping: number;
}

export const Settings = () => {
  const [settings, setSettings] = useState<SettingsData>({
    confidence_threshold: 0.25,
    iou_threshold: 0.45,
    risk_threshold: 60.0,
    frame_skipping: 2
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setIsLoading(true);
      const response = await api.get('/settings');
      setSettings(response.data);
    } catch (err: any) {
      console.error('Failed to fetch settings', err);
      setStatus({ type: 'error', message: 'Failed to load configuration.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      setStatus(null);
      await api.post('/settings', settings);
      setStatus({ type: 'success', message: 'Settings successfully updated.' });
      
      // Auto-hide success message after 3 seconds
      setTimeout(() => setStatus(null), 3000);
    } catch (err: any) {
      console.error('Failed to update settings', err);
      setStatus({ type: 'error', message: err.response?.data?.detail || 'Failed to save configuration.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleChange = (key: keyof SettingsData, value: number) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">System Configuration</h2>
        <p className="text-muted-foreground">Adjust CV model thresholds and risk analysis parameters.</p>
      </div>

      {status && (
        <div className={`p-4 rounded-lg flex items-start gap-3 border ${status.type === 'error' ? 'bg-destructive/10 border-destructive/20' : 'bg-emerald-500/10 border-emerald-500/20'}`}>
          {status.type === 'error' ? (
            <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
          )}
          <p className={`text-sm ${status.type === 'error' ? 'text-destructive' : 'text-emerald-500'}`}>{status.message}</p>
        </div>
      )}

      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
        <div className="p-6 space-y-8">
          
          {/* Section: CV Thresholds */}
          <div className="space-y-6">
            <div className="flex items-center gap-2 border-b border-border pb-2">
              <Sliders className="w-5 h-5 text-primary" />
              <h3 className="text-lg font-semibold text-foreground">Computer Vision Models</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-sm font-medium text-foreground">Confidence Threshold</label>
                  <span className="text-sm font-bold text-primary">{settings.confidence_threshold.toFixed(2)}</span>
                </div>
                <input 
                  type="range" 
                  min="0.01" max="1.0" step="0.01" 
                  value={settings.confidence_threshold}
                  onChange={(e) => handleChange('confidence_threshold', parseFloat(e.target.value))}
                  className="w-full accent-primary"
                />
                <p className="text-xs text-muted-foreground">Minimum confidence score required for YOLO to accept a bounding box.</p>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-sm font-medium text-foreground">IOU Threshold</label>
                  <span className="text-sm font-bold text-primary">{settings.iou_threshold.toFixed(2)}</span>
                </div>
                <input 
                  type="range" 
                  min="0.01" max="1.0" step="0.01" 
                  value={settings.iou_threshold}
                  onChange={(e) => handleChange('iou_threshold', parseFloat(e.target.value))}
                  className="w-full accent-primary"
                />
                <p className="text-xs text-muted-foreground">Intersection Over Union threshold used for Non-Maximum Suppression (NMS).</p>
              </div>
            </div>
          </div>

          {/* Section: Risk & Performance */}
          <div className="space-y-6">
            <div className="flex items-center gap-2 border-b border-border pb-2 pt-4">
              <Activity className="w-5 h-5 text-primary" />
              <h3 className="text-lg font-semibold text-foreground">Risk Engine & Performance</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-sm font-medium text-foreground">Risk Escalation Threshold</label>
                  <span className="text-sm font-bold text-destructive">{settings.risk_threshold.toFixed(1)}%</span>
                </div>
                <input 
                  type="range" 
                  min="1" max="100" step="1" 
                  value={settings.risk_threshold}
                  onChange={(e) => handleChange('risk_threshold', parseFloat(e.target.value))}
                  className="w-full accent-destructive"
                />
                <p className="text-xs text-muted-foreground">Score (0-100) at which alerts escalate to High/Critical state.</p>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-sm font-medium text-foreground">Frame Skipping (Optimization)</label>
                  <span className="text-sm font-bold text-primary">{settings.frame_skipping} frames</span>
                </div>
                <input 
                  type="range" 
                  min="0" max="10" step="1" 
                  value={settings.frame_skipping}
                  onChange={(e) => handleChange('frame_skipping', parseInt(e.target.value))}
                  className="w-full accent-primary"
                />
                <p className="text-xs text-muted-foreground">Number of frames to skip between inferences to reduce CPU/GPU load.</p>
              </div>
            </div>
          </div>
          
        </div>
        
        <div className="p-4 border-t border-border bg-muted/20 flex justify-end">
          <button 
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-2 px-6 py-2.5 rounded-lg font-medium text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
          >
            {isSaving ? (
              <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <Save className="w-4 h-4" />
            )}
            Save Configuration
          </button>
        </div>
      </div>
    </div>
  );
};
