import {
    FilesetResolver,
    HandLandmarker
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0";

"use strict";

// --- CONFIG ---
const CONFIG = {
    pieceCount: 10,
    images: [
        "images/frog-image.png",
        "images/cat-image.png",
        "images/giraffe-image.png",
        "images/dog-image.jpg",
        "images/horse-image.jpg",
        "images/parrot-image.jpg",
        "images/goat-image.jpg",
        "images/cheeta-image.jpg",
        "images/panda-image-2.jpg",
    ]
};

// --- RANDOMIZATION LOGIC ---
// Fisher-Yates shuffle algorithm to randomize the image order on launch
function shuffleConfigImages() {
    for (let i = CONFIG.images.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [CONFIG.images[i], CONFIG.images[j]] = [CONFIG.images[j], CONFIG.images[i]];
    }
    console.log("🎲 Questions randomized for this session.");
}
// Run immediately
shuffleConfigImages();


// --- AUDIO MANAGER ---
const AudioManager = {
    isMuted: false,
    volume: 1.0,
    
    sounds: {
        snap: new Audio('audio/snap.mp3'), // Optional placeholder
        question: new Audio('audio/question.mp3'),
        successList: [
            'audio/bravo.mp3',
            'audio/congrats.mp3',
            'audio/super.mp3',
            'audio/wellDone.mp3'
        ]
    },

    playSnap() {
        if (this.isMuted) return;
        // Simple oscillator beep for snap feedback
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.setValueAtTime(600, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.2 * this.volume, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
        osc.start();
        osc.stop(ctx.currentTime + 0.15);
    },

    playQuestion() {
        if (this.isMuted) return;
        this.sounds.question.volume = this.volume;
        this.sounds.question.currentTime = 0;
        this.sounds.question.play().catch(e => console.log("Audio play failed (interaction needed):", e));
    },

    playSuccess(onCompleteCallback) {
        if (this.isMuted) {
            if (onCompleteCallback) onCompleteCallback();
            return;
        }

        const randomIndex = Math.floor(Math.random() * this.sounds.successList.length);
        const audioSrc = this.sounds.successList[randomIndex];
        const audio = new Audio(audioSrc);
        
        audio.volume = this.volume;
        audio.play();

        audio.onended = () => {
            if (onCompleteCallback) onCompleteCallback();
        };
    },

    setVolume(val) {
        this.volume = val;
    },

    toggleMute() {
        this.isMuted = !this.isMuted;
        return this.isMuted;
    }
};

function playVoiceAssistant() {
    console.log("🔊 Voice Assistant Triggered...");
}

// --- MATH HELPERS ---
const mhypot = Math.hypot,
    mrandom = Math.random,
    mmax = Math.max,
    mmin = Math.min,
    mround = Math.round,
    mfloor = Math.floor,
    mabs = Math.abs;

function alea(min, max) {
    if (typeof max == 'undefined') return min * mrandom();
    return min + (max - min) * mrandom();
}

function intAlea(min, max) {
    if (typeof max == 'undefined') {
        max = min;
        min = 0;
    }
    return mfloor(min + (max - min) * mrandom());
}

function arrayShuffle(array) {
    let k1, temp;
    for (let k = array.length - 1; k >= 1; --k) {
        k1 = intAlea(0, k + 1);
        temp = array[k];
        array[k] = array[k1];
        array[k1] = temp;
    }
    return array;
}

// --- GEOMETRY CLASSES ---
class Point {
    constructor(x, y) {
        this.x = Number(x);
        this.y = Number(y);
    }
}

class Segment {
    constructor(p1, p2) {
        this.p1 = new Point(p1.x, p1.y);
        this.p2 = new Point(p2.x, p2.y);
    }
    dx() { return this.p2.x - this.p1.x; }
    dy() { return this.p2.y - this.p1.y; }
    pointOnRelative(coeff) {
        let dx = this.dx();
        let dy = this.dy();
        return new Point(this.p1.x + coeff * dx, this.p1.y + coeff * dy);
    }
}

class Side {
    constructor() {
        this.type = "";
        this.points = [];
    }
    reversed() {
        const ns = new Side();
        ns.type = this.type;
        ns.points = this.points.slice().reverse();
        return ns;
    }
    scale(puzzle) {
        const coefx = puzzle.scalex;
        const coefy = puzzle.scaley;
        this.scaledPoints = this.points.map(p => new Point(p.x * coefx, p.y * coefy));
    }
    drawPath(ctx, shiftx, shifty, withoutMoveTo) {
        if (!withoutMoveTo) {
            ctx.moveTo(this.scaledPoints[0].x + shiftx, this.scaledPoints[0].y + shifty);
        }
        if (this.type == "d") {
            ctx.lineTo(this.scaledPoints[1].x + shiftx, this.scaledPoints[1].y + shifty);
        } else {
            for (let k = 1; k < this.scaledPoints.length - 1; k += 3) {
                ctx.bezierCurveTo(this.scaledPoints[k].x + shiftx, this.scaledPoints[k].y + shifty,
                    this.scaledPoints[k + 1].x + shiftx, this.scaledPoints[k + 1].y + shifty,
                    this.scaledPoints[k + 2].x + shiftx, this.scaledPoints[k + 2].y + shifty);
            }
        }
    }
}

function twist0(side, ca, cb) {
    const seg0 = new Segment(side.points[0], side.points[1]);
    const dxh = seg0.dx();
    const dyh = seg0.dy();
    const seg1 = new Segment(ca, cb);
    const mid0 = seg0.pointOnRelative(0.5);
    const mid1 = seg1.pointOnRelative(0.5);
    const segMid = new Segment(mid0, mid1);
    const dxv = segMid.dx();
    const dyv = segMid.dy();
    const scalex = alea(0.8, 1);
    const scaley = alea(0.9, 1);
    const mid = alea(0.45, 0.55);

    function pointAt(coeffh, coeffv) {
        return new Point(seg0.p1.x + coeffh * dxh + coeffv * dxv, seg0.p1.y + coeffh * dyh + coeffv * dyv)
    }

    const pa = pointAt(mid - 1 / 12 * scalex, 1 / 12 * scaley);
    const pb = pointAt(mid - 2 / 12 * scalex, 3 / 12 * scaley);
    const pc = pointAt(mid, 4 / 12 * scaley);
    const pd = pointAt(mid + 2 / 12 * scalex, 3 / 12 * scaley);
    const pe = pointAt(mid + 1 / 12 * scalex, 1 / 12 * scaley);

    side.points = [seg0.p1,
        new Point(seg0.p1.x + 5 / 12 * dxh * 0.52, seg0.p1.y + 5 / 12 * dyh * 0.52),
        new Point(pa.x - 1 / 12 * dxv * 0.72, pa.y - 1 / 12 * dyv * 0.72), pa, new Point(pa.x + 1 / 12 * dxv * 0.72, pa.y + 1 / 12 * dyv * 0.72),
        new Point(pb.x - 1 / 12 * dxv * 0.92, pb.y - 1 / 12 * dyv * 0.92), pb, new Point(pb.x + 1 / 12 * dxv * 0.52, pb.y + 1 / 12 * dyv * 0.52),
        new Point(pc.x - 2 / 12 * dxh * 0.40, pc.y - 2 / 12 * dyh * 0.40), pc, new Point(pc.x + 2 / 12 * dxh * 0.40, pc.y + 2 / 12 * dyh * 0.40),
        new Point(pd.x + 1 / 12 * dxv * 0.52, pd.y + 1 / 12 * dyv * 0.52), pd, new Point(pd.x - 1 / 12 * dxv * 0.92, pd.y - 1 / 12 * dyv * 0.92),
        new Point(pe.x + 1 / 12 * dxv * 0.72, pe.y + 1 / 12 * dyv * 0.72), pe, new Point(pe.x - 1 / 12 * dxv * 0.72, pe.y - 1 / 12 * dyv * 0.72),
        new Point(seg0.p2.x - 5 / 12 * dxh * 0.52, seg0.p2.y - 5 / 12 * dyh * 0.52),
        seg0.p2
    ];
    side.type = "z";
}

class Piece {
    constructor(kx, ky) {
        this.ts = new Side();
        this.rs = new Side();
        this.bs = new Side();
        this.ls = new Side();
        this.kx = kx;
        this.ky = ky;
    }
    scale(puzzle) {
        this.ts.scale(puzzle);
        this.rs.scale(puzzle);
        this.bs.scale(puzzle);
        this.ls.scale(puzzle);
    }
}

class PolyPiece {
    constructor(initialPiece, puzzle) {
        this.pckxmin = initialPiece.kx;
        this.pckxmax = initialPiece.kx + 1;
        this.pckymin = initialPiece.ky;
        this.pckymax = initialPiece.ky + 1;
        this.pieces = [initialPiece];
        this.puzzle = puzzle;
        this.listLoops();
        this.canvas = document.createElement('CANVAS');
        puzzle.container.appendChild(this.canvas);
        this.canvas.classList.add('polypiece');
        this.ctx = this.canvas.getContext("2d");
        this.isLocked = false;
        this.correctX = puzzle.boardLeft + (initialPiece.kx * puzzle.scalex) - (puzzle.scalex * 0.5);
        this.correctY = puzzle.boardTop + (initialPiece.ky * puzzle.scaley) - (puzzle.scaley * 0.5);
    }
    listLoops() {
        const edgeIsCommon = (kx, ky, edge) => {
            switch (edge) {
                case 0: ky--; break;
                case 1: kx++; break;
                case 2: ky++; break;
                case 3: kx--; break;
            }
            return this.pieces.some(p => p.kx == kx && p.ky == ky);
        };
        let tbEdges = [];
        this.pieces.forEach((p, k) => {
            for (let ke = 0; ke < 4; ke++) {
                if (!edgeIsCommon(p.kx, p.ky, ke)) tbEdges.push({
                    kx: p.kx,
                    ky: p.ky,
                    edge: ke,
                    kp: k
                });
            }
        });
        this.tbLoops = [];
        while (tbEdges.length > 0) {
            let loop = [],
                curr = tbEdges[0];
            let safety = 0;
            do {
                loop.push(curr);
                tbEdges.splice(tbEdges.indexOf(curr), 1);
                let nextPos = [
                    [{dkx: 0,dky: 0,edge: 1}, {dkx: 1,dky: 0,edge: 0}, {dkx: 1,dky: -1,edge: 3}],
                    [{dkx: 0,dky: 0,edge: 2}, {dkx: 0,dky: 1,edge: 1}, {dkx: 1,dky: 1,edge: 0}],
                    [{dkx: 0,dky: 0,edge: 3}, {dkx: -1,dky: 0,edge: 2}, {dkx: -1,dky: 1,edge: 1}],
                    [{dkx: 0,dky: 0,edge: 0}, {dkx: 0,dky: -1,edge: 3}, {dkx: -1,dky: -1,edge: 2}]
                ][curr.edge];
                let found = false;
                for (let tryOpt of nextPos) {
                    let next = tbEdges.find(e => e.kx == curr.kx + tryOpt.dkx && e.ky == curr.ky + tryOpt.dky && e.edge == tryOpt.edge);
                    if (next) {
                        curr = next;
                        found = true;
                        break;
                    }
                }
                if (!found) break;
            } while (++safety < 1000);
            this.tbLoops.push(loop.map(edge => {
                let cell = this.pieces[edge.kp];
                return [cell.ts, cell.rs, cell.bs, cell.ls][edge.edge];
            }));
        }
    }
    drawPath(ctx, shiftx, shifty) {
        this.tbLoops.forEach(loop => {
            let without = false;
            loop.forEach(side => {
                side.drawPath(ctx, shiftx, shifty, without);
                without = true;
            });
            ctx.closePath();
        });
    }
    drawImage() {
        const puzzle = this.puzzle;
        this.nx = this.pckxmax - this.pckxmin + 1;
        this.ny = this.pckymax - this.pckymin + 1;
        this.canvas.width = this.nx * puzzle.scalex;
        this.canvas.height = this.ny * puzzle.scaley;
        this.offsx = (this.pckxmin - 0.5) * puzzle.scalex;
        this.offsy = (this.pckymin - 0.5) * puzzle.scaley;
        const path = new Path2D();
        this.drawPath(path, -this.offsx, -this.offsy);
        this.pieces.forEach(pp => {
            this.ctx.save();
            const pPath = new Path2D();
            const shiftx = -this.offsx;
            const shifty = -this.offsy;
            pp.ts.drawPath(pPath, shiftx, shifty, false);
            pp.rs.drawPath(pPath, shiftx, shifty, true);
            pp.bs.drawPath(pPath, shiftx, shifty, true);
            pp.ls.drawPath(pPath, shiftx, shifty, true);
            pPath.closePath();
            this.ctx.clip(pPath);
            const srcx = pp.kx ? ((pp.kx - 0.5) * puzzle.scalex) : 0;
            const srcy = pp.ky ? ((pp.ky - 0.5) * puzzle.scaley) : 0;
            const destx = (pp.kx ? 0 : puzzle.scalex / 2) + (pp.kx - this.pckxmin) * puzzle.scalex;
            const desty = (pp.ky ? 0 : puzzle.scaley / 2) + (pp.ky - this.pckymin) * puzzle.scaley;
            let w = 2 * puzzle.scalex;
            let h = 2 * puzzle.scaley;
            this.ctx.drawImage(puzzle.gameCanvas, srcx, srcy, w, h, destx, desty, w, h);
            this.ctx.translate(puzzle.embossThickness / 2, -puzzle.embossThickness / 2);
            this.ctx.lineWidth = puzzle.embossThickness;
            this.ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
            this.ctx.stroke(pPath);
            this.ctx.translate(-puzzle.embossThickness, puzzle.embossThickness);
            this.ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
            this.ctx.stroke(pPath);
            this.ctx.restore();
        });
    }
    moveTo(x, y) {
        if (this.isLocked) return;
        const cw = this.canvas.width;
        const ch = this.canvas.height;
        const maxX = this.puzzle.contWidth - cw * 0.1;
        const maxY = this.puzzle.contHeight - ch * 0.1;
        const minX = -cw * 0.9;
        const minY = -ch * 0.9;
        this.x = Math.max(minX, Math.min(x, maxX));
        this.y = Math.max(minY, Math.min(y, maxY));
        this.canvas.style.transform = `translate3d(${this.x}px, ${this.y}px, 0)`;
    }
    snapTo(x, y) {
        this.x = x;
        this.y = y;
        this.canvas.style.transform = `translate3d(${this.x}px, ${this.y}px, 0)`;
        this.canvas.classList.add('locked');
        this.isLocked = true;
    }
    isPointInPath(p) {
        const rect = this.canvas.getBoundingClientRect();
        const relX = p.x - rect.left;
        const relY = p.y - rect.top;
        const path = new Path2D();
        this.drawPath(path, -this.offsx, -this.offsy);
        return this.ctx.isPointInPath(path, relX, relY);
    }
}

class Puzzle {
    constructor() {
        this.container = document.getElementById("forPuzzle");
        this.guideCanvas = document.getElementById("guideCanvas");
        this.isGameOver = false;
        this.setupEvents();
        this.srcImage = new Image();
        this.srcImage.crossOrigin = "Anonymous";
        this.srcImage.onload = () => this.initGame();
        this.resizeTimer = null;
    }
    setupEvents() {
        const getPos = (e) => {
            const rect = this.container.getBoundingClientRect();
            const cx = e.clientX || (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
            const cy = e.clientY || (e.touches && e.touches[0] ? e.touches[0].clientY : 0);
            return {
                x: cx - rect.left,
                y: cy - rect.top
            };
        };
        this.container.addEventListener("mousedown", e => {
            if (!this.isGameOver) this.handleStart(getPos(e));
        });
        this.container.addEventListener("touchstart", e => {
            if (!this.isGameOver) this.handleStart(getPos(e));
        }, {
            passive: false
        });
        window.addEventListener("mousemove", e => {
            if (this.drag) {
                e.preventDefault();
                this.handleMove(getPos(e));
            }
        });
        window.addEventListener("touchmove", e => {
            if (this.drag) {
                e.preventDefault();
                this.handleMove(getPos(e));
            }
        }, {
            passive: false
        });
        window.addEventListener("mouseup", () => this.handleEnd());
        window.addEventListener("touchend", () => this.handleEnd());
        window.addEventListener("resize", () => {
            const startModal = document.getElementById("startModal");
            if (startModal && !startModal.classList.contains("hidden")) {
                clearTimeout(this.resizeTimer);
                this.resizeTimer = setTimeout(() => this.initGame(), 200);
            }
        });
    }
    loadLevel(imgSrc) {
        this.container.innerHTML = "";
        this.isGameOver = false;
        this.srcImage.src = imgSrc;
        AudioManager.playQuestion();
    }
    initGame() {
        this.container.innerHTML = "";
        this.isGameOver = false;
        this.contWidth = window.innerWidth;
        this.contHeight = window.innerHeight;
        let wn = this.srcImage.naturalWidth,
            hn = this.srcImage.naturalHeight;
        const boardMaxWidth = this.contWidth * 0.80;
        const boardMaxHeight = this.contHeight * 0.80;
        let ratio = Math.min(boardMaxWidth / wn, boardMaxHeight / hn);
        this.gameWidth = mround(wn * ratio);
        this.gameHeight = mround(hn * ratio);
        this.boardLeft = (this.contWidth - this.gameWidth) / 2;
        this.boardTop = (this.contHeight - this.gameHeight) / 2;
        this.gameCanvas = document.createElement("canvas");
        this.gameCanvas.width = this.gameWidth;
        this.gameCanvas.height = this.gameHeight;
        this.gameCtx = this.gameCanvas.getContext("2d");
        this.gameCtx.drawImage(this.srcImage, 0, 0, this.gameWidth, this.gameHeight);
        const totalPieces = CONFIG.pieceCount;
        const imgAspect = this.gameWidth / this.gameHeight;
        let bestDiff = Infinity,
            bestNx = 1,
            bestNy = 1;
        for (let nx = 1; nx <= totalPieces; nx++) {
            if (totalPieces % nx === 0) {
                let ny = totalPieces / nx;
                let currentAspect = nx / ny;
                let diff = Math.abs(currentAspect - imgAspect);
                if (diff < bestDiff) {
                    bestDiff = diff;
                    bestNx = nx;
                    bestNy = ny;
                }
            }
        }
        this.nx = bestNx;
        this.ny = bestNy;
        this.scalex = this.gameWidth / this.nx;
        this.scaley = this.gameHeight / this.ny;
        this.dConnect = Math.max(30, Math.min(this.scalex, this.scaley) / 2.0);
        this.embossThickness = Math.min(2 + this.scalex / 200 * (5 - 2), 5);
        this.createPieces();
        this.drawGuide();
        this.polyPieces.forEach(pp => {
            pp.drawImage();
            let safeX, safeY;
            const side = Math.random();
            const padding = 20;
            if (side < 0.33) {
                safeX = alea(10, this.boardLeft - pp.canvas.width - padding);
                safeY = alea(50, this.contHeight - pp.canvas.height);
            } else if (side < 0.66) {
                safeX = alea(this.boardLeft + this.gameWidth + padding, this.contWidth - pp.canvas.width);
                safeY = alea(50, this.contHeight - pp.canvas.height);
            } else {
                safeX = alea(0, this.contWidth - pp.canvas.width);
                safeY = alea(this.boardTop + this.gameHeight + padding, this.contHeight - pp.canvas.height);
            }
            safeX = Math.max(10, Math.min(safeX, this.contWidth - pp.canvas.width - 10));
            safeY = Math.max(10, Math.min(safeY, this.contHeight - pp.canvas.height - 10));
            pp.moveTo(safeX, safeY);
        });
        this.evaluateZIndex();
    }
    drawGuide() {
        this.guideCanvas.width = this.contWidth;
        this.guideCanvas.height = this.contHeight;
        const ctx = this.guideCanvas.getContext('2d');
        ctx.clearRect(0, 0, this.contWidth, this.contHeight);
        ctx.save();
        ctx.translate(this.boardLeft, this.boardTop);
        ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
        ctx.shadowBlur = 20;
        this.polyPieces.forEach(pp => {
            ctx.beginPath();
            pp.tbLoops.forEach(loop => {
                let without = false;
                loop.forEach(side => {
                    side.drawPath(ctx, 0, 0, without);
                    without = true;
                });
                ctx.closePath();
            });
            ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
            ctx.fill();
            ctx.save();
            ctx.shadowBlur = 0;
            ctx.lineWidth = 2;
            ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
            ctx.setLineDash([5, 5]);
            ctx.stroke();
            ctx.restore();
        });
        ctx.restore();
    }
    createPieces() {
        const corners = [];
        const coeffDecentr = 0.12;
        for (let ky = 0; ky <= this.ny; ++ky) {
            corners[ky] = [];
            for (let kx = 0; kx <= this.nx; ++kx) {
                corners[ky][kx] = new Point(kx + alea(-coeffDecentr, coeffDecentr), ky + alea(-coeffDecentr, coeffDecentr));
                if (kx == 0) corners[ky][kx].x = 0;
                if (kx == this.nx) corners[ky][kx].x = this.nx;
                if (ky == 0) corners[ky][kx].y = 0;
                if (ky == this.ny) corners[ky][kx].y = this.ny;
            }
        }
        this.polyPieces = [];
        let pieces = [];
        for (let ky = 0; ky < this.ny; ++ky) {
            pieces[ky] = [];
            for (let kx = 0; kx < this.nx; ++kx) {
                let np = new Piece(kx, ky);
                if (ky == 0) {
                    np.ts.points = [corners[ky][kx], corners[ky][kx + 1]];
                    np.ts.type = "d";
                } else {
                    np.ts = pieces[ky - 1][kx].bs.reversed();
                }
                np.rs.points = [corners[ky][kx + 1], corners[ky + 1][kx + 1]];
                np.rs.type = "d";
                if (kx < this.nx - 1) {
                    if (intAlea(2)) twist0(np.rs, corners[ky][kx], corners[ky + 1][kx]);
                    else twist0(np.rs, corners[ky][kx + 2], corners[ky + 1][kx + 2]);
                }
                if (kx == 0) {
                    np.ls.points = [corners[ky + 1][kx], corners[ky][kx]];
                    np.ls.type = "d";
                } else {
                    np.ls = pieces[ky][kx - 1].rs.reversed();
                }
                np.bs.points = [corners[ky + 1][kx + 1], corners[ky + 1][kx]];
                np.bs.type = "d";
                if (ky < this.ny - 1) {
                    if (intAlea(2)) twist0(np.bs, corners[ky][kx + 1], corners[ky][kx]);
                    else twist0(np.bs, corners[ky + 2][kx + 1], corners[ky + 2][kx]);
                }
                np.scale(this);
                pieces[ky][kx] = np;
                this.polyPieces.push(new PolyPiece(np, this));
            }
        }
        arrayShuffle(this.polyPieces);
    }
    handleStart(pos) {
        for (let i = this.polyPieces.length - 1; i >= 0; i--) {
            let pp = this.polyPieces[i];
            if (!pp.isLocked && pp.isPointInPath(pos)) {
                this.drag = {
                    pp: pp,
                    offsetX: pos.x - pp.x,
                    offsetY: pos.y - pp.y
                };
                this.polyPieces.splice(i, 1);
                this.polyPieces.push(pp);
                this.evaluateZIndex();
                return;
            }
        }
    }
    handleMove(pos) {
        if (this.drag) {
            this.drag.pp.moveTo(pos.x - this.drag.offsetX, pos.y - this.drag.offsetY);
        }
    }
    handleEnd() {
        if (!this.drag) return;
        let moved = this.drag.pp;
        this.drag = null;
        const dist = mhypot(moved.x - moved.correctX, moved.y - moved.correctY);
        if (dist < this.dConnect) {
            AudioManager.playSnap();
            moved.snapTo(moved.correctX, moved.correctY);
            const allLocked = this.polyPieces.every(p => p.isLocked);
            if (allLocked) {
                this.gameWon();
            }
        }
    }
    evaluateZIndex() {
        this.polyPieces.forEach((pp, k) => {
            pp.canvas.style.zIndex = pp.isLocked ? 10 : k + 20;
        });
    }
    gameWon() {
        this.isGameOver = true;
        AudioManager.playSuccess(() => {
            playVoiceAssistant();
        });
        setTimeout(() => {
            document.getElementById("successModal").classList.remove("hidden");
        }, 1500);
    }
}

const puzzleGame = new Puzzle();
let currentLevelIndex = 0;
const gameController = {
    startGame: () => {
        document.getElementById("startModal").classList.add("hidden");
        puzzleGame.loadLevel(CONFIG.images[currentLevelIndex]);
    },
    nextLevel: () => {
        currentLevelIndex = (currentLevelIndex + 1) % CONFIG.images.length;
        document.getElementById("successModal").classList.add("hidden");
        puzzleGame.loadLevel(CONFIG.images[currentLevelIndex]);
    },
    restart: () => {
        document.getElementById("successModal").classList.add("hidden");
        puzzleGame.loadLevel(CONFIG.images[currentLevelIndex]);
    },
    showMenu: () => {
        document.getElementById("startModal").classList.remove("hidden");
        document.getElementById("successModal").classList.add("hidden");
    },
    toggleSound: () => {
        const isMuted = AudioManager.toggleMute();
        const btn = document.getElementById("btn-sound");
        btn.style.opacity = isMuted ? "0.5" : "1";
    },
    setVolume: (val) => {
        AudioManager.setVolume(val);
    }
};
window.gameController = gameController;

class HandInputController {
    constructor() {
        this.video = document.getElementById('webcam');
        this.cursor = document.getElementById('handCursor');
        this.landmarker = null;
        this.lastVideoTime = -1;
        this.smoothing = 0.15;
        this.pinchThresholds = { start: 0.05, stop: 0.08 };
        this.currentPos = { x: 0, y: 0 };
        this.targetPos = { x: 0, y: 0 };
        this.isPinching = false;
        this.init();
    }
    async init() {
        try {
            const vision = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm");
            this.landmarker = await HandLandmarker.createFromOptions(vision, {
                baseOptions: {
                    modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
                    delegate: "GPU"
                },
                runningMode: "VIDEO",
                numHands: 1
            });
            this.startCamera();
        } catch (e) {
            console.error("Mediapipe failed to load:", e);
        }
    }
    startCamera() {
        const constraints = {
            video: {
                width: { ideal: 640 },
                height: { ideal: 480 },
                frameRate: { ideal: 30 }
            }
        };
        navigator.mediaDevices.getUserMedia(constraints).then((stream) => {
            this.video.srcObject = stream;
            this.video.addEventListener("loadeddata", () => {
                this.startLoops();
            });
        });
    }
    startLoops() {
        const renderLoop = () => {
            this.updatePhysics();
            requestAnimationFrame(renderLoop);
        };
        requestAnimationFrame(renderLoop);
        const detectionLoop = async () => {
            await this.detectHands();
            requestAnimationFrame(detectionLoop);
        };
        detectionLoop();
    }
    updatePhysics() {
        this.currentPos.x += (this.targetPos.x - this.currentPos.x) * this.smoothing;
        this.currentPos.y += (this.targetPos.y - this.currentPos.y) * this.smoothing;
        this.cursor.style.transform = `translate3d(${this.currentPos.x}px, ${this.currentPos.y}px, 0)`;
        if (this.isPinching) {
            this.cursor.classList.add('pinching');
            puzzleGame.handleMove({
                x: this.currentPos.x,
                y: this.currentPos.y
            });
        } else {
            this.cursor.classList.remove('pinching');
        }
    }
    async detectHands() {
        if (!this.landmarker || this.video.paused) return;
        if (this.video.currentTime !== this.lastVideoTime) {
            this.lastVideoTime = this.video.currentTime;
            const startTimeMs = performance.now();
            const results = this.landmarker.detectForVideo(this.video, startTimeMs);
            if (results.landmarks && results.landmarks.length > 0) {
                const landmarks = results.landmarks[0];
                const thumb = landmarks[4];
                const index = landmarks[8];
                const midX = (thumb.x + index.x) / 2;
                const midY = (thumb.y + index.y) / 2;
                this.targetPos.x = (1 - midX) * window.innerWidth;
                this.targetPos.y = midY * window.innerHeight;
                this.handlePinchState(thumb, index);
                this.cursor.style.display = 'block';
            }
        }
    }
    handlePinchState(thumb, index) {
        const dist = Math.hypot(thumb.x - index.x, thumb.y - index.y);
        let newPinchState = this.isPinching;
        if (this.isPinching) {
            if (dist > this.pinchThresholds.stop) newPinchState = false;
        } else {
            if (dist < this.pinchThresholds.start) newPinchState = true;
        }
        if (newPinchState !== this.isPinching) {
            this.isPinching = newPinchState;
            if (this.isPinching) {
                puzzleGame.handleStart({
                    x: this.currentPos.x,
                    y: this.currentPos.y
                });
            } else {
                puzzleGame.handleEnd();
            }
        }
    }
}
new HandInputController();