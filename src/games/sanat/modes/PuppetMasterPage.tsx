import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, RefreshCcw, Download, Loader2 } from 'lucide-react';
import p5 from "p5";

declare global {
  interface Window {
    p5: any;
    ml5: any;
    Group: any;
    Sprite: any;
    GlueJoint: any;
    HingeJoint: any;
  }
}

export default function PuppetMasterPage() {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  const changeColorRef = useRef<() => void>(() => {});
  const saveCanvasRef = useRef<() => void>(() => {});

  useEffect(() => {
    let myP5: any = null;

    const sketch = (p: any) => {
      // --- DEĞİŞKENLER ---
      let handpose: any;
      let video: any;
      let hands: any[] = [];
      
      // Puppet Parçaları
      let pieces: any; 
      let head: any, shoulders: any, torso: any, hips: any;
      let leftUpperArm: any, leftLowerArm: any, rightUpperArm: any, rightLowerArm: any;
      let leftThigh: any, leftLowerLeg: any, leftFoot: any;
      let rightThigh: any, rightLowerLeg: any, rightFoot: any;
      
      let leftKneeHingeB: any, rightKneeHingeB: any; 

      let box: any;

      let options = { 
        maxHands: 2, 
        flipped: false, 
        runtime: "mediapipe"
      };
      
      let xMax = 640;
      let yMax = 480;
      
      let whichHand: string;
      let pScale = 0.5;
      let yGap = 150;

      // Renkler
      const HARING_RED = '#FF0000';
      const HARING_BLUE = '#0000FF';
      const HARING_GREEN = '#00FF00';
      const HARING_ORANGE = '#FF7F00';
      const HARING_YELLOW = '#FFFF00';
      const HARING_BLACK = '#000000';
      
      let puppetColor = HARING_BLUE;
      
      let imgGugu: any, imgArtorithm: any;

      // --- P5PLAY SINIFLARI ---
      let Group: any, Sprite: any, GlueJoint: any, HingeJoint: any;

      p.preload = () => {
        imgGugu = p.loadImage('/assets/icons/guguArt.jpg');
        imgArtorithm = p.loadImage('/assets/icons/artorithm.jpg');
      };

      p.setup = () => {
        const canvas = p.createCanvas(xMax, yMax);
        canvas.parent(containerRef.current);
        
        // --- LIBRARY CHECK ---
        Group = (window as any).Group;
        Sprite = (window as any).Sprite;
        GlueJoint = (window as any).GlueJoint;
        HingeJoint = (window as any).HingeJoint;

        // Kritik kontrol: Eğer Group yoksa, q5.js silinmemiş veya p5play yüklenmemiştir.
        if (!Group) {
            console.error("KRİTİK HATA: p5play Group sınıfı bulunamadı. Lütfen index.html'den q5.js'i sildiğinizden emin olun.");
            // Hata vermemesi için sahte sınıflar atayabiliriz ama oyun çalışmaz
            return;
        }

        if (p.world) p.world.gravity.y = 20;

        // Video oluşturma
        video = p.createCapture(p.VIDEO);
        video.size(xMax, yMax);
        video.hide();

        // --- ML5 BAŞLATMA ---
        if (window.ml5) {
            console.log("ML5 detected, initializing...");
            handpose = window.ml5.handPose(options);
            
            // Video hazır olduğunda algılamayı başlat
            video.elt.onloadeddata = () => {
                console.log("Video loaded, starting detection...");
                if (handpose && handpose.detectStart) {
                    handpose.detectStart(video.elt, (results: any) => {
                        hands = results;
                        if(isLoading) setIsLoading(false);
                    });
                }
            };
        }
        
        // --- GRUP OLUŞTURMA ---
        try {
            pieces = new Group(); 
            pieces.color = puppetColor;
            pieces.stroke = HARING_BLACK;
            pieces.strokeWeight = 0;
            pieces.overlaps(pieces);
            pieces.drag = 1;
            
            makePuppet();
        } catch (e) {
            console.error("Puppet setup hatası:", e);
        }
      };

      const makePuppet = () => {
            const createSprite = () => {
                const s = new Sprite();
                if(pieces) pieces.add(s);
                return s;
            };

            // Gövde ve kafa
            shoulders = createSprite();
            shoulders.width = pScale*100; shoulders.height = pScale*30;
            shoulders.x = xMax/2; shoulders.y = yMax/2;
            shoulders.color = puppetColor; shoulders.strokeWeight = 4;

            head = createSprite();
            head.diameter = pScale*80;
            head.x = xMax/2; head.y = yMax/2 - pScale*40;
            head.color = puppetColor; head.strokeWeight = 4;
            new GlueJoint(shoulders, head);

            // Left Arm
            leftUpperArm = createSprite();
            leftUpperArm.width = pScale*20; leftUpperArm.height = pScale*60;
            leftUpperArm.x = xMax/2 - pScale*40; leftUpperArm.y = yMax/2 + pScale*40;
            leftUpperArm.color = puppetColor; leftUpperArm.strokeWeight = 4;
            
            let shoulderHingeA = createSprite(); 
            shoulderHingeA.diameter = pScale*20; shoulderHingeA.x = xMax/2 - pScale*40; shoulderHingeA.y = yMax/2; shoulderHingeA.color = puppetColor;
            new GlueJoint(shoulderHingeA, leftUpperArm);
            
            let shoulderHingeB = createSprite(); 
            shoulderHingeB.diameter = pScale*20; shoulderHingeB.x = xMax/2 - pScale*40; shoulderHingeB.y = yMax/2; shoulderHingeB.color = puppetColor;
            new GlueJoint(shoulderHingeB, shoulders);
            new HingeJoint(shoulderHingeA, shoulderHingeB);

            leftLowerArm = createSprite();
            leftLowerArm.width = pScale*20; leftLowerArm.height = pScale*60;
            leftLowerArm.x = xMax/2 - pScale*40; leftLowerArm.y = yMax/2 + pScale*90;
            leftLowerArm.color = puppetColor; leftLowerArm.strokeWeight = 4;

            let leftElbowHingeA = createSprite(); 
            leftElbowHingeA.diameter = pScale*20; leftElbowHingeA.x = xMax/2 - pScale*40; leftElbowHingeA.y = yMax/2 + pScale*60; leftElbowHingeA.color = puppetColor;
            new GlueJoint(leftElbowHingeA, leftUpperArm);
            
            let leftElbowHingeB = createSprite(); 
            leftElbowHingeB.diameter = pScale*20; leftElbowHingeB.x = xMax/2 - pScale*40; leftElbowHingeB.y = yMax/2 + pScale*60; leftElbowHingeB.color = puppetColor;
            new GlueJoint(leftElbowHingeB, leftLowerArm);
            new HingeJoint(leftElbowHingeA, leftElbowHingeB);

            // Right Arm
            rightUpperArm = createSprite();
            rightUpperArm.width = pScale*20; rightUpperArm.height = pScale*60;
            rightUpperArm.x = xMax/2 + pScale*40; rightUpperArm.y = yMax/2 + pScale*30;
            rightUpperArm.color = puppetColor; rightUpperArm.strokeWeight = 4;

            let shoulderHingeC = createSprite(); 
            shoulderHingeC.diameter = pScale*20; shoulderHingeC.x = xMax/2 + pScale*40; shoulderHingeC.y = yMax/2; shoulderHingeC.color = puppetColor;
            new GlueJoint(shoulderHingeC, rightUpperArm);
            
            let shoulderHingeD = createSprite(); 
            shoulderHingeD.diameter = pScale*20; shoulderHingeD.x = xMax/2 + pScale*40; shoulderHingeD.y = yMax/2; shoulderHingeD.color = puppetColor;
            new GlueJoint(shoulderHingeD, shoulders);
            new HingeJoint(shoulderHingeC, shoulderHingeD);

            rightLowerArm = createSprite();
            rightLowerArm.width = pScale*20; rightLowerArm.height = pScale*60;
            rightLowerArm.x = xMax/2 + pScale*40; rightLowerArm.y = yMax/2 + pScale*90;
            rightLowerArm.color = puppetColor; rightLowerArm.strokeWeight = 4;

            let rightElbowHingeA = createSprite(); 
            rightElbowHingeA.diameter = pScale*20; rightElbowHingeA.x = xMax/2 + pScale*40; rightElbowHingeA.y = yMax/2 + pScale*60; rightElbowHingeA.color = puppetColor;
            new GlueJoint(rightElbowHingeA, rightUpperArm);
            
            let rightElbowHingeB = createSprite(); 
            rightElbowHingeB.diameter = pScale*20; rightElbowHingeB.x = xMax/2 + pScale*40; rightElbowHingeB.y = yMax/2 + pScale*60; rightElbowHingeB.color = puppetColor;
            new GlueJoint(rightElbowHingeB, rightLowerArm);
            new HingeJoint(rightElbowHingeA, rightElbowHingeB);

            // Torso & Hips
            torso = createSprite(); 
            torso.width = pScale*65; torso.height = pScale*110; torso.x = xMax/2; torso.y = yMax/2 + pScale*50;
            torso.color = puppetColor; torso.strokeWeight = 4;
            new GlueJoint(torso, shoulders);

            hips = createSprite(); 
            hips.width = pScale*100; hips.height = pScale*30; hips.x = xMax/2; hips.y = yMax/2 + pScale*90;
            hips.color = puppetColor; hips.strokeWeight = 4;
            new GlueJoint(torso, hips);

            // Left Leg
            leftThigh = createSprite(); 
            leftThigh.width = pScale*30; leftThigh.height = pScale*90; leftThigh.x = xMax/2 - pScale*40; leftThigh.y = yMax/2 + pScale*130;
            leftThigh.color = puppetColor; leftThigh.strokeWeight = 4;
            
            let leftHipHingeA = createSprite(); leftHipHingeA.diameter=pScale*20; leftHipHingeA.x=leftThigh.x; leftHipHingeA.y=yMax/2+pScale*90; leftHipHingeA.color=puppetColor;
            new GlueJoint(leftHipHingeA, hips);
            let leftHipHingeB = createSprite(); leftHipHingeB.diameter=pScale*20; leftHipHingeB.x=leftThigh.x; leftHipHingeB.y=yMax/2+pScale*90; leftHipHingeB.color=puppetColor;
            new GlueJoint(leftHipHingeB, leftThigh);
            new HingeJoint(leftHipHingeA, leftHipHingeB);

            leftLowerLeg = createSprite(); leftLowerLeg.width=pScale*30; leftLowerLeg.height=pScale*90; leftLowerLeg.x=leftThigh.x; leftLowerLeg.y=yMax/2+pScale*200;
            leftLowerLeg.color=puppetColor; leftLowerLeg.strokeWeight=4;
            
            let leftKneeHingeA = createSprite(); leftKneeHingeA.diameter=pScale*20; leftKneeHingeA.x=leftThigh.x; leftKneeHingeA.y=yMax/2+pScale*170; leftKneeHingeA.color=puppetColor;
            new GlueJoint(leftKneeHingeA, leftThigh);
            
            leftKneeHingeB = createSprite(); leftKneeHingeB.diameter=pScale*20; leftKneeHingeB.x=leftThigh.x; leftKneeHingeB.y=yMax/2+pScale*170; leftKneeHingeB.color=puppetColor;
            new HingeJoint(leftKneeHingeA, leftKneeHingeB);
            new GlueJoint(leftKneeHingeB, leftLowerLeg);

            leftFoot = createSprite(); leftFoot.width=pScale*60; leftFoot.height=pScale*30; leftFoot.x=xMax/2-pScale*55; leftFoot.y=yMax/2+pScale*240;
            leftFoot.color=puppetColor; leftFoot.strokeWeight=4;
            new GlueJoint(leftFoot, leftLowerLeg);
            leftFoot.collides(leftThigh);

            // Right Leg
            rightThigh = createSprite(); 
            rightThigh.width = pScale*30; rightThigh.height = pScale*90; rightThigh.x = xMax/2 + pScale*40; rightThigh.y = yMax/2 + pScale*130;
            rightThigh.color = puppetColor; rightThigh.strokeWeight = 4;
            
            let rightHipHingeA = createSprite(); rightHipHingeA.diameter=pScale*20; rightHipHingeA.x=rightThigh.x; rightHipHingeA.y=yMax/2+pScale*90; rightHipHingeA.color=puppetColor;
            new GlueJoint(rightHipHingeA, hips);
            let rightHipHingeB = createSprite(); rightHipHingeB.diameter=pScale*20; rightHipHingeB.x=rightThigh.x; rightHipHingeB.y=yMax/2+pScale*90; rightHipHingeB.color=puppetColor;
            new GlueJoint(rightHipHingeB, rightThigh);
            new HingeJoint(rightHipHingeA, rightHipHingeB);

            rightLowerLeg = createSprite(); rightLowerLeg.width=pScale*30; rightLowerLeg.height=pScale*90; rightLowerLeg.x=rightThigh.x; rightLowerLeg.y=yMax/2+pScale*200;
            rightLowerLeg.color=puppetColor; rightLowerLeg.strokeWeight=4;
            
            let rightKneeHingeA = createSprite(); rightKneeHingeA.diameter=pScale*20; rightKneeHingeA.x=rightThigh.x; rightKneeHingeA.y=yMax/2+pScale*170; rightKneeHingeA.color=puppetColor;
            new GlueJoint(rightKneeHingeA, rightThigh);
            
            rightKneeHingeB = createSprite(); rightKneeHingeB.diameter=pScale*20; rightKneeHingeB.x=rightThigh.x; rightKneeHingeB.y=yMax/2+pScale*170; rightKneeHingeB.color=puppetColor;
            new HingeJoint(rightKneeHingeA, rightKneeHingeB);
            new GlueJoint(rightKneeHingeB, rightLowerLeg);

            rightFoot = createSprite(); rightFoot.width=pScale*60; rightFoot.height=pScale*30; rightFoot.x=xMax/2+pScale*55; rightFoot.y=yMax/2+pScale*240;
            rightFoot.color=puppetColor; rightFoot.strokeWeight=4;
            new GlueJoint(rightFoot, rightLowerLeg);
            rightFoot.collides(rightThigh);

            // Kutu
            box = new Sprite([
                [1, 1], [xMax, 1], [xMax, yMax], [1, yMax], [1, 1]
            ]);
            box.collider = "static";
            box.shape = "chain";
            box.color = HARING_BLUE;
            box.stroke = HARING_BLACK;
            box.strokeWeight = 4;
      };

      p.draw = () => {
        p.background(HARING_YELLOW);
        
        // Video Çizimi (Güvenlik Kontrolü Eklendi)
        p.push();
        p.translate(p.width, 0); 
        p.scale(-1, 1);
        p.tint(255, 255, 255, 255); 
        
        // HATA DÜZELTME: Video hazır değilse çizmeye çalışma
        if (video && video.width > 0) {
            p.image(video, 0, 0, p.width, p.height);
        }
        p.pop();

        // El Kontrolü
        if (hands.length > 0) {
            whichHand = hands[0].handedness;
        }

        p.stroke(HARING_BLACK);
        p.strokeWeight(3);
        
        // Puppet hareketi için head'in tanımlı olduğundan emin ol
        if (hands.length > 0 && head) {
            let jointToTrack = hands[0].keypoints[12];
            if(jointToTrack) {
                head.moveTowards(jointToTrack.x, jointToTrack.y + yGap, 0.5);
                p.line(head.x, head.y, jointToTrack.x, jointToTrack.y);
            }
            
            if (whichHand==='Left') jointToTrack = hands[0].keypoints[16];
            else jointToTrack = hands[0].keypoints[8];
            if(jointToTrack) {
                leftLowerArm.moveTowards(jointToTrack.x, jointToTrack.y + yGap, 0.5);
                p.line(leftLowerArm.x, leftLowerArm.y, jointToTrack.x, jointToTrack.y);
            }
            
            if (whichHand==='Left') jointToTrack = hands[0].keypoints[8];
            else jointToTrack = hands[0].keypoints[16];
            if(jointToTrack) {
                rightLowerArm.moveTowards(jointToTrack.x, jointToTrack.y + yGap, 0.5);
                p.line(rightLowerArm.x, rightLowerArm.y, jointToTrack.x, jointToTrack.y);
            }
            
            if (whichHand==='Left') jointToTrack = hands[0].keypoints[20];
            else jointToTrack = hands[0].keypoints[4];
            if(jointToTrack && leftKneeHingeB) {
                leftKneeHingeB.moveTowards(jointToTrack.x, jointToTrack.y + yGap + 200*pScale, 1);
                p.line(leftKneeHingeB.x, leftKneeHingeB.y, jointToTrack.x, jointToTrack.y);
            }

            if (whichHand==='Right') jointToTrack = hands[0].keypoints[20];
            else jointToTrack = hands[0].keypoints[4];
            if(jointToTrack && rightKneeHingeB) {
                rightKneeHingeB.moveTowards(jointToTrack.x, jointToTrack.y + yGap + 200*pScale, 1);
                p.line(rightKneeHingeB.x, rightKneeHingeB.y, jointToTrack.x, jointToTrack.y);
            }
        }
      };

      changeColorRef.current = () => {
        let colors = [HARING_RED, HARING_BLUE, HARING_GREEN, HARING_ORANGE, '#FFFFFF'];
        let newColor = p.random(colors);
        puppetColor = newColor;
        
        if (pieces && pieces.length) {
            for (let i = 0; i < pieces.length; i++) {
                if (pieces[i] !== box) {
                    pieces[i].color = newColor;
                }
            }
        }
      };

      saveCanvasRef.current = () => {
        let pg = p.createGraphics(p.width, p.height);
        pg.image(p.get(), 0, 0);
        
        let ctx = pg.drawingContext;
        let logoSize = 120;
        let padding = 30;
        let gap = 20;

        let artorithmX = p.width - padding - logoSize;
        let separatorX = artorithmX - (gap / 2) - 10;
        let guguX = separatorX - (gap / 2) - 10 - logoSize;
        let yPos = padding;

        ctx.save();
        ctx.beginPath();
        ctx.arc(guguX + logoSize / 2, yPos + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.fillStyle = 'white'; ctx.fill();
        ctx.lineWidth = 4; ctx.strokeStyle = 'white'; ctx.stroke();
        ctx.clip();
        if (imgGugu) ctx.drawImage(imgGugu.canvas, guguX, yPos, logoSize, logoSize);
        ctx.restore();

        ctx.save();
        ctx.fillStyle = "white";
        ctx.font = "normal 120px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowColor = "black";
        ctx.shadowBlur = 4;
        ctx.fillText("|", separatorX, yPos + logoSize/2);
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.arc(artorithmX + logoSize / 2, yPos + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.fillStyle = 'white'; ctx.fill();
        ctx.lineWidth = 4; ctx.strokeStyle = 'white'; ctx.stroke();
        ctx.clip();
        if (imgArtorithm) ctx.drawImage(imgArtorithm.canvas, artorithmX, yPos, logoSize, logoSize);
        ctx.restore();

        p.save(pg, 'haring_puppet_art.png');
        pg.remove();
      };
    };

    // p5 instance'ını güvenli başlat
    myP5 = new window.p5(sketch);

    return () => {
      if (myP5) {
        myP5.remove();
      }
      const videos = document.querySelectorAll('video');
      videos.forEach(v => v.remove());
    };
  }, []);

  return (
    <div className="min-h-screen bg-stone-900 flex flex-col items-center justify-center font-balsamiq relative overflow-hidden">
        <style>
        {`@import url('https://fonts.googleapis.com/css2?family=Balsamiq+Sans:wght@400;700;900&display=swap');
          .font-balsamiq { font-family: 'Balsamiq Sans', cursive; }`}
      </style>

      {/* HEADER & CONTROLS */}
      <div className="absolute top-4 left-4 z-50 flex flex-col gap-4">
        <button
          onClick={() => navigate('/keith-haring')}
          className="bg-white px-4 py-2 rounded-full font-black border-4 border-black hover:bg-gray-100 flex items-center gap-2 transition-transform hover:scale-105"
        >
          <ArrowLeft size={20} /> BACK
        </button>

        <div className="flex gap-2">
            <button
                onClick={() => changeColorRef.current()}
                className="bg-cyan-400 px-4 py-2 rounded-full font-black border-4 border-black hover:scale-105 transition-transform flex items-center gap-2"
            >
                <RefreshCcw size={20} /> Change Color
            </button>
            <button
                onClick={() => saveCanvasRef.current()}
                className="bg-green-600 text-white px-4 py-2 rounded-full font-black border-4 border-black hover:scale-105 transition-transform flex items-center gap-2"
            >
                <Download size={20} /> Save Image
            </button>
        </div>
      </div>

      {/* LOGO AREA */}
      <div className="absolute top-4 right-4 z-50 flex items-center gap-3 bg-white/10 p-3 rounded-full backdrop-blur-sm border-2 border-white/20">
         <div className="w-16 h-16 rounded-full overflow-hidden border-4 border-white shadow-lg bg-white">
             <img src="/assets/icons/guguArt.jpg" alt="Gugu Art" className="w-full h-full object-cover" />
         </div>
         <span className="text-white font-black text-2xl drop-shadow-[2px_2px_0_rgba(0,0,0,1)]">|</span>
         <div className="w-16 h-16 rounded-full overflow-hidden border-4 border-white shadow-lg bg-white">
             <img src="/assets/icons/artorithm.jpg" alt="Artorithm" className="w-full h-full object-cover" />
         </div>
      </div>

      {/* CANVAS CONTAINER */}
      <div className="relative border-8 border-black rounded-3xl overflow-hidden bg-black shadow-[0_0_50px_rgba(255,255,0,0.3)]">
        <div ref={containerRef} id="p5-container" />
        
        {isLoading && (
            <div className="absolute inset-0 bg-yellow-400 flex flex-col items-center justify-center z-20">
            <Loader2 className="animate-spin w-16 h-16 mb-4" />
            <p className="font-black text-xl">Loading Puppet Physics...</p>
            </div>
        )}
      </div>
    </div>
  );
}