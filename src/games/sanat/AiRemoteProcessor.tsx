import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { PoseLandmarker, HandLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { useProcessing } from '../context/ProcessingContext';
import { ArrowLeft, Activity, RefreshCw, Smartphone, Monitor } from 'lucide-react';

const GAME_MODES = [
  { id: 'radiant-cutout', label: 'Radiant Cutout (Vücut)', type: 'pose' },
  { id: 'heart-walker', label: 'Heart Walker (Parmak Kalp)', type: 'pose' }, // Heart Walker genelde pose kullanır ama el de olabilir, mevcut yapıda pose kalabilir.
  { id: 'three-eyed-face', label: 'Three Eyed Face (Yüz)', type: 'pose' },
  { id: 'puppet-master', label: 'Puppet Master (Kukla)', type: 'hand' }, // ÖNEMLİ: Bu mod artık 'hand' kullanacak
];

export default function AiRemoteProcessor() {
  const [searchParams] = useSearchParams();
  const targetId = searchParams.get('target'); 
  const targetType = searchParams.get('type') || 'device'; 
  
  const { connectToPeer, broadcastLandmarks, isConnected } = useProcessing();
  const navigate = useNavigate();

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<'init' | 'connecting' | 'processing' | 'error'>('init');
  const [fps, setFps] = useState(0);
  
  const [selectedMode, setSelectedMode] = useState<string>(() => {
    return localStorage.getItem('remoteGameMode') || 'radiant-cutout';
  });

  const lastTimeRef = useRef(0);
  const lastSendTimeRef = useRef(0);
  const frameCountRef = useRef(0);
  
  // Model Referansları
  const poseLandmarkerRef = useRef<PoseLandmarker | null>(null);
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);

  useEffect(() => {
    localStorage.setItem('remoteGameMode', selectedMode);
  }, [selectedMode]);

  useEffect(() => {
    let animationId: number;
    let activeLandmarker: any = null;
    let modeType = GAME_MODES.find(m => m.id === selectedMode)?.type || 'pose';

    const startSystem = async () => {
        try {
            // 1. Kamera Başlat
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { 
                    facingMode: 'user', 
                    width: { ideal: 480 },
                    height: { ideal: 360 },
                    frameRate: { ideal: 30, max: 60 }
                }
            });
            streamRef.current = stream;

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                videoRef.current.play();
            }

            if (targetId && !isConnected) {
                setStatus('connecting');
                connectToPeer(targetId, stream);
            }

            // 2. Vision Hazırlığı
            const vision = await FilesetResolver.forVisionTasks(
                'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm'
            );
            
            // 3. Moduna Göre Model Yükle
            if (modeType === 'hand') {
                // EL TAKİBİ MODELİ
                handLandmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
                    baseOptions: {
                        modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
                        delegate: 'GPU',
                    },
                    runningMode: 'VIDEO',
                    numHands: 1, // Kukla için tek el yeterli
                });
                activeLandmarker = handLandmarkerRef.current;
            } else {
                // VÜCUT TAKİBİ MODELİ
                poseLandmarkerRef.current = await PoseLandmarker.createFromOptions(vision, {
                    baseOptions: {
                        modelAssetPath: `https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task`,
                        delegate: 'GPU',
                    },
                    runningMode: 'VIDEO',
                    numPoses: 1,
                });
                activeLandmarker = poseLandmarkerRef.current;
            }

            setStatus('processing');
            processLoop();

        } catch (err) {
            console.error("Camera/MediaPipe Error:", err);
            setStatus('error');
        }
    };

    const processLoop = () => {
        if (!activeLandmarker || !videoRef.current) return;
        
        const now = performance.now();
        if (now - lastTimeRef.current >= 1000) {
            setFps(frameCountRef.current);
            frameCountRef.current = 0;
            lastTimeRef.current = now;
        }
        frameCountRef.current++;

        const result = activeLandmarker.detectForVideo(videoRef.current, now);
        
        // Veri varsa gönder
        if (result.landmarks && result.landmarks.length > 0) {
            const rawLandmarks = result.landmarks[0]; // İlk el veya vücut
            
            const flatData = [];
            for (let i = 0; i < rawLandmarks.length; i++) {
                flatData.push(
                    Number(rawLandmarks[i].x.toFixed(4)),
                    Number(rawLandmarks[i].y.toFixed(4)),
                    Number(rawLandmarks[i].z?.toFixed(4) || 0),
                    // Hand modelinde visibility olmayabilir, Pose'da vardır. Kontrol ediyoruz.
                    Number((rawLandmarks[i].visibility ?? 1).toFixed(4)) 
                );
            }
            
            const dataPacket = {
                m: selectedMode, 
                t: modeType, // Type: 'hand' veya 'pose' bilgisini de gönderiyoruz
                l: flatData      
            };
            broadcastLandmarks(dataPacket);
        }
        
        animationId = requestAnimationFrame(processLoop);
    };

    startSystem();

    return () => {
        if (animationId) cancelAnimationFrame(animationId);
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(t => t.stop());
        }
        // Temizlik
        poseLandmarkerRef.current?.close();
        handLandmarkerRef.current?.close();
    };
  }, [selectedMode, targetId, isConnected, connectToPeer, broadcastLandmarks]); // selectedMode değişince sistem yeniden başlar

  const handleRefresh = () => window.location.reload();

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center p-4 relative overflow-hidden">
      <div className="w-full max-w-md flex justify-between items-center mb-6 z-10">
        <button onClick={() => navigate('/')} className="p-3 bg-stone-800 rounded-full text-stone-400 hover:text-white"><ArrowLeft size={20} /></button>
        <button onClick={handleRefresh} className="p-3 bg-stone-800 rounded-full text-stone-400 hover:text-white flex items-center gap-2"><RefreshCw size={18} /> <span className="text-xs font-bold">Yenile</span></button>
      </div>

      <div className="max-w-md w-full flex flex-col items-center gap-6 z-10">
        <div className="relative w-full">
            <div className={`w-full aspect-[4/3] rounded-[2px] flex items-center justify-center border-4 transition-all duration-500 overflow-hidden ${isConnected ? 'border-green-500 bg-green-500/10' : 'border-yellow-500 bg-yellow-500/10 animate-pulse'}`}>
                 <video ref={videoRef} className="w-full h-full object-cover opacity-80 scale-x-[-1]" playsInline muted />
                 <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    {!isConnected && <Activity size={48} className="text-yellow-500 animate-bounce" />}
                 </div>
            </div>
            <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap px-4 py-1.5 rounded-full text-xs font-bold bg-stone-800 border border-stone-600 shadow-lg z-20">
                {isConnected ? <span className="text-green-400 flex items-center gap-1">● Bağlı (Mod: {selectedMode})</span> : <span className="text-yellow-400">Bağlanıyor...</span>}
            </div>
        </div>

        <div className="w-[85%] bg-stone-900 p-4 rounded-2xl border border-stone-800 mt-2">
            <label className="text-xs text-stone-500 font-bold uppercase tracking-wider mb-2 block">Oyun Modu Seçin</label>
            <div className="relative">
                <select value={selectedMode} onChange={(e) => setSelectedMode(e.target.value)} className="w-full bg-stone-800 text-white p-4 rounded-xl appearance-none outline-none border border-transparent focus:border-green-500 transition-all font-bold">
                    {GAME_MODES.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-stone-400">▼</div>
            </div>
        </div>

        <div className="grid grid-cols-2 gap-3 w-[85%]">
            <div className="bg-stone-900 p-3 rounded-xl border border-stone-800 flex items-center gap-3">
                <div className="p-2 bg-stone-800 rounded-lg"><Monitor size={16} /></div>
                <div><div className="text-[10px] text-stone-500 font-bold">FPS</div><div className="text-lg font-mono text-white leading-none">{fps}</div></div>
            </div>
            <div className="bg-stone-900 p-3 rounded-xl border border-stone-800 flex items-center gap-3">
                <div className="p-2 bg-stone-800 rounded-lg"><Smartphone size={16} /></div>
                <div><div className="text-[10px] text-stone-500 font-bold">Target</div><div className="text-[10px] font-mono text-stone-300 leading-none truncate max-w-[80px]">{targetId || '---'}</div></div>
            </div>
        </div>
      </div>
    </div>
  );
}