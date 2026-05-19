import React, { useRef, useState, useEffect } from 'react';
import Webcam from 'react-webcam';

interface Point { x: number; y: number; }
interface TextData { text: string; x: number; y: number; w: number; h: number; }
interface CornerData { x: number; y: number; }
interface AnalysisData { width: number; height: number; texts: TextData[]; corners: CornerData[]; }

interface CameraViewProps { mode: string; }

export default function CameraView({ mode }: CameraViewProps) {
  const webcamRef = useRef<Webcam>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  
  const [points, setPoints] = useState<Point[]>([]); 
  
  // Analysis Mode State
  const [analyzedImage, setAnalyzedImage] = useState<string | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [analysisData, setAnalysisData] = useState<AnalysisData | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [mousePos, setMousePos] = useState<Point | null>(null);
  const [selectedCorners, setSelectedCorners] = useState<Point[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    wsRef.current = new WebSocket('ws://localhost:8000/ws/video');
    wsRef.current.onopen = () => console.log('Connected to VisionMeasure Python Backend');
    wsRef.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.landmarks && mode === 'posture') drawLandmarks(data.landmarks);
    };
    return () => wsRef.current?.close();
  }, [mode]);

  useEffect(() => {
    let animationFrameId: number;
    const sendFrame = () => {
      if (mode !== 'analyze' && webcamRef.current && wsRef.current?.readyState === WebSocket.OPEN) {
        const imageSrc = webcamRef.current.getScreenshot();
        if (imageSrc) wsRef.current.send(imageSrc);
      }
      animationFrameId = requestAnimationFrame(sendFrame);
    };
    sendFrame();
    return () => cancelAnimationFrame(animationFrameId);
  }, [mode]);

  useEffect(() => {
    if (analyzedImage) {
        const img = new Image();
        img.src = analyzedImage;
        img.onload = () => {
            imgRef.current = img;
            setImageLoaded(true);
        };
    } else {
        imgRef.current = null;
        setImageLoaded(false);
    }
  }, [analyzedImage]);

  const drawLandmarks = (landmarks: any[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    landmarks.forEach((lm) => {
      if (lm.visibility > 0.5) {
        const x = lm.x * canvas.width;
        const y = lm.y * canvas.height;
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, 2 * Math.PI);
        ctx.fillStyle = '#00f0ff';
        ctx.fill();
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#00f0ff';
      }
    });
  };

  const getCanvasScaleAndOffset = (canvasWidth: number, canvasHeight: number, imgWidth: number, imgHeight: number) => {
    const scale = Math.min(canvasWidth / imgWidth, canvasHeight / imgHeight);
    const offsetX = (canvasWidth / 2) - (imgWidth / 2) * scale;
    const offsetY = (canvasHeight / 2) - (imgHeight / 2) * scale;
    return { scale, offsetX, offsetY };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const scaleX = canvasRef.current.width / rect.width;
    const scaleY = canvasRef.current.height / rect.height;
    setMousePos({ x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY });
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (mode === 'posture') return;
    
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const scaleX = canvasRef.current.width / rect.width;
    const scaleY = canvasRef.current.height / rect.height;
    const clickX = (e.clientX - rect.left) * scaleX;
    const clickY = (e.clientY - rect.top) * scaleY;
    
    if (mode === 'analyze' && imageLoaded) {
        const pt = { x: clickX, y: clickY };
        
        if (selectedCorners.length >= 3) {
            setSelectedCorners([pt]);
        } else {
            setSelectedCorners(prev => [...prev, pt]);
        }
        return;
    }

    if (mode === 'ruler' || mode === 'angle') {
      const maxPts = mode === 'ruler' ? 2 : 3;
      if (points.length >= maxPts) setPoints([{x: clickX, y: clickY}]);
      else setPoints(prev => [...prev, {x: clickX, y: clickY}]);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (mode === 'analyze' && imageLoaded && imgRef.current) {
        const img = imgRef.current;
        const { scale, offsetX, offsetY } = getCanvasScaleAndOffset(canvas.width, canvas.height, img.width, img.height);
        ctx.drawImage(img, offsetX, offsetY, img.width * scale, img.height * scale);

        // Snapping, visual corner hints, and OCR texts disabled to keep the image clean for manual measurement

        // Draw user's measured path and vertex
        selectedCorners.forEach((c, idx) => {
            ctx.beginPath();
            ctx.arc(c.x, c.y, 5, 0, Math.PI * 2);
            ctx.fillStyle = idx === 1 ? '#ff00ff' : '#00f0ff'; // The middle point is pink (Vertex)
            ctx.fill();
        });

        if (selectedCorners.length > 1) {
            ctx.beginPath();
            ctx.moveTo(selectedCorners[0].x, selectedCorners[0].y);
            for(let i=1; i<selectedCorners.length; i++){
                ctx.lineTo(selectedCorners[i].x, selectedCorners[i].y);
            }
            ctx.strokeStyle = 'rgba(255, 0, 255, 0.8)';
            ctx.lineWidth = 3;
            ctx.stroke();
        }

        // Compute precision angle
        if (selectedCorners.length === 3) {
            const [p1, p2, p3] = selectedCorners;
            const angle1 = Math.atan2(p1.y - p2.y, p1.x - p2.x);
            const angle2 = Math.atan2(p3.y - p2.y, p3.x - p2.x);
            let angle = (angle1 - angle2) * (180 / Math.PI);
            if (angle < 0) angle += 360;
            if (angle > 180) angle = 360 - angle;
            
            // Draw angle arc
            ctx.beginPath();
            ctx.arc(p2.x, p2.y, 30, Math.min(angle1, angle2), Math.max(angle1, angle2));
            ctx.fillStyle = 'rgba(255, 0, 255, 0.2)';
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#ff00ff';
            ctx.font = 'bold 24px monospace';
            ctx.fillText(`${angle.toFixed(1)}°`, p2.x + 20, p2.y - 20);
        }
    } else if (mode !== 'analyze' && mode !== 'posture') {
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 2;
        ctx.fillStyle = 'rgba(0, 240, 255, 0.2)';
        points.forEach((p) => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, 6, 0, 2 * Math.PI);
            ctx.fill();
            ctx.stroke();
        });
        if (points.length >= 2) {
            ctx.beginPath();
            ctx.moveTo(points[0].x, points[0].y);
            ctx.lineTo(points[1].x, points[1].y);
            ctx.stroke();
            if (mode === 'ruler') {
                const dist = Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y);
                ctx.fillStyle = '#fff';
                ctx.font = '16px monospace';
                ctx.fillText(` ${dist.toFixed(1)} px`, (points[0].x + points[1].x)/2, (points[0].y + points[1].y)/2 - 10);
            }
        }
        if (mode === 'angle' && points.length === 3) {
            ctx.beginPath();
            ctx.moveTo(points[1].x, points[1].y);
            ctx.lineTo(points[2].x, points[2].y);
            ctx.stroke();
            const [p1, p2, p3] = points;
            const angle1 = Math.atan2(p1.y - p2.y, p1.x - p2.x);
            const angle2 = Math.atan2(p3.y - p2.y, p3.x - p2.x);
            let angle = (angle1 - angle2) * (180 / Math.PI);
            if (angle < 0) angle += 360;
            if (angle > 180) angle = 360 - angle;
            ctx.fillStyle = '#ff00ff';
            ctx.font = '16px monospace';
            ctx.fillText(` ${angle.toFixed(1)}°`, p2.x + 10, p2.y - 10);
        }
    }
  }, [mode, analyzedImage, imageLoaded, analysisData, mousePos, selectedCorners, points]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
        const file = e.target.files[0];
        const objectUrl = URL.createObjectURL(file);
        setAnalyzedImage(objectUrl);
        setAnalysisData(null);
        setSelectedCorners([]);
    }
  };

  const handleCaptureAndAnalyze = () => {
    if (!webcamRef.current) return;
    const imageSrc = webcamRef.current.getScreenshot();
    if (!imageSrc) return;

    setAnalyzedImage(imageSrc);
    setAnalysisData(null);
    setSelectedCorners([]);
  };

  return (
    <div className="absolute inset-0 z-0 flex items-center justify-center">
      {!analyzedImage && (
        <Webcam ref={webcamRef} audio={false} className="absolute inset-0 w-full h-full object-cover grayscale-[20%]" screenshotFormat="image/jpeg" />
      )}
      
      <div className="absolute inset-0 shadow-[inset_0_0_100px_rgba(0,0,0,0.8)] pointer-events-none" />
      
      {mode === 'analyze' && !analyzedImage && !isUploading && (
          <div className="z-20 flex flex-col items-center gap-6 bg-black/70 backdrop-blur-md p-8 border border-white/10 rounded-2xl max-w-sm w-full mx-4 shadow-2xl">
              <div className="text-primary tracking-widest text-lg uppercase text-center font-bold neon-text">
                 Diagram Input Source
              </div>
              <p className="text-white/60 text-xs text-center -mt-2 leading-relaxed">
                 Capture the live frame from your camera or select a local image file to measure precise geometric angles.
              </p>
              
              <div className="flex gap-4 w-full mt-2">
                  <button onClick={handleCaptureAndAnalyze} className="flex-1 glass-panel py-3 px-4 text-primary uppercase text-xs tracking-wider hover:bg-white/10 transition-all duration-300 font-semibold cursor-pointer z-30 pointer-events-auto">
                      Capture
                  </button>
                  <button onClick={() => fileInputRef.current?.click()} className="flex-1 glass-panel py-3 px-4 text-primary uppercase text-xs tracking-wider hover:bg-white/10 transition-all duration-300 font-semibold cursor-pointer z-30 pointer-events-auto">
                      Upload
                  </button>
              </div>
              <input type="file" accept="image/*" ref={fileInputRef} className="hidden" onChange={handleFileUpload} />
          </div>
      )}

      {isUploading && (
          <div className="z-20 text-primary uppercase tracking-widest animate-pulse glass-panel p-6 bg-black/70 backdrop-blur-md border border-white/10 rounded-xl">
              AI is Extracting Geometrics... Please Wait
          </div>
      )}

      {mode === 'analyze' && analyzedImage && (
          <div className="absolute top-24 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 z-20 pointer-events-none">
              <div className="glass-panel px-5 py-3 text-primary uppercase text-sm tracking-wider bg-black/60 backdrop-blur-md border border-white/10 rounded-2xl text-center shadow-xl">
                  <span className="font-bold text-white">Instructions:</span> Click exactly 3 points to measure an angle.<br/>
                  <span className="text-white/50 text-[11px] block mt-1">(Point 1 = Start, Point 2 = Vertex, Point 3 = End)</span>
              </div>
              <button onClick={() => { setAnalyzedImage(null); setSelectedCorners([]); }} className="glass-panel px-4 py-2 text-white/70 uppercase text-xs hover:bg-white/10 pointer-events-auto cursor-pointer transition-all duration-300 mt-2 rounded-xl">
                  Clear & Reset
              </button>
          </div>
      )}

      <canvas
        ref={canvasRef}
        width={1920}
        height={1080}
        onClick={handleCanvasClick}
        onMouseMove={handleMouseMove}
        className="absolute inset-0 w-full h-full z-10"
        style={{ cursor: mode === 'analyze' ? 'crosshair' : 'default' }}
      />
    </div>
  );
}