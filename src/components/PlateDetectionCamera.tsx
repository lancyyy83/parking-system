import React, { useState, useRef, useEffect } from 'react';
import { Camera, ScanLine, CheckCircle, X, Loader2, AlertTriangle } from 'lucide-react';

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

// 1. REPLACE your startCamera function with this cleaner one:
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

  // 2. ADD this new useEffect right below your startCamera function:
  // This ensures the video element actually gets the stream once it loads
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

  // The Magic Bridge: Captures a frame and sends it to Python
  const captureAndAnalyze = async () => {
    if (!videoRef.current || !canvasRef.current) return null;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    // Draw current video frame to canvas
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Convert to base64 image
    const base64Image = canvas.toDataURL('image/jpeg', 0.8);

    try {
      const res = await fetch('http://localhost:5001/scan_image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64Image })
      });
      const data = await res.json();
      
      if (res.ok && data.success) {
        return data.plate; // Plate found!
      }
      return null; // Keep trying
    } catch (error) {
      return 'ERROR'; // Python server is offline
    }
  };

  const triggerAIDetection = async () => {
    setDetectionStatus('scanning');
    setDetectedPlate('');

    let attempts = 0;
    const maxAttempts = 10; // Will try 10 times (takes about 3-4 seconds total)
    let foundPlate = null;

    // Loop until we find a plate or run out of attempts
    while (attempts < maxAttempts && !foundPlate) {
      foundPlate = await captureAndAnalyze();
      
      if (foundPlate === 'ERROR') {
        break; // Stop immediately if backend is offline
      }
      
      if (!foundPlate) {
        attempts++;
        // Wait 300ms before snapping the next picture
        await new Promise(resolve => setTimeout(resolve, 300));
      }
    }

    if (foundPlate && foundPlate !== 'ERROR') {
      setDetectedPlate(foundPlate);
      setDetectionStatus('success');
      
      // Auto-fill after showing success
      setTimeout(() => {
        onPlateDetected(foundPlate);
        handleClose();
      }, 1500);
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
          
          {/* LIVE CAMERA FEED */}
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
          
          {/* Hidden Canvas for taking pictures */}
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
            <div className="absolute inset-0 bg-green-500/20 flex items-center justify-center backdrop-blur-sm">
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
        </div>

        {/* Actions */}
        <div className="p-6 bg-white flex gap-4">
          <button onClick={handleClose} className="flex-1 px-6 py-3 border-2 border-gray-300 rounded-xl hover:bg-gray-50 transition-colors font-medium text-gray-700">
            Cancel
          </button>
          <button
            onClick={triggerAIDetection}
            disabled={detectionStatus === 'scanning' || detectionStatus === 'success' || !stream}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium flex items-center justify-center gap-2"
          >
            {detectionStatus === 'scanning' ? (
              <><Loader2 className="w-5 h-5 animate-spin" /> Scanning...</>
            ) : (
              <><ScanLine className="w-5 h-5" /> Start Detection</>
            )}
          </button>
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