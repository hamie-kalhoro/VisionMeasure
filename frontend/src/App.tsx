import React, { useState } from 'react';
import CameraView from './components/CameraView';
import HUD from './components/HUD';
import { Settings, Maximize, Activity } from 'lucide-react';

function App() {
  const [mode, setMode] = useState('ruler'); // 'ruler', 'angle', 'posture'
  
  return (
    <div className="relative w-full h-screen bg-background overflow-hidden font-sans">
      {/* Background futuristic effects */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/10 via-background to-background pointer-events-none" />
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 pointer-events-none" />

      {/* Main Camera View Component */}
      <CameraView mode={mode} />

      {/* Futuristic HUD Overlay */}
      <HUD mode={mode} setMode={setMode} />

      {/* Top Header */}
      <header className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center pointer-events-none z-10">
        <div className="flex items-center gap-3">
          <Activity className="w-8 h-8 text-primary" />
          <h1 className="text-2xl font-bold tracking-widest uppercase neon-text">VisionMeasure<span className="text-white/50 text-sm ml-2">v1.0</span></h1>
        </div>
        <div className="flex gap-4 pointer-events-auto">
          <button className="p-3 glass-panel hover:bg-white/10 transition-colors">
            <Maximize className="w-5 h-5 text-primary" />
          </button>
          <button className="p-3 glass-panel hover:bg-white/10 transition-colors">
            <Settings className="w-5 h-5 text-primary" />
          </button>
        </div>
      </header>
    </div>
  );
}

export default App;
