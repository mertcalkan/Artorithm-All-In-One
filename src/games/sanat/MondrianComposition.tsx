import { useRef, useState, useEffect } from 'react';
import { RefreshCw, Palette } from 'lucide-react';
import BackButton from '../components/BackButton';

interface GridLine {
  type: 'horizontal' | 'vertical';
  position: number;
  id: string;
}

interface Rectangle {
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

const MONDRIAN_COLORS = [
  '#FFFFFF',
  '#E8E8E8',
  '#DC143C',
  '#FFD700',
  '#1E90FF',
];

export default function MondrianComposition() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<'composition' | 'coloring'>('composition');
  const [selectedColor, setSelectedColor] = useState('#DC143C');
  const [horizontalLines, setHorizontalLines] = useState<GridLine[]>([]);
  const [verticalLines, setVerticalLines] = useState<GridLine[]>([]);
  const [rectangles, setRectangles] = useState<Rectangle[]>([]);
  const [draggingLine, setDraggingLine] = useState<GridLine | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = 800;
    canvas.height = 800;

    initializeGrid();
  }, []);

  useEffect(() => {
    calculateRectangles();
  }, [horizontalLines, verticalLines]);

  useEffect(() => {
    drawCanvas();
  }, [rectangles, phase, selectedColor, draggingLine]);

  const initializeGrid = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const hLines: GridLine[] = [
      { type: 'horizontal', position: 0, id: 'h-0' },
      { type: 'horizontal', position: 0.3, id: 'h-1' },
      { type: 'horizontal', position: 0.6, id: 'h-2' },
      { type: 'horizontal', position: 1, id: 'h-3' },
    ];

    const vLines: GridLine[] = [
      { type: 'vertical', position: 0, id: 'v-0' },
      { type: 'vertical', position: 0.4, id: 'v-1' },
      { type: 'vertical', position: 0.7, id: 'v-2' },
      { type: 'vertical', position: 1, id: 'v-3' },
    ];

    setHorizontalLines(hLines);
    setVerticalLines(vLines);
  };

  const calculateRectangles = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const newRectangles: Rectangle[] = [];

    const sortedH = [...horizontalLines].sort((a, b) => a.position - b.position);
    const sortedV = [...verticalLines].sort((a, b) => a.position - b.position);

    for (let i = 0; i < sortedH.length - 1; i++) {
      for (let j = 0; j < sortedV.length - 1; j++) {
        const existingRect = rectangles.find(
          (r) =>
            Math.abs(r.x - sortedV[j].position * canvas.width) < 1 &&
            Math.abs(r.y - sortedH[i].position * canvas.height) < 1
        );

        newRectangles.push({
          x: sortedV[j].position * canvas.width,
          y: sortedH[i].position * canvas.height,
          width: (sortedV[j + 1].position - sortedV[j].position) * canvas.width,
          height: (sortedH[i + 1].position - sortedH[i].position) * canvas.height,
          color: existingRect ? existingRect.color : '#FFFFFF',
        });
      }
    }

    setRectangles(newRectangles);
  };

  const drawCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#F5F5F5';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    rectangles.forEach((rect) => {
      ctx.fillStyle = rect.color;
      ctx.fillRect(rect.x + 5, rect.y + 5, rect.width - 10, rect.height - 10);
    });

    horizontalLines.forEach((line) => {
      const y = line.position * canvas.height;
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();

      if (phase === 'composition' && line.position > 0 && line.position < 1) {
        ctx.fillStyle = draggingLine?.id === line.id ? '#DC143C' : '#333333';
        ctx.beginPath();
        ctx.arc(canvas.width / 2, y, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    verticalLines.forEach((line) => {
      const x = line.position * canvas.width;
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();

      if (phase === 'composition' && line.position > 0 && line.position < 1) {
        ctx.fillStyle = draggingLine?.id === line.id ? '#DC143C' : '#333333';
        ctx.beginPath();
        ctx.arc(x, canvas.height / 2, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  };

  const getCanvasCoordinates = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const { x, y } = getCanvasCoordinates(e.clientX, e.clientY);

    if (phase === 'composition') {
      for (const line of horizontalLines) {
        if (line.position > 0 && line.position < 1) {
          const lineY = line.position * canvas.height;
          if (Math.abs(y - lineY) < 20) {
            setDraggingLine(line);
            return;
          }
        }
      }

      for (const line of verticalLines) {
        if (line.position > 0 && line.position < 1) {
          const lineX = line.position * canvas.width;
          if (Math.abs(x - lineX) < 20) {
            setDraggingLine(line);
            return;
          }
        }
      }
    } else if (phase === 'coloring') {
      for (const rect of rectangles) {
        if (
          x >= rect.x &&
          x <= rect.x + rect.width &&
          y >= rect.y &&
          y <= rect.y + rect.height
        ) {
          setRectangles((prev) =>
            prev.map((r) =>
              r.x === rect.x && r.y === rect.y ? { ...r, color: selectedColor } : r
            )
          );
          return;
        }
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!draggingLine || phase !== 'composition') return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const { x, y } = getCanvasCoordinates(e.clientX, e.clientY);

    if (draggingLine.type === 'horizontal') {
      const newPosition = Math.max(0.05, Math.min(0.95, y / canvas.height));
      setHorizontalLines((prev) =>
        prev.map((line) =>
          line.id === draggingLine.id ? { ...line, position: newPosition } : line
        )
      );
      setDraggingLine({ ...draggingLine, position: newPosition });
    } else {
      const newPosition = Math.max(0.05, Math.min(0.95, x / canvas.width));
      setVerticalLines((prev) =>
        prev.map((line) =>
          line.id === draggingLine.id ? { ...line, position: newPosition } : line
        )
      );
      setDraggingLine({ ...draggingLine, position: newPosition });
    }
  };

  const handleMouseUp = () => {
    setDraggingLine(null);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const touch = e.touches[0];
    const canvas = canvasRef.current;
    if (!canvas) return;

    const { x, y } = getCanvasCoordinates(touch.clientX, touch.clientY);

    if (phase === 'composition') {
      for (const line of horizontalLines) {
        if (line.position > 0 && line.position < 1) {
          const lineY = line.position * canvas.height;
          if (Math.abs(y - lineY) < 30) {
            setDraggingLine(line);
            return;
          }
        }
      }

      for (const line of verticalLines) {
        if (line.position > 0 && line.position < 1) {
          const lineX = line.position * canvas.width;
          if (Math.abs(x - lineX) < 30) {
            setDraggingLine(line);
            return;
          }
        }
      }
    } else if (phase === 'coloring') {
      for (const rect of rectangles) {
        if (
          x >= rect.x &&
          x <= rect.x + rect.width &&
          y >= rect.y &&
          y <= rect.y + rect.height
        ) {
          setRectangles((prev) =>
            prev.map((r) =>
              r.x === rect.x && r.y === rect.y ? { ...r, color: selectedColor } : r
            )
          );
          return;
        }
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (!draggingLine || phase !== 'composition') return;

    const touch = e.touches[0];
    const canvas = canvasRef.current;
    if (!canvas) return;

    const { x, y } = getCanvasCoordinates(touch.clientX, touch.clientY);

    if (draggingLine.type === 'horizontal') {
      const newPosition = Math.max(0.05, Math.min(0.95, y / canvas.height));
      setHorizontalLines((prev) =>
        prev.map((line) =>
          line.id === draggingLine.id ? { ...line, position: newPosition } : line
        )
      );
      setDraggingLine({ ...draggingLine, position: newPosition });
    } else {
      const newPosition = Math.max(0.05, Math.min(0.95, x / canvas.width));
      setVerticalLines((prev) =>
        prev.map((line) =>
          line.id === draggingLine.id ? { ...line, position: newPosition } : line
        )
      );
      setDraggingLine({ ...draggingLine, position: newPosition });
    }
  };

  const handleTouchEnd = () => {
    setDraggingLine(null);
  };

  const resetComposition = () => {
    initializeGrid();
    setRectangles([]);
    setPhase('composition');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-400 via-yellow-300 to-blue-400 overflow-hidden relative">
      <BackButton />

      <div className="fixed top-6 right-6 z-50 bg-white/90 backdrop-blur-sm rounded-2xl px-6 py-4 shadow-lg max-w-xs">
        <h2 className="text-xl font-bold text-gray-800 mb-2">Dynamic Composition</h2>
        <p className="text-sm text-gray-600 mb-4">
          {phase === 'composition'
            ? 'Drag the black lines to adjust the grid composition'
            : 'Click rectangles to fill them with color'}
        </p>

        <div className="flex gap-3 mb-4">
          <button
            onClick={() => setPhase('composition')}
            className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all ${
              phase === 'composition'
                ? 'bg-gray-800 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Compose
          </button>
          <button
            onClick={() => setPhase('coloring')}
            className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all ${
              phase === 'coloring'
                ? 'bg-gray-800 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Color
          </button>
        </div>

        {phase === 'coloring' && (
          <div className="mb-4">
            <div className="flex items-center gap-2 mb-2">
              <Palette className="w-5 h-5 text-gray-600" />
              <span className="text-sm font-medium text-gray-700">Fill Color</span>
            </div>
            <div className="flex gap-2">
              {MONDRIAN_COLORS.map((color) => (
                <button
                  key={color}
                  onClick={() => setSelectedColor(color)}
                  className={`w-10 h-10 rounded-lg transition-all border-2 ${
                    selectedColor === color
                      ? 'ring-4 ring-blue-500 scale-110 border-gray-800'
                      : 'border-gray-300 hover:scale-105'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>
        )}

        <button
          onClick={resetComposition}
          className="w-full bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white px-4 py-3 rounded-xl transition-all shadow-lg font-medium flex items-center justify-center gap-2"
        >
          <RefreshCw className="w-5 h-5" />
          Reset Grid
        </button>

        <div className="mt-4 p-3 bg-blue-50 rounded-xl">
          <p className="text-xs text-gray-600">
            <strong>Tip:</strong> Mondrian's art is about creating visual balance through dynamic asymmetry!
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center min-h-screen p-8">
        <div className="bg-white p-8 rounded-3xl shadow-2xl">
          <canvas
            ref={canvasRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className={`max-w-full h-auto rounded-xl shadow-lg ${
              phase === 'composition' ? 'cursor-move' : 'cursor-pointer'
            } touch-none`}
          />
        </div>
      </div>
    </div>
  );
}
