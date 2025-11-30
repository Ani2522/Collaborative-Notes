import React, { useRef, useState, useCallback } from "react";
import { socket } from "../sockets/socket";

interface CanvasDrawingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (dataURL: string) => void;
}

interface DrawingStroke {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  color: string;
  lineWidth: number;
  penStyle?: "solid" | "marker" | "pencil" | "calligraphy" | "spray";
}

export default function CanvasDrawingModal({ isOpen, onClose, onSave }: CanvasDrawingModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState("#000000");
  const [lineWidth, setLineWidth] = useState(3);
  const [penStyle, setPenStyle] = useState<"solid" | "marker" | "pencil" | "calligraphy" | "spray">("solid");
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);

  // Initialize canvas when modal opens
  React.useEffect(() => {
    if (!isOpen || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set canvas size
    canvas.width = 800;
    canvas.height = 600;

    // Set white background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, [isOpen]);

  const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    if ("touches" in e) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY,
      };
    }

    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const drawStroke = (
    ctx: CanvasRenderingContext2D,
    prevX: number,
    prevY: number,
    currentX: number,
    currentY: number,
    strokeColor: string,
    strokeWidth: number,
    style: "solid" | "marker" | "pencil" | "calligraphy" | "spray"
  ) => {
    ctx.save();

    switch (style) {
      case "solid":
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeWidth;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(currentX, currentY);
        ctx.stroke();
        break;

      case "marker":
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeWidth * 1.5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.globalAlpha = 0.4;
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(currentX, currentY);
        ctx.stroke();
        break;

      case "pencil":
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeWidth;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.globalAlpha = 0.7;
        for (let i = 0; i < 3; i++) {
          const offset = (i - 1) * 0.5;
          ctx.beginPath();
          ctx.moveTo(prevX + offset, prevY + offset);
          ctx.lineTo(currentX + offset, currentY + offset);
          ctx.stroke();
        }
        break;

      case "calligraphy":
        const dx = currentX - prevX;
        const dy = currentY - prevY;
        const pressure = Math.min(Math.sqrt(dx * dx + dy * dy) / 10, 1);
        const width = strokeWidth * (0.5 + pressure * 1.5);

        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = width;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(currentX, currentY);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(currentX, currentY, width / 2, 0, Math.PI * 2);
        ctx.fillStyle = strokeColor;
        ctx.fill();
        break;

      case "spray":
        ctx.fillStyle = strokeColor;
        ctx.globalAlpha = 0.6;
        const distance = Math.sqrt(
          Math.pow(currentX - prevX, 2) + Math.pow(currentY - prevY, 2)
        );
        const numDots = Math.max(1, Math.floor(distance / 2));
        
        for (let i = 0; i < numDots; i++) {
          const t = i / numDots;
          const x = prevX + (currentX - prevX) * t;
          const y = prevY + (currentY - prevY) * t;
          const radius = strokeWidth * (0.3 + Math.random() * 0.4);
          const offsetX = (Math.random() - 0.5) * strokeWidth * 2;
          const offsetY = (Math.random() - 0.5) * strokeWidth * 2;
          
          ctx.beginPath();
          ctx.arc(x + offsetX, y + offsetY, radius, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
    }

    ctx.restore();
  };

  const draw = useCallback(
    (currentX: number, currentY: number, prevX: number, prevY: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      drawStroke(ctx, prevX, prevY, currentX, currentY, color, lineWidth, penStyle);
    },
    [color, lineWidth, penStyle]
  );

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const coords = getCoordinates(e);
    setIsDrawing(true);
    lastPosRef.current = coords;
    draw(coords.x, coords.y, coords.x, coords.y);
  };

  const continueDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (!isDrawing) return;

    const coords = getCoordinates(e);
    const prevCoords = lastPosRef.current || coords;
    draw(coords.x, coords.y, prevCoords.x, prevCoords.y);
    lastPosRef.current = coords;
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    lastPosRef.current = null;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dataURL = canvas.toDataURL("image/png");
    onSave(dataURL);
    onClose();
  };

  const colors = [
    "#000000",
    "#FF0000",
    "#00FF00",
    "#0000FF",
    "#FFFF00",
    "#FF00FF",
    "#00FFFF",
    "#FFA500",
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col">
        <div className="p-4 border-b flex justify-between items-center">
          <h2 className="text-xl font-bold text-gray-800">Draw Reference</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-2xl leading-none"
          >
            ×
          </button>
        </div>

        <div className="p-4 border-b flex items-center gap-4 flex-wrap bg-gray-50">
          <div className="flex items-center gap-2 border-r pr-4">
            <label className="text-sm font-medium">Pen Style:</label>
            <div className="flex gap-1 flex-wrap">
              <button
                onClick={() => setPenStyle("solid")}
                className={`px-3 py-1 rounded text-sm ${penStyle === "solid" ? "bg-purple-600 text-white" : "bg-gray-100 hover:bg-gray-200"}`}
                title="Solid Pen"
              >
                🖊️ Solid
              </button>
              <button
                onClick={() => setPenStyle("marker")}
                className={`px-3 py-1 rounded text-sm ${penStyle === "marker" ? "bg-purple-600 text-white" : "bg-gray-100 hover:bg-gray-200"}`}
                title="Marker/Highlighter"
              >
                🖍️ Marker
              </button>
              <button
                onClick={() => setPenStyle("pencil")}
                className={`px-3 py-1 rounded text-sm ${penStyle === "pencil" ? "bg-purple-600 text-white" : "bg-gray-100 hover:bg-gray-200"}`}
                title="Pencil"
              >
                ✏️ Pencil
              </button>
              <button
                onClick={() => setPenStyle("calligraphy")}
                className={`px-3 py-1 rounded text-sm ${penStyle === "calligraphy" ? "bg-purple-600 text-white" : "bg-gray-100 hover:bg-gray-200"}`}
                title="Calligraphy Brush"
              >
                🖋️ Calligraphy
              </button>
              <button
                onClick={() => setPenStyle("spray")}
                className={`px-3 py-1 rounded text-sm ${penStyle === "spray" ? "bg-purple-600 text-white" : "bg-gray-100 hover:bg-gray-200"}`}
                title="Spray Paint"
              >
                🎨 Spray
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-sm">Color:</label>
            <div className="flex gap-1">
              {colors.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded border-2 ${color === c ? "border-blue-600" : "border-gray-300"}`}
                  style={{ backgroundColor: c }}
                  title={c}
                />
              ))}
            </div>
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="w-8 h-8 border rounded cursor-pointer"
            />
          </div>

          <div className="flex items-center gap-2">
            <label className="text-sm">Size:</label>
            <input
              type="range"
              min="1"
              max="20"
              value={lineWidth}
              onChange={(e) => setLineWidth(Number(e.target.value))}
              className="w-24"
            />
            <span className="text-sm w-8">{lineWidth}px</span>
          </div>

          <button
            onClick={clearCanvas}
            className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 text-sm"
          >
            🗑️ Clear
          </button>
        </div>

        <div className="flex-1 overflow-auto p-4 bg-gray-100">
          <div className="flex justify-center">
            <canvas
              ref={canvasRef}
              className="bg-white shadow-lg cursor-crosshair touch-none border border-gray-300"
              style={{ maxWidth: "100%", height: "auto" }}
              onMouseDown={startDrawing}
              onMouseMove={continueDrawing}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              onTouchStart={startDrawing}
              onTouchMove={continueDrawing}
              onTouchEnd={stopDrawing}
            />
          </div>
        </div>

        <div className="p-4 border-t flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
          >
            Insert into Note
          </button>
        </div>
      </div>
    </div>
  );
}

