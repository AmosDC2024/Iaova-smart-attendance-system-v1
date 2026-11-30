import React, { useRef, useState, useEffect } from "react";
import { Camera, RefreshCw, CheckCircle, Shield, AlertTriangle, Cpu } from "lucide-react";
import { motion } from "motion/react";

interface BiometricScannerProps {
  onCapture: (base64Image: string, gesture: string) => void;
  isLoading: boolean;
  error?: string | null;
  buttonText: string;
}

const RANDOM_GESTURES = ["SMILE", "BLINK", "TURN HEAD LEFT", "TURN HEAD RIGHT", "NOD YOUR HEAD"];

export default function BiometricScanner({ onCapture, isLoading, error, buttonText }: BiometricScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [requiredGesture, setRequiredGesture] = useState("SMILE");
  const [scanProgress, setScanProgress] = useState(0);
  const [scanning, setScanning] = useState(false);
  const [captured, setCaptured] = useState<string | null>(null);

  // Randomize the gesture requirement on mount
  useEffect(() => {
    randomizeGesture();
  }, []);

  const randomizeGesture = () => {
    const idx = Math.floor(Math.random() * RANDOM_GESTURES.length);
    setRequiredGesture(RANDOM_GESTURES[idx]);
    setScanProgress(0);
    setScanning(false);
  };

  // Start Webcam stream
  const startCamera = async () => {
    setCameraError(null);
    setCaptured(null);
    try {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: "user" },
        audio: false,
      });

      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setCameraActive(true);
    } catch (err: any) {
      console.error("Camera access error:", err);
      setCameraError(
        "Camera permission denied or camera device not found. Please enable camera access in your browser settings to proceed with face verification."
      );
    }
  };

  // Stop Webcam stream
  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    setCameraActive(false);
    setScanning(false);
    setScanProgress(0);
  };

  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [stream]);

  // Handle Scanning Simulation to ensure user performs liveness check
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (scanning && scanProgress < 100) {
      timer = setTimeout(() => {
        setScanProgress((prev) => Math.min(prev + 4, 100));
      }, 80);
    } else if (scanning && scanProgress === 100) {
      captureSnapshot();
    }
    return () => clearTimeout(timer);
  }, [scanning, scanProgress]);

  const startScan = () => {
    if (!cameraActive) return;
    setScanProgress(0);
    setScanning(true);
  };

  const captureSnapshot = () => {
    if (!videoRef.current || !canvasRef.current) return;
    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      
      if (ctx) {
        // Draw video frame to hidden canvas
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Mirror horizontally
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        
        const base64 = canvas.toDataURL("image/jpeg", 0.85);
        setCaptured(base64);
        onCapture(base64, requiredGesture);
      }
    } catch (err) {
      console.error("Snapshot capture error:", err);
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-2xl overflow-hidden relative" id="biometric-scanner-module">
      
      {/* Decorative cyber grid lines */}
      <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] opacity-20 pointer-events-none"></div>

      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-500/10 border border-blue-500/20 rounded-lg">
            <Cpu className="h-5 w-5 text-blue-400 animate-pulse" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white tracking-wider uppercase">Biometric Portal</h3>
            <p className="text-xs text-slate-400">AI Facial Recognition & Liveness</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
          <div className="h-2 w-2 bg-emerald-500 rounded-full animate-ping"></div>
          <span className="text-[10px] text-emerald-400 font-mono tracking-wider">LIVE FEED</span>
        </div>
      </div>

      <div className="relative aspect-video w-full bg-slate-950 rounded-xl overflow-hidden border border-slate-800 flex flex-col items-center justify-center">
        {cameraActive && !captured ? (
          <>
            {/* The active camera stream */}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover scale-x-[-1]"
            />

            {/* Futuristic Scanner Overlays */}
            <div className="absolute inset-0 pointer-events-none border border-blue-500/15 rounded-xl"></div>
            
            {/* Animated Scanning Bar */}
            {scanning && (
              <motion.div 
                initial={{ top: "0%" }}
                animate={{ top: "100%" }}
                transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-blue-400 to-transparent shadow-[0_0_8px_rgba(59,130,246,0.6)]"
              ></motion.div>
            )}

            {/* Glowing Scan Target Area */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="relative w-48 h-48 sm:w-56 sm:h-56 border border-dashed border-blue-500/30 rounded-full flex items-center justify-center">
                {/* Scanner Corner brackets */}
                <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-blue-400"></div>
                <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-blue-400"></div>
                <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-blue-400"></div>
                <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-blue-400"></div>

                <div className="text-center px-4">
                  {!scanning ? (
                    <p className="text-[10px] text-blue-300 font-mono tracking-widest bg-blue-950/70 py-1 px-2 rounded backdrop-blur">
                      ALIGN FACE HERE
                    </p>
                  ) : (
                    <div className="space-y-1">
                      <p className="text-[11px] text-amber-300 font-mono font-bold tracking-widest bg-amber-950/80 py-1 px-2 rounded animate-pulse">
                        PERFORM: {requiredGesture}
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono">
                        SCANNING {scanProgress}%
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        ) : captured ? (
          /* Show captured frozen frame during API loading or success */
          <div className="relative w-full h-full">
            <img src={captured} alt="Captured face" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm flex flex-col items-center justify-center text-center p-4">
              {isLoading ? (
                <div className="space-y-3">
                  <RefreshCw className="h-10 w-10 text-blue-400 animate-spin mx-auto" />
                  <p className="text-sm font-medium text-white tracking-wider">AI FACIAL ANALYSIS IN PROGRESS</p>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto">Gemini is verifying face credentials and authenticating geofence liveness check...</p>
                </div>
              ) : error ? (
                <div className="space-y-3 p-4 bg-red-950/40 border border-red-500/20 rounded-xl">
                  <AlertTriangle className="h-8 w-8 text-red-400 mx-auto" />
                  <p className="text-sm font-semibold text-red-200">VERIFICATION REJECTED</p>
                  <p className="text-xs text-red-300">{error}</p>
                  <button 
                    onClick={startCamera}
                    className="mt-2 text-xs text-white bg-slate-800 hover:bg-slate-700 font-medium px-4 py-1.5 rounded-lg border border-slate-700 transition"
                  >
                    Try Again
                  </button>
                </div>
              ) : (
                <div className="space-y-2 text-emerald-400">
                  <CheckCircle className="h-12 w-12 mx-auto animate-bounce" />
                  <p className="text-sm font-bold tracking-widest uppercase">Verified successfully</p>
                  <p className="text-xs text-slate-300">Biometric match matched database. Recording attendance status...</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Blank state before camera active */
          <div className="text-center p-6 space-y-4">
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-full w-16 h-16 flex items-center justify-center mx-auto">
              <Camera className="h-7 w-7 text-slate-400" />
            </div>
            <div className="space-y-1 max-w-sm">
              <h4 className="text-sm font-medium text-slate-300">Biometric Verification Required</h4>
              <p className="text-xs text-slate-500">To check-in or check-out, you must activate your device camera for secure liveness authentication.</p>
            </div>
            {cameraError && (
              <p className="text-xs text-red-400 bg-red-950/30 border border-red-500/10 p-2.5 rounded-lg max-w-md mx-auto">{cameraError}</p>
            )}
            <button
              onClick={startCamera}
              className="bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs px-5 py-2.5 rounded-xl shadow-lg shadow-blue-500/10 border border-blue-500/20 transition-all flex items-center gap-2 mx-auto"
            >
              <Camera className="h-4 w-4" />
              Activate Scanner Camera
            </button>
          </div>
        )}
      </div>

      {cameraActive && !captured && (
        <div className="mt-4 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-slate-950/60 p-3.5 border border-slate-800/80 rounded-xl">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-500/10 rounded-lg border border-amber-500/20 text-amber-400 text-xs font-bold">
                LIVENESS CHECK
              </div>
              <div>
                <p className="text-xs text-slate-300 font-medium">Random Required Action:</p>
                <p className="text-sm font-bold text-amber-300 font-mono">{requiredGesture}</p>
              </div>
            </div>
            <button
              onClick={randomizeGesture}
              disabled={scanning}
              className="text-slate-400 hover:text-white transition disabled:opacity-30 p-1.5"
              title="Request new gesture"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>

          <div className="flex gap-3 justify-end">
            <button
              onClick={stopCamera}
              disabled={scanning}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl border border-slate-700/60 transition"
            >
              Cancel Feed
            </button>
            <button
              onClick={startScan}
              disabled={scanning || isLoading}
              className="px-5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-blue-500/15 border border-blue-400/20 transition-all flex items-center gap-2"
            >
              <Shield className="h-4 w-4" />
              {scanning ? `Verifying... ${scanProgress}%` : buttonText}
            </button>
          </div>
        </div>
      )}

      {/* Embedded hidden canvas */}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
