import React, { useEffect, useRef, useState, useCallback } from "react";
import { PoseLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import {
  ArrowLeft,
  Download,
  RefreshCcw,
  User,
  Smile,
  Hand,
  Loader2,
  Sparkles,
  Trash2,
  X,
  MoveDown,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

// MODES
import { drawRadiantCutout } from "./modes/RadiantCutout";
import { drawHeartWalker } from "./modes/HeartWalker";
import { drawThreeEyedFace } from "./modes/ThreeEyedFace";

// --- CONFIGURATION ---
const SMOOTHING = 0.65;
const HEART_ASSET = "/assets/haring-heart.png";

const ASSETS_THREE_EYES = [
  "/assets/faces/blue-face.jpg",
  "/assets/faces/green-face.jpg",
  "/assets/faces/orange-face.jpg",
  "/assets/faces/pink-face.jpg",
  "/assets/faces/yellow-face.jpg",
];

const ASSETS_TWO_EYES = [
  "/assets/faces/two_eye_blue-face.jpg",
  "/assets/faces/two_eye_green-face.jpg",
  "/assets/faces/two_eye_orange-face.jpg",
  "/assets/faces/two_eye_pink-face.jpg",
  "/assets/faces/two_eye_yellow-face.jpg",
];

const STICKER_ASSETS = [
  { id: "butterfly", src: "/assets/radiant-cutout/butterfly-removed.png" },
  { id: "dog", src: "/assets/radiant-cutout/dog-removed.png" },
  { id: "heart", src: "/assets/radiant-cutout/heart-removed.png" },
  { id: "lamp", src: "/assets/radiant-cutout/lamp-removed.png" },
  { id: "notes", src: "/assets/radiant-cutout/notes-removed.png" },
  { id: "parachute", src: "/assets/radiant-cutout/parachute-removed.png" },
  { id: "upman", src: "/assets/radiant-cutout/upman-removed.png" },
  { id: "world", src: "/assets/radiant-cutout/world-removed.png" },
];

export type PoseStyle = "radiant" | "heart_walker" | "three_eyed_img";
type ViewState = "menu" | "camera";
type FaceType = "three_eyes" | "two_eyes";

export interface ColorTheme {
  primary: string;
  secondary: string;
  outline: string;
}

interface PlacedEffect {
  id: number;
  img: HTMLImageElement;
  x: number;
  y: number;
  scale: number;
  width: number;
  height: number;
}

const PALETTES: ColorTheme[] = [
  { primary: "#FF3333", secondary: "#FFFFFF", outline: "#000000" },
  { primary: "#00CC00", secondary: "#FF00CC", outline: "#000000" },
  { primary: "#FF9900", secondary: "#6600FF", outline: "#000000" },
  { primary: "#FFFF00", secondary: "#FF3333", outline: "#000000" },
  { primary: "#0066FF", secondary: "#FFFF00", outline: "#000000" },
  { primary: "#CC00FF", secondary: "#00FFCC", outline: "#000000" },
];

export default function KeithHaring() {
  const navigate = useNavigate();

  const goToPuppetPage = () => {
    window.location.href = "/puppet/index.html";
  };
  const goToDropGame = () => {
    window.location.href = "/fall-pinch/index.html";
  };

  const [view, setView] = useState<ViewState>("menu");
  const [currentStyle, setCurrentStyle] = useState<PoseStyle>("radiant");

  const [isHeadFilled, setIsHeadFilled] = useState(false);
  const [isBodyFilled, setIsBodyFilled] = useState(false);

  const [showEffectsMenu, setShowEffectsMenu] = useState(false);
  const [stickerScale, setStickerScale] = useState(1.0);
  const [placedEffects, setPlacedEffects] = useState<PlacedEffect[]>([]);
  const [loadedStickerImages, setLoadedStickerImages] = useState<{
    [key: string]: HTMLImageElement;
  }>({});
  const [loadedLogos, setLoadedLogos] = useState<{
    gugu: HTMLImageElement | null;
    arto: HTMLImageElement | null;
  }>({ gugu: null, arto: null });

  const [isDragging, setIsDragging] = useState(false);
  const [draggedEffectId, setDraggedEffectId] = useState<number | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  const isHeadFilledRef = useRef(false);
  const isBodyFilledRef = useRef(false);
  const placedEffectsRef = useRef<PlacedEffect[]>([]);

  useEffect(() => {
    isHeadFilledRef.current = isHeadFilled;
  }, [isHeadFilled]);
  useEffect(() => {
    isBodyFilledRef.current = isBodyFilled;
  }, [isBodyFilled]);
  useEffect(() => {
    placedEffectsRef.current = placedEffects;
  }, [placedEffects]);

  const [faceType, setFaceType] = useState<FaceType>("three_eyes");
  const faceTypeRef = useRef<FaceType>("three_eyes");

  const [isLoading, setIsLoading] = useState(true);

  const themeRef = useRef<ColorTheme>(PALETTES[0]);
  const themeIndexRef = useRef<number>(0);

  const [loadedThreeEyeFaces, setLoadedThreeEyeFaces] = useState<
    HTMLImageElement[]
  >([]);
  const [loadedTwoEyeFaces, setLoadedTwoEyeFaces] = useState<
    HTMLImageElement[]
  >([]);
  const [loadedHeart, setLoadedHeart] = useState<HTMLImageElement | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const requestRef = useRef<number | null>(null);
  const lastLandmarksRef = useRef<any[]>([]);

  useEffect(() => {
    faceTypeRef.current = faceType;
  }, [faceType]);

  useEffect(() => {
    const loadSet = async (paths: string[]) => {
      const promises = paths.map(
        (src) =>
          new Promise<HTMLImageElement>((resolve) => {
            const img = new Image();
            img.src = src;
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null as any);
          }),
      );
      const images = await Promise.all(promises);
      return images.filter((img) => img !== null);
    };
    const loadSingle = (src: string) =>
      new Promise<HTMLImageElement>((resolve) => {
        const img = new Image();
        img.src = src;
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null as any);
      });
    const loadStickers = async () => {
      const stickerMap: { [key: string]: HTMLImageElement } = {};
      const promises = STICKER_ASSETS.map(
        (asset) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.src = asset.src;
            img.onload = () => {
              stickerMap[asset.id] = img;
              resolve();
            };
            img.onerror = () => resolve();
          }),
      );
      await Promise.all(promises);
      setLoadedStickerImages(stickerMap);
    };
    const loadAll = async () => {
      setLoadedThreeEyeFaces(await loadSet(ASSETS_THREE_EYES));
      setLoadedTwoEyeFaces(await loadSet(ASSETS_TWO_EYES));
      setLoadedHeart(await loadSingle(HEART_ASSET));
      setLoadedLogos({
        gugu: await loadSingle("/assets/icons/guguArt.jpg"),
        arto: await loadSingle("/assets/icons/artorithm.jpg"),
      });
      await loadStickers();
    };
    loadAll();
  }, []);

  const addEffect = (stickerId: string) => {
    const img = loadedStickerImages[stickerId];
    if (!img || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const newEffect: PlacedEffect = {
      id: Date.now(),
      img: img,
      x: canvas.width / 2,
      y: canvas.height / 2,
      scale: stickerScale,
      width: img.width,
      height: img.height,
    };
    setPlacedEffects((prev) => [...prev, newEffect]);
  };
  const clearEffects = () => {
    setPlacedEffects([]);
  };
  const getPointerPos = (
    e: React.MouseEvent | React.TouchEvent,
    canvas: HTMLCanvasElement,
  ) => {
    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;
    if ("touches" in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };
  const handlePointerDown = (e: React.MouseEvent | React.TouchEvent) => {
    if (view !== "camera" || currentStyle !== "radiant" || !canvasRef.current)
      return;
    const pos = getPointerPos(e, canvasRef.current);
    const effects = [...placedEffectsRef.current];
    for (let i = effects.length - 1; i >= 0; i--) {
      const effect = effects[i];
      const w = effect.width * effect.scale * 0.5;
      const h = effect.height * effect.scale * 0.5;
      if (
        pos.x >= effect.x - w / 2 &&
        pos.x <= effect.x + w / 2 &&
        pos.y >= effect.y - h / 2 &&
        pos.y <= effect.y + h / 2
      ) {
        setIsDragging(true);
        setDraggedEffectId(effect.id);
        setDragOffset({ x: pos.x - effect.x, y: pos.y - effect.y });
        return;
      }
    }
  };
  const handlePointerMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDragging || draggedEffectId === null || !canvasRef.current) return;
    e.preventDefault();
    const pos = getPointerPos(e, canvasRef.current);
    setPlacedEffects((prev) =>
      prev.map((eff) => {
        if (eff.id === draggedEffectId) {
          return { ...eff, x: pos.x - dragOffset.x, y: pos.y - dragOffset.y };
        }
        return eff;
      }),
    );
  };
  const handlePointerUp = () => {
    setIsDragging(false);
    setDraggedEffectId(null);
  };

  useEffect(() => {
    if (view === "camera") {
      setIsLoading(true);
      lastLandmarksRef.current = [];

      const initVision = async () => {
        try {
          const vision = await FilesetResolver.forVisionTasks(
            "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm",
          );
          landmarkerRef.current = await PoseLandmarker.createFromOptions(
            vision,
            {
              baseOptions: {
                modelAssetPath: `https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task`,
                delegate: "GPU",
              },
              runningMode: "VIDEO",
              numPoses: 1,
            },
          );
          startCamera();
        } catch (err) {
          console.error(err);
          setIsLoading(false);
        }
      };
      initVision();
    }
    return () => stopCameraLoop();
  }, [view]);

  const stopCameraLoop = () => {
    if (requestRef.current) cancelAnimationFrame(requestRef.current);
    if (videoRef.current && videoRef.current.srcObject) {
      (videoRef.current.srcObject as MediaStream)
        .getTracks()
        .forEach((t) => t.stop());
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user",
        },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play();
          setIsLoading(false);
          renderLoop();
        };
      }
    } catch (err) {
      console.error(err);
    }
  };

  const randomizeTheme = () => {
    let newIndex;
    do {
      newIndex = Math.floor(Math.random() * PALETTES.length);
    } while (PALETTES[newIndex].primary === themeRef.current.primary);
    themeIndexRef.current = newIndex;
    themeRef.current = PALETTES[newIndex];
  };
  const handleStyleSelect = (style: PoseStyle) => {
    setCurrentStyle(style);
    setPlacedEffects([]);
    randomizeTheme();
    setView("camera");
  };

  // --- RENDER LOOP (Hata Buradaydı, remote bağımlılıkları temizlendi) ---
  const renderLoop = useCallback(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video || video.readyState < 2) {
      requestRef.current = requestAnimationFrame(renderLoop);
      return;
    }

    if (
      canvas.width !== video.videoWidth ||
      canvas.height !== video.videoHeight
    ) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    ctx.restore();

    let landmarksToDraw = null;

    const landmarker = landmarkerRef.current;
    if (landmarker) {
      const detection = landmarker.detectForVideo(video, performance.now());
      if (detection.landmarks && detection.landmarks.length > 0) {
        const raw = detection.landmarks[0];
        if (lastLandmarksRef.current.length !== raw.length)
          lastLandmarksRef.current = raw;
        const smoothedLandmarks = raw.map((p, i) => {
          const smoothX =
            p.x * (1 - SMOOTHING) + lastLandmarksRef.current[i].x * SMOOTHING;
          const smoothY =
            p.y * (1 - SMOOTHING) + lastLandmarksRef.current[i].y * SMOOTHING;
          const smoothZ =
            p.z * (1 - SMOOTHING) + lastLandmarksRef.current[i].z * SMOOTHING;
          lastLandmarksRef.current[i] = { x: smoothX, y: smoothY, z: smoothZ };
          return {
            x: smoothX,
            y: smoothY,
            z: smoothZ,
            visibility: p.visibility,
          };
        });
        landmarksToDraw = smoothedLandmarks.map((p: any) => ({
          x: (1 - p.x) * canvas.width,
          y: p.y * canvas.height,
          z: p.z,
          visibility: p.visibility,
        }));
      }
    }

    if (landmarksToDraw) {
      if (currentStyle === "heart_walker") {
        drawHeartWalker(ctx, landmarksToDraw, themeRef.current, loadedHeart);
      } else if (currentStyle === "three_eyed_img") {
        const currentType = faceTypeRef.current;
        let img = null;
        if (currentType === "three_eyes" && loadedThreeEyeFaces.length > 0) {
          img =
            loadedThreeEyeFaces[
              themeIndexRef.current % loadedThreeEyeFaces.length
            ];
        } else if (currentType === "two_eyes" && loadedTwoEyeFaces.length > 0) {
          img =
            loadedTwoEyeFaces[themeIndexRef.current % loadedTwoEyeFaces.length];
        }
        drawThreeEyedFace(ctx, landmarksToDraw, themeRef.current, img);
      } else {
        drawRadiantCutout(
          ctx,
          landmarksToDraw,
          themeRef.current,
          isHeadFilledRef.current,
          isBodyFilledRef.current,
        );
      }
    }

    if (currentStyle === "radiant" && placedEffectsRef.current.length > 0) {
      const effects = placedEffectsRef.current;
      effects.forEach((effect) => {
        const w = effect.width * effect.scale * 0.5;
        const h = effect.height * effect.scale * 0.5;
        ctx.drawImage(effect.img, effect.x - w / 2, effect.y - h / 2, w, h);
      });
    }

    requestRef.current = requestAnimationFrame(renderLoop);
  }, [
    currentStyle,
    loadedThreeEyeFaces,
    loadedTwoEyeFaces,
    loadedHeart,
    loadedStickerImages,
  ]);

  const handleSave = () => {
    if (canvasRef.current) {
      const tempCanvas = document.createElement("canvas");
      tempCanvas.width = canvasRef.current.width;
      tempCanvas.height = canvasRef.current.height;
      const tCtx = tempCanvas.getContext("2d");
      if (tCtx) {
        tCtx.fillStyle = "#1c1917";
        tCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);

        if (videoRef.current && videoRef.current.readyState >= 2) {
          tCtx.save();
          tCtx.translate(tempCanvas.width, 0);
          tCtx.scale(-1, 1);
          tCtx.drawImage(
            videoRef.current,
            0,
            0,
            tempCanvas.width,
            tempCanvas.height,
          );
          tCtx.restore();
        }

        tCtx.drawImage(canvasRef.current, 0, 0);

        if (
          currentStyle === "radiant" &&
          loadedLogos.gugu &&
          loadedLogos.arto
        ) {
          const logoSize = 160;
          const padding = 40;
          const gap = 30;

          const yPos = tempCanvas.height - logoSize - padding;
          const centerX = tempCanvas.width / 2;

          const guguX = centerX - gap - logoSize;
          const artoX = centerX + gap;
          const separatorX = centerX;

          const drawLogo = (img: HTMLImageElement, x: number, y: number) => {
            tCtx.save();
            tCtx.beginPath();
            tCtx.arc(
              x + logoSize / 2,
              y + logoSize / 2,
              logoSize / 2,
              0,
              Math.PI * 2,
            );
            tCtx.clip();
            tCtx.drawImage(img, x, y, logoSize, logoSize);
            tCtx.restore();
            tCtx.beginPath();
            tCtx.arc(
              x + logoSize / 2,
              y + logoSize / 2,
              logoSize / 2,
              0,
              Math.PI * 2,
            );
            tCtx.lineWidth = 4;
            tCtx.strokeStyle = "white";
            tCtx.stroke();
          };

          drawLogo(loadedLogos.gugu, guguX, yPos);
          tCtx.fillStyle = "white";
          tCtx.font = "normal 120px sans-serif";
          tCtx.textAlign = "center";
          tCtx.textBaseline = "middle";
          tCtx.shadowColor = "black";
          tCtx.shadowBlur = 4;
          tCtx.fillText("|", separatorX, yPos + logoSize / 2);
          tCtx.shadowBlur = 0;
          drawLogo(loadedLogos.arto, artoX, yPos);
        }
        const link = document.createElement("a");
        link.download = `haring-art-${Date.now()}.png`;
        link.href = tempCanvas.toDataURL("image/png");
        link.click();
      }
    }
  };

  const ActionButtons = () => (
    <>
      <button
        onClick={randomizeTheme}
        className="bg-cyan-400 px-4 py-2 rounded-full font-black border-4 border-black hover:scale-105 transition-transform"
      >
        <RefreshCcw size={20} />
      </button>
      <button
        onClick={handleSave}
        className="bg-green-600 text-white px-6 py-2 rounded-full font-black border-4 border-black hover:scale-105 transition-transform"
      >
        <Download size={20} />
      </button>
    </>
  );

  const ToggleSwitch = ({
    label,
    checked,
    onChange,
  }: {
    label: string;
    checked: boolean;
    onChange: (v: boolean) => void;
  }) => (
    <div
      onClick={() => onChange(!checked)}
      className="cursor-pointer bg-white px-3 py-2 rounded-xl font-black border-4 border-black hover:bg-gray-50 flex items-center justify-between gap-3 min-w-[160px] select-none shadow-md active:translate-y-1 active:shadow-none transition-all"
    >
      <span className="text-sm uppercase tracking-wider">{label}</span>
      <div
        className={`w-12 h-6 rounded-full border-2 border-black relative transition-colors ${checked ? "bg-green-500" : "bg-gray-300"}`}
      >
        <div
          className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full border-2 border-black bg-white transition-transform duration-200 ${checked ? "translate-x-6" : "translate-x-0"}`}
        />
      </div>
    </div>
  );

  return (
    <>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Balsamiq+Sans:wght@400;700;900&display=swap'); .font-balsamiq { font-family: 'Balsamiq Sans', cursive; } input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; height: 20px; width: 20px; border-radius: 50%; background: #000; cursor: pointer; border: 2px solid #fff; margin-top: -8px; } input[type=range]::-webkit-slider-runnable-track { width: 100%; height: 6px; cursor: pointer; background: #ddd; border-radius: 10px; border: 1px solid #000; }`}</style>

      {view === "menu" ? (
        <div className="min-h-screen bg-stone-900 flex flex-col items-center justify-center font-balsamiq p-4">
          <h1 className="text-5xl md:text-7xl font-black text-white mb-12 uppercase text-center">
            Choose Your Style
          </h1>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full max-w-7xl px-4">
            <MenuCard
              onClick={() => handleStyleSelect("radiant")}
              color="bg-yellow-400"
              icon={<User size={50} className="text-white" />}
              title="Radiant Cutout"
              desc="Hollow body."
            />
            <MenuCard
              onClick={() => {
                handleStyleSelect("three_eyed_img");
                setFaceType("three_eyes");
              }}
              color="bg-green-400"
              icon={<Smile size={60} className="text-black animate-pulse" />}
              title="Photo Face"
              desc="Face Image Overlay."
            />
            <MenuCard
              onClick={goToPuppetPage}
              color="bg-blue-500"
              icon={<Hand size={60} className="text-white animate-wiggle" />}
              title="Puppet Master"
              desc="Hand Control (p5.js)."
            />
            <MenuCard
              onClick={goToDropGame}
              color="bg-orange-500"
              icon={
                <MoveDown size={60} className="text-white animate-bounce" />
              }
              title="Pinch Drop"
              desc="Standalone Game."
            />
          </div>
          <button
            onClick={() => {
              // Eğer oyun bir iframe içinde çalışıyorsa ana pencereye mesaj gönder
              if (window.self !== window.top) {
                window.parent.postMessage("goGallery", "*");
              } else {
                // Iframe dışında (örneğin test ederken) normal yönlendirme yap
                navigate("/kesfet");
              }
            }}
            className="mt-12 text-white/50 hover:text-white font-bold flex gap-2"
          >
            <ArrowLeft size={20} /> Back to Gallery
          </button>
        </div>
      ) : (
        <div className="min-h-screen bg-stone-900 flex flex-col items-center justify-center relative font-balsamiq">
          <div className="fixed top-4 left-4 z-50 flex flex-col gap-3 max-h-[90vh] overflow-y-auto pb-4 scrollbar-hide">
            <button
              onClick={() => {
                stopCameraLoop();
                setView("menu");
              }}
              className="bg-white px-4 py-2 rounded-full font-black border-4 border-black hover:bg-gray-100 self-start"
            >
              {" "}
              BACK{" "}
            </button>
            {currentStyle === "radiant" && (
              <div className="flex flex-col gap-3">
                <div className="flex gap-2">
                  {" "}
                  <ActionButtons />{" "}
                </div>
                <div className="flex flex-col gap-2 mt-2">
                  <ToggleSwitch
                    label="Kafa Boya"
                    checked={isHeadFilled}
                    onChange={setIsHeadFilled}
                  />
                  <ToggleSwitch
                    label="Vücut Boya"
                    checked={isBodyFilled}
                    onChange={setIsBodyFilled}
                  />
                </div>
                <div className="relative mt-2">
                  <button
                    onClick={() => setShowEffectsMenu(!showEffectsMenu)}
                    className={`w-full py-3 rounded-xl font-black border-4 border-black flex items-center justify-center gap-2 transition-all ${showEffectsMenu ? "bg-purple-500 text-white" : "bg-purple-300 text-black hover:bg-purple-400"}`}
                  >
                    <Sparkles size={20} /> Efektler{" "}
                    {showEffectsMenu ? <X size={20} /> : null}
                  </button>
                  {showEffectsMenu && (
                    <div className="mt-3 bg-white border-4 border-black rounded-xl p-3 shadow-xl flex flex-col gap-4 w-[240px]">
                      <div className="grid grid-cols-3 gap-2">
                        {STICKER_ASSETS.map((asset) => (
                          <button
                            key={asset.id}
                            onClick={() => addEffect(asset.id)}
                            className="aspect-square bg-gray-100 rounded-lg border-2 border-transparent hover:border-black hover:bg-gray-200 flex items-center justify-center p-1 transition-all active:scale-90"
                          >
                            <img
                              src={asset.src}
                              alt={asset.id}
                              className="w-full h-full object-contain"
                            />
                          </button>
                        ))}
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-xs font-bold uppercase text-gray-500">
                          Boyut: {stickerScale.toFixed(1)}x
                        </label>
                        <input
                          type="range"
                          min="0.2"
                          max="3.0"
                          step="0.1"
                          value={stickerScale}
                          onChange={(e) =>
                            setStickerScale(parseFloat(e.target.value))
                          }
                          className="w-full appearance-none bg-transparent"
                        />
                      </div>
                      <button
                        onClick={clearEffects}
                        className="bg-red-100 text-red-600 border-2 border-red-600 rounded-lg py-2 font-bold flex items-center justify-center gap-2 hover:bg-red-200 transition-colors"
                      >
                        <Trash2 size={18} /> Efekti Sil
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="relative w-full max-w-6xl aspect-video bg-black rounded-3xl overflow-hidden border-8 border-black m-4 touch-none">
            <video
              ref={videoRef}
              className="absolute inset-0 w-full h-full object-cover scale-x-[-1]"
              playsInline
              muted
              autoPlay
            />
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full object-cover cursor-crosshair"
              onMouseDown={handlePointerDown}
              onMouseMove={handlePointerMove}
              onMouseUp={handlePointerUp}
              onMouseLeave={handlePointerUp}
              onTouchStart={handlePointerDown}
              onTouchMove={handlePointerMove}
              onTouchEnd={handlePointerUp}
            />

            {isLoading && (
              <div className="absolute inset-0 bg-yellow-400 flex flex-col items-center justify-center z-20">
                <Loader2 className="animate-spin w-16 h-16 mb-4" />
                <p className="font-black text-xl">Loading Model...</p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

const MenuCard = ({ onClick, color, icon, title, desc }: any) => (
  <button
    onClick={onClick}
    className={`group relative bg-white hover:${color} rounded-3xl border-8 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] hover:shadow-none hover:translate-x-1 hover:translate-y-1 transition-all flex flex-col items-center justify-center gap-6 p-8 min-h-[300px] w-full`}
  >
    <div className="w-24 h-24 flex items-center justify-center bg-black/10 rounded-full border-4 border-black">
      {" "}
      {icon}{" "}
    </div>
    <div className="text-center">
      {" "}
      <h2 className="text-xl font-black uppercase">{title}</h2>{" "}
      <p className="font-bold text-gray-600 mt-2 text-sm">{desc}</p>{" "}
    </div>
  </button>
);
