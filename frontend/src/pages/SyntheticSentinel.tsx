import { useState, useEffect } from 'react';
import { Play, Activity, CheckCircle, AlertTriangle, FileVideo, Loader2 } from 'lucide-react';
import { api } from '../lib/api';

export const SyntheticSentinel = () => {
  const [selectedDataset, setSelectedDataset] = useState<'UMN' | 'MOT20'>('UMN');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [results, setResults] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchLatestResults(selectedDataset);
  }, [selectedDataset]);

  const fetchLatestResults = async (dataset: string) => {
    try {
      setError(null);
      const res = await api.get(`/evaluation/results/${dataset}`);
      if (res.data.data) {
        setResults(res.data.data);
      } else {
        setResults(null);
      }
    } catch (err: any) {
      console.error("Failed to fetch results", err);
      setResults(null);
    }
  };

  const runEvaluation = async () => {
    try {
      setError(null);
      setIsEvaluating(true);
      setResults(null);
      
      const res = await api.post('/evaluation/run', { dataset: selectedDataset });
      if (res.data.status === 'success') {
        setResults(res.data.data);
      }
    } catch (err: any) {
      console.error("Evaluation failed", err);
      setError(err.response?.data?.detail || "Evaluation failed to complete.");
    } finally {
      setIsEvaluating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Synthetic Sentinel</h2>
        <p className="text-muted-foreground">Run benchmark evaluations against standard crowd datasets (UMN & MOT20).</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Controls */}
        <div className="col-span-1 space-y-6">
          <div className="p-6 bg-card border border-border rounded-xl shadow-sm">
            <h3 className="text-lg font-semibold mb-4 text-foreground">Benchmark Control</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">Select Dataset</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setSelectedDataset('UMN')}
                    disabled={isEvaluating}
                    className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors border ${
                      selectedDataset === 'UMN' 
                        ? 'bg-primary text-primary-foreground border-primary' 
                        : 'bg-card text-foreground border-border hover:bg-muted'
                    }`}
                  >
                    UMN (Anomaly)
                  </button>
                  <button
                    onClick={() => setSelectedDataset('MOT20')}
                    disabled={isEvaluating}
                    className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors border ${
                      selectedDataset === 'MOT20' 
                        ? 'bg-primary text-primary-foreground border-primary' 
                        : 'bg-card text-foreground border-border hover:bg-muted'
                    }`}
                  >
                    MOT20 (Dense)
                  </button>
                </div>
              </div>

              <div className="p-4 bg-muted/50 rounded-lg text-sm text-muted-foreground">
                {selectedDataset === 'UMN' 
                  ? 'The UMN dataset contains videos of normal behavior followed by sudden panic/stampede scenarios.'
                  : 'The MOT20 dataset contains sequences of extremely dense pedestrian crowds in indoor and outdoor scenes.'}
              </div>

              {error && (
                <div className="p-3 bg-destructive/10 text-destructive text-sm rounded-lg border border-destructive/20 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                onClick={runEvaluation}
                disabled={isEvaluating}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-secondary text-secondary-foreground font-medium rounded-lg hover:bg-secondary/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isEvaluating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Running Benchmark...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    Run Benchmark
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="col-span-1 md:col-span-2">
          {isEvaluating ? (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center border-2 border-dashed border-border rounded-xl bg-card/50">
              <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
              <h3 className="text-xl font-semibold text-foreground">Processing Dataset...</h3>
              <p className="text-muted-foreground mt-2 max-w-md text-center">
                The YOLO model is currently tracking crowds and calculating risk metrics across the dataset. This may take a few minutes.
              </p>
            </div>
          ) : results ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 bg-card border border-border rounded-xl shadow-sm">
                  <p className="text-sm font-medium text-muted-foreground mb-1">Avg Processing Speed</p>
                  <p className="text-2xl font-bold text-primary flex items-center gap-2">
                    {results.average_fps?.toFixed(1)} FPS <Activity className="w-5 h-5 text-primary/50" />
                  </p>
                </div>
                <div className="p-4 bg-card border border-border rounded-xl shadow-sm">
                  <p className="text-sm font-medium text-muted-foreground mb-1">Videos Evaluated</p>
                  <p className="text-2xl font-bold text-foreground flex items-center gap-2">
                    {results.total_videos_processed} <FileVideo className="w-5 h-5 text-muted-foreground" />
                  </p>
                </div>
                <div className="p-4 bg-card border border-emerald-500/20 rounded-xl shadow-sm">
                  <p className="text-sm font-medium text-muted-foreground mb-1">Evaluation Status</p>
                  <p className="text-2xl font-bold text-emerald-500 flex items-center gap-2">
                    Complete <CheckCircle className="w-5 h-5" />
                  </p>
                </div>
              </div>

              <div className="p-6 bg-card border border-border rounded-xl shadow-sm">
                <h3 className="text-lg font-semibold mb-4 text-foreground">Detailed Video Results</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-muted-foreground uppercase bg-muted/50 rounded-t-lg">
                      <tr>
                        <th className="px-4 py-3 rounded-tl-lg">File Name</th>
                        <th className="px-4 py-3">Frames</th>
                        <th className="px-4 py-3">Speed (FPS)</th>
                        <th className="px-4 py-3">Max Density</th>
                        <th className="px-4 py-3 rounded-tr-lg">Panic Detected</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {results.videos?.map((vid: any, i: number) => (
                        <tr key={i} className="hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3 font-medium text-foreground">{vid.file}</td>
                          <td className="px-4 py-3">{vid.frames_processed}</td>
                          <td className="px-4 py-3">{vid.fps}</td>
                          <td className="px-4 py-3">{vid.max_density}</td>
                          <td className="px-4 py-3">
                            {vid.panic_detected ? (
                              <span className="px-2 py-1 bg-destructive/10 text-destructive text-xs font-semibold rounded-md">Yes</span>
                            ) : (
                              <span className="px-2 py-1 bg-emerald-500/10 text-emerald-500 text-xs font-semibold rounded-md">No</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center border-2 border-dashed border-border rounded-xl bg-card">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                <Activity className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-xl font-semibold text-foreground">No Results Yet</h3>
              <p className="text-muted-foreground mt-2 text-center max-w-sm">
                Select a dataset on the left and click "Run Benchmark" to start evaluating the model.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
