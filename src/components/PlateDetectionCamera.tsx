import { useState, useRef, useEffect } from 'react';
import { Camera, ScanLine, CheckCircle, X, Loader2 } from 'lucide-react';

interface PlateDetectionCameraProps {
  onPlateDetected: (plateNumber: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

export default function PlateDetectionCamera({ onPlateDetected, isOpen, onClose }: PlateDetectionCameraProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [detectionStatus, setDetectionStatus] = useState<'idle' | 'scanning' | 'success'>('idle');
  const [detectedPlate, setDetectedPlate] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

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
        video: { facingMode: 'environment' }
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      // Camera not available or permission denied - silently use fallback mock view
      // This is normal for desktop browsers or when permissions are denied
      setStream(null);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const simulateAIDetection = () => {
    setIsScanning(true);
    setDetectionStatus('scanning');

    // Simulate AI processing with multiple detection attempts
    const detectionSteps = [
      { delay: 500, status: 'Initializing AI model...' },
      { delay: 1000, status: 'Analyzing frame...' },
      { delay: 1500, status: 'Detecting plate region...' },
      { delay: 2000, status: 'Reading characters...' }
    ];

    let currentStep = 0;
    const stepInterval = setInterval(() => {
      if (currentStep < detectionSteps.length - 1) {
        currentStep++;
      }
    }, 500);

    // Simulate successful detection after 2.5 seconds
    setTimeout(() => {
      clearInterval(stepInterval);
      // Generate a mock plate number
      const mockPlates = ['ABC 1234', 'XYZ 5678', 'DEF 9012', 'GHI 3456', 'JKL 7890'];
      const randomPlate = mockPlates[Math.floor(Math.random() * mockPlates.length)];

      setDetectedPlate(randomPlate);
      setDetectionStatus('success');
      setIsScanning(false);

      // Auto-fill after showing success for 1 second
      setTimeout(() => {
        onPlateDetected(randomPlate);
        handleClose();
      }, 1000);
    }, 2500);
  };

  const handleClose = () => {
    stopCamera();
    setDetectionStatus('idle');
    setDetectedPlate('');
    setIsScanning(false);
    onClose();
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
                <p className="text-sm text-white/90">Point camera at license plate</p>
              </div>
            </div>
            <button
              onClick={handleClose}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Camera View */}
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
            // Fallback mock camera view with simulated road/parking scene
            <div className="w-full h-full bg-gradient-to-b from-gray-700 via-gray-800 to-gray-900 flex items-center justify-center">
              <div className="text-center">
                <div className="w-64 h-32 mx-auto mb-4 bg-gray-600 rounded-lg flex items-center justify-center border-2 border-gray-500">
                  <div className="text-center">
                    <div className="text-white font-mono text-2xl font-bold mb-1">ABC 1234</div>
                    <div className="text-xs text-gray-400">Mock License Plate</div>
                  </div>
                </div>
                <p className="text-gray-400 text-sm">Camera Preview (Simulation Mode)</p>
              </div>
            </div>
          )}
          <canvas ref={canvasRef} className="hidden" />

          {/* Scanning Overlay */}
          {detectionStatus === 'scanning' && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="relative w-4/5 h-2/3 border-4 border-blue-500 rounded-2xl">
                {/* Animated scanning line */}
                <div className="absolute inset-0 overflow-hidden">
                  <div className="scanning-line h-1 bg-gradient-to-r from-transparent via-blue-400 to-transparent animate-scan" />
                </div>

                {/* Corner markers */}
                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-green-400 rounded-tl-lg" />
                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-green-400 rounded-tr-lg" />
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-green-400 rounded-bl-lg" />
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-green-400 rounded-br-lg" />
              </div>
            </div>
          )}

          {/* Success Overlay */}
          {detectionStatus === 'success' && (
            <div className="absolute inset-0 bg-green-500/20 flex items-center justify-center">
              <div className="bg-white rounded-2xl p-8 shadow-2xl text-center">
                <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4 animate-scale-in" />
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Plate Detected!</h3>
                <p className="text-3xl font-mono font-bold text-green-600">{detectedPlate}</p>
              </div>
            </div>
          )}

          {/* Guide Box (when idle) */}
          {detectionStatus === 'idle' && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="relative w-4/5 h-2/3 border-4 border-dashed border-white/50 rounded-2xl">
                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-white rounded-tl-lg" />
                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-white rounded-tr-lg" />
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-white rounded-bl-lg" />
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-white rounded-br-lg" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <p className="text-white text-lg font-medium px-4 py-2 bg-black/50 rounded-lg">
                    Waiting for Detection...make sure the plate is visible
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Status Bar */}
        <div className="bg-gray-50 p-4 border-t border-gray-200">
          {detectionStatus === 'scanning' && (
            <div className="flex items-center gap-3 text-blue-600">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="font-medium">Processing ...</span>
            </div>
          )}
          {detectionStatus === 'idle' && (
            <div className="flex items-center gap-3 text-gray-600">
              <ScanLine className="w-5 h-5" />
              <span className="font-medium">Ready to scan</span>
            </div>
          )}
          {detectionStatus === 'success' && (
            <div className="flex items-center gap-3 text-green-600">
              <CheckCircle className="w-5 h-5" />
              <span className="font-medium">Plate detected successfully</span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="p-6 bg-white flex gap-4">
          <button
            onClick={handleClose}
            className="flex-1 px-6 py-3 border-2 border-gray-300 rounded-xl hover:bg-gray-50 transition-colors font-medium text-gray-700"
          >
            Cancel
          </button>
          <button
            onClick={simulateAIDetection}
            disabled={isScanning}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium flex items-center justify-center gap-2"
          >
            {isScanning ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Scanning...
              </>
            ) : (
              <>
                <ScanLine className="w-5 h-5" />
                Start Detection
              </>
            )}
          </button>
        </div>
      </div>

      <style>{`
        @keyframes scan {
          0% {
            transform: translateY(-100%);
          }
          100% {
            transform: translateY(3200%);
          }
        }

        @keyframes scale-in {
          0% {
            transform: scale(0);
          }
          50% {
            transform: scale(1.1);
          }
          100% {
            transform: scale(1);
          }
        }

        .animate-scan {
          animation: scan 2s ease-in-out infinite;
        }

        .animate-scale-in {
          animation: scale-in 0.4s ease-out;
        }
      `}</style>
    </div>
  );
}
