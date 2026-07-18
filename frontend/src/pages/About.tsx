import { ShieldAlert, Code, Mail, Globe, Users, Cpu, ShieldCheck, User } from 'lucide-react';

export const About = () => {
  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Header Section */}
      <div className="text-center space-y-4 mb-12">
        <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-6">
          <ShieldAlert className="w-10 h-10 text-primary" />
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight text-foreground">CrowdShield AI</h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Next-generation real-time crowd dynamics monitoring and stampede prevention system, powered by advanced Computer Vision.
        </p>
      </div>

      {/* Grid of Features / Mission */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-card border border-border rounded-xl p-6 shadow-sm flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center mb-4">
            <Cpu className="w-6 h-6 text-blue-500" />
          </div>
          <h3 className="font-bold text-lg mb-2">AI-Powered Detection</h3>
          <p className="text-sm text-muted-foreground">
            Utilizing state-of-the-art YOLO detection and tracking algorithms to accurately estimate population density in complex environments.
          </p>
        </div>

        <div className="bg-card border border-border rounded-xl p-6 shadow-sm flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center mb-4">
            <ShieldCheck className="w-6 h-6 text-emerald-500" />
          </div>
          <h3 className="font-bold text-lg mb-2">Proactive Safety</h3>
          <p className="text-sm text-muted-foreground">
            Our risk engine calculates escalating threat levels in real-time, allowing security teams to intervene before stampede conditions emerge.
          </p>
        </div>

        <div className="bg-card border border-border rounded-xl p-6 shadow-sm flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-full bg-purple-500/10 flex items-center justify-center mb-4">
            <Users className="w-6 h-6 text-purple-500" />
          </div>
          <h3 className="font-bold text-lg mb-2">Crowd Analytics</h3>
          <p className="text-sm text-muted-foreground">
            Spatial heatmaps and flow analysis provide actionable insights into crowd dynamics and structural chokepoints.
          </p>
        </div>
      </div>

      {/* Developer Section */}
      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden mt-12">
        <div className="p-8 border-b border-border flex flex-col md:flex-row items-center gap-8">
          <div className="w-24 h-24 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
            <User className="w-12 h-12 text-primary" />
          </div>
          <div className="flex-1 text-center md:text-left">
            <h2 className="text-2xl font-bold mb-2">About the Developer</h2>
            <h3 className="text-xl text-primary font-semibold mb-3">Himakar Pisipati</h3>
            <p className="text-muted-foreground leading-relaxed mb-4">
              Passionate about leveraging Artificial Intelligence and Computer Vision to build systems that solve critical real-world problems and enhance public safety.
            </p>
            <div className="flex items-center justify-center md:justify-start gap-4">
              <a href="https://github.com/himakarpisipati" target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm font-medium text-foreground hover:text-primary transition-colors bg-secondary px-4 py-2 rounded-md">
                <Code className="w-4 h-4" />
                GitHub
              </a>
              <a href="https://linkedin.com/in/pisipatihimakar" target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm font-medium text-foreground hover:text-primary transition-colors bg-secondary px-4 py-2 rounded-md">
                <User className="w-4 h-4" />
                LinkedIn
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Team / Contact Section */}
      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden mt-6">
        <div className="p-8 border-b border-border">
          <h2 className="text-2xl font-bold mb-4">The Project</h2>
          <p className="text-muted-foreground leading-relaxed">
            CrowdShield AI was developed to address the critical need for proactive crowd management in high-density environments.
            Traditional CCTV monitoring relies heavily on human observation, which can be prone to fatigue and distraction.
            By leveraging computer vision, this system provides an unblinking, analytical eye that instantly recognizes the precursor patterns to crowd crushes.
          </p>
        </div>

        <div className="bg-muted/30 p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <a href="#" className="flex items-center gap-2 text-sm font-medium text-foreground hover:text-primary transition-colors">
              <Code className="w-5 h-5" />
              Source Code
            </a>
            <a href="#" className="flex items-center gap-2 text-sm font-medium text-foreground hover:text-primary transition-colors">
              <Globe className="w-5 h-5" />
              Documentation
            </a>
            <a href="#" className="flex items-center gap-2 text-sm font-medium text-foreground hover:text-primary transition-colors">
              <Mail className="w-5 h-5" />
              Contact Team
            </a>
          </div>
          <div className="text-sm text-muted-foreground">
            Version 1.0.0
          </div>
        </div>
      </div>
    </div>
  );
};
