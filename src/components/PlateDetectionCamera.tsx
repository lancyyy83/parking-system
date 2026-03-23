import React, { useState, useRef, useEffect } from 'react';
import { Camera, ScanLine, CheckCircle, X, Loader2, AlertTriangle, RefreshCcw } from 'lucide-react';

interface PlateDetectionCameraProps {
  onPlateDetected: (plateNumber: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

export default function PlateDetectionCamera({ onPlateDetected, isOpen, onClose }: PlateDetectionCameraProps) {
  const [detectionStatus, setDetectionStatus] = useState<'idle' | 'scanning' | 'success' | 'error'>('idle');
  const [detectedPlate, setDetectedPlate] = useState('');
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  // Turn on camera when modal opens
  useEffect(() => {
    if (isOpen) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [isOpen]);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      setStream(mediaStream);
    } catch (err) {
      console.error("Camera access denied or unavailable", err);
      alert("Please allow camera permissions in your browser!");
    }
  };

  useEffect(() => {
    if (stream && videoRef.current) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const handleClose = () => {
    stopCamera();
    setDetectionStatus('idle');
    setDetectedPlate('');
    onClose();
  };

  // --- NEW: Function to handle manual confirmation ---
  const handleConfirm = () => {
    onPlateDetected(detectedPlate);
    handleClose();
  };

 const captureAndAnalyze = async () => {
    if (!videoRef.current || !canvasRef.current) return null;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    // OPTIMIZATION: Downscale the image to a max width of 1280px to save bandwidth
    // YOLO models typically resize inputs to 640x640 or 1280x1280 anyway.
    const MAX_WIDTH = 1280;
    let width = video.videoWidth;
    let height = video.videoHeight;

    if (width > MAX_WIDTH) {
      height = Math.round((height * MAX_WIDTH) / width);
      width = MAX_WIDTH;
    }

    canvas.width = width;
    canvas.height = height;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    
    // Draw the scaled video frame onto the canvas
    ctx.drawImage(video, 0, 0, width, height);
    
    // Compress the JPEG to 70% quality (0.7). This cuts the base64 string size in half!
    const base64Image = canvas.toDataURL('image/jpeg', 0.7);

    try {
      
      const res = await fetch('https://100.111.208.31:5007/scan_image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64Image })
      });
      
      const data = await res.json();
      
      if (res.ok && data.success) {
        return data.plate; 
      }
      return null; 
    } catch (error) {
      console.error("AI Connection Error:", error);
      return 'ERROR'; 
    }
  };

  const triggerAIDetection = async () => {
    setDetectionStatus('scanning');
    setDetectedPlate('');

    let attempts = 0;
    const maxAttempts = 10; 
    let foundPlate = null;

    while (attempts < maxAttempts && !foundPlate) {
      foundPlate = await captureAndAnalyze();
      
      if (foundPlate === 'ERROR') {
        break; 
      }
      
      if (!foundPlate) {
        attempts++;
        await new Promise(resolve => setTimeout(resolve, 300));
      }
    }

    if (foundPlate && foundPlate !== 'ERROR') {
      setDetectedPlate(foundPlate);
      setDetectionStatus('success');
      // REMOVED the setTimeout auto-close here so it waits for user input
    } else {
      setDetectedPlate(foundPlate === 'ERROR' ? "CONNECTION FAILED" : "NO PLATE DETECTED");
      setDetectionStatus('error');
      setTimeout(() => setDetectionStatus('idle'), 2500);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full overflow-hidden">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-lg">
                <Camera className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">AI Plate Detection</h2>
                <p className="text-sm text-white/90">Powered by YOLO & Python</p>
              </div>
            </div>
            <button onClick={handleClose} className="p-2 hover:bg-white/20 rounded-lg transition-colors">
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Camera View Area */}
        <div className="relative bg-black aspect-video">
          
          {stream ? (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gray-900 flex items-center justify-center">
              <p className="text-gray-400">Requesting camera access...</p>
            </div>
          )}
          
          <canvas ref={canvasRef} className="hidden" />

          {/* Scanning Overlay */}
          {detectionStatus === 'scanning' && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="relative w-4/5 h-2/3 border-4 border-blue-500 rounded-2xl">
                <div className="absolute inset-0 overflow-hidden">
                  <div className="scanning-line h-1 bg-gradient-to-r from-transparent via-blue-400 to-transparent animate-scan" />
                </div>
                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-green-400 rounded-tl-lg" />
                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-green-400 rounded-tr-lg" />
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-green-400 rounded-bl-lg" />
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-green-400 rounded-br-lg" />
              </div>
            </div>
          )}

          {/* Success Overlay */}
          {detectionStatus === 'success' && (
            <div className="absolute inset-0 bg-green-500/30 flex items-center justify-center backdrop-blur-sm">
              <div className="bg-white rounded-2xl p-8 shadow-2xl text-center border-2 border-green-400">
                <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4 animate-scale-in" />
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Plate Detected!</h3>
                <p className="text-4xl font-mono font-black text-green-600 tracking-wider">{detectedPlate}</p>
              </div>
            </div>
          )}

          {/* Error Overlay */}
          {detectionStatus === 'error' && (
            <div className="absolute inset-0 bg-red-500/20 flex items-center justify-center backdrop-blur-sm">
              <div className="bg-white rounded-2xl p-8 shadow-2xl text-center border-2 border-red-400">
                <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4 animate-scale-in" />
                <h3 className="text-xl font-bold text-gray-900 mb-2">Scan Failed</h3>
                <p className="text-lg font-mono font-bold text-red-600">{detectedPlate}</p>
              </div>
            </div>
          )}
        </div>

        {/* Status Bar */}
        <div className="bg-gray-50 p-4 border-t border-gray-200">
          {detectionStatus === 'scanning' && (
            <div className="flex items-center gap-3 text-blue-600">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="font-medium">AI Analyzing frame...</span>
            </div>
          )}
          {detectionStatus === 'idle' && (
            <div className="flex items-center gap-3 text-gray-600">
              <ScanLine className="w-5 h-5" />
              <span className="font-medium">Ready. Ensure vehicle is facing the camera.</span>
            </div>
          )}
          {detectionStatus === 'success' && (
            <div className="flex items-center gap-3 text-green-600">
              <CheckCircle className="w-5 h-5" />
              <span className="font-medium">Please confirm if this plate matches the vehicle.</span>
            </div>
          )}
        </div>

        {/* Actions - UPDATED TO SHOW RESCAN / CONFIRM */}
        <div className="p-6 bg-white flex gap-4">
          {detectionStatus === 'success' ? (
            <>
              {/* Show Rescan & Confirm when a plate is found */}
              <button 
                onClick={() => setDetectionStatus('idle')} 
                className="flex-1 px-6 py-3 border-2 border-gray-300 rounded-xl hover:bg-gray-50 transition-colors font-bold text-gray-700 flex items-center justify-center gap-2"
              >
                <RefreshCcw className="w-5 h-5" /> Rescan
              </button>
              <button
                onClick={handleConfirm}
                className="flex-1 px-6 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-all font-bold flex items-center justify-center gap-2 shadow-lg shadow-green-200"
              >
                <CheckCircle className="w-5 h-5" /> Confirm Plate
              </button>
            </>
          ) : (
            <>
              {/* Show Cancel & Start when idle/scanning */}
              <button onClick={handleClose} className="flex-1 px-6 py-3 border-2 border-gray-300 rounded-xl hover:bg-gray-50 transition-colors font-medium text-gray-700">
                Cancel
              </button>
              <button
                onClick={triggerAIDetection}
                disabled={detectionStatus === 'scanning' || !stream}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium flex items-center justify-center gap-2"
              >
                {detectionStatus === 'scanning' ? (
                  <><Loader2 className="w-5 h-5 animate-spin" /> Scanning...</>
                ) : (
                  <><ScanLine className="w-5 h-5" /> Start Detection</>
                )}
              </button>
            </>
          )}
        </div>
      </div>

      <style>{`
        @keyframes scan {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(3200%); }
        }
        @keyframes scale-in {
          0% { transform: scale(0); }
          50% { transform: scale(1.1); }
          100% { transform: scale(1); }
        }
        .animate-scan { animation: scan 2s ease-in-out infinite; }
        .animate-scale-in { animation: scale-in 0.4s ease-out; }
      `}</style>
    </div>
  );
}