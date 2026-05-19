import React from 'react';
import { motion } from 'framer-motion';
import { Ruler, ActivitySquare, Maximize2, Move3d, ImageUp } from 'lucide-react';

interface HUDProps {
  mode: string;
  setMode: (mode: string) => void;
}

export default function HUD({ mode, setMode }: HUDProps) {
  const modes = [
    { id: 'ruler', icon: Ruler, label: 'Ruler' },
    { id: 'angle', icon: Maximize2, label: 'Angle' },
    { id: 'posture', icon: ActivitySquare, label: 'Posture' },
    { id: 'dimension', icon: Move3d, label: 'Dimension' },
    { id: 'analyze', icon: ImageUp, label: 'Analyze Image' },
  ];

  return (
    <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-end p-8">
      {/* Left Sci-fi Panel */}
      <div className="absolute left-8 top-1/2 -translate-y-1/2 w-64 glass-panel p-6 flex flex-col gap-4">
        <h2 className="text-primary tracking-widest text-xs uppercase opacity-70 mb-2">Telemetry</h2>
        
        <div className="space-y-4">
          <div>
            <div className="text-[10px] text-white/50 uppercase">Calibration Status</div>
            <div className="text-green-400 font-mono text-sm">OPTIMAL</div>
            <div className="w-full h-1 bg-white/10 rounded mt-1 overflow-hidden">
              <div className="h-full bg-green-400 w-[95%]"></div>
            </div>
          </div>

          <div>
            <div className="text-[10px] text-white/50 uppercase">Latency</div>
            <div className="text-primary font-mono text-sm">12ms Ping</div>
          </div>
          
          <div>
            <div className="text-[10px] text-white/50 uppercase">Session Time</div>
            <div className="text-primary font-mono text-xl tracking-wider">00:04:12</div>
          </div>
        </div>
      </div>

      {/* Bottom Mode Selector */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center justify-center pointer-events-auto">
        <div className="glass-panel p-2 flex gap-2">
          {modes.map((m) => {
            const Icon = m.icon;
            const isActive = mode === m.id;
            return (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={`flex flex-col items-center gap-1 p-3 px-6 rounded-xl transition-all duration-300 relative ${isActive ? 'text-primary' : 'text-white/50 hover:text-white'}`}
              >
                {isActive && (
                  <motion.div 
                    layoutId="activeTab"
                    className="absolute inset-0 bg-primary/20 rounded-xl"
                  />
                )}
                <Icon className="w-6 h-6 z-10" />
                <span className="text-xs uppercase tracking-wider z-10">{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
