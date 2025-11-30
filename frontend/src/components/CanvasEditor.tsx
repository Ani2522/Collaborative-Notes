import React, { useRef, useEffect, useState, useCallback } from "react";
import { socket } from "../sockets/socket";
import { useAppSelector } from "../store/hooks";
import { updateNoteApi } from "../api/notesApi";

interface CanvasEditorProps {
  noteId: string;
  initialData?: string; // base64 image data
  onSave?: (data: string) => void;
}

interface DrawingStroke {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  color: string;
  lineWidth: number;
  userId: string;
  penStyle?: "solid" | "marker" | "pencil" | "calligraphy" | "spray";
}

export default function CanvasEditor({ noteId, initialData, onSave }: CanvasEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState("#000000");
  const [lineWidth, setLineWidth] = useState(3);
  const [tool, setTool] = useState<"pen" | "eraser">("pen");
  const [penStyle, setPenStyle] = useState<"solid" | "marker" | "pencil" | "calligraphy" | "spray">("solid");
  const user = useAppSelector((s) => s.auth.user);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);
  const imageLoadedRef = useRef(false);
  const currentImageDataRef = useRef<string | null>(null);

  // Initialize canvas and set up socket listeners
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set canvas size
    const resizeCanvas = () => {
      const container = canvas.parentElement;
      if (container && container.clientWidth > 0 && container.clientHeight > 0) {
        const wasEmpty = canvas.width === 0 || canvas.height === 0;
        const oldWidth = canvas.width;
        const oldHeight = canvas.height;
        
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight - 100; // Leave space for toolbar
        
        // If canvas was resized and we have image data, reload it
        if (currentImageDataRef.current) {
          const img = new Image();
          img.onload = () => {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          };
          img.onerror = () => {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          };
          img.src = currentImageDataRef.current;
        } else if (wasEmpty && !initialData) {
          // Only set white background if canvas is empty AND no initial data
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
      } else {
        // Fallback size
        canvas.width = 800;
        canvas.height = 600;
        if (!currentImageDataRef.current && !initialData) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
      }
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // Listen for remote drawing
    const handleRemoteDraw = (data: DrawingStroke) => {
      if (data.userId === user?.email) return; // Ignore own drawings

      drawStroke(ctx, data.prevX, data.prevY, data.x, data.y, data.color, data.lineWidth, data.penStyle || "solid");
    };

    socket.on("canvas:draw", handleRemoteDraw);

    // Listen for canvas clear
    const handleClear = () => {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      currentImageDataRef.current = null;
      imageLoadedRef.current = false;
    };

    socket.on("canvas:clear", handleClear);

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      socket.off("canvas:draw", handleRemoteDraw);
      socket.off("canvas:clear", handleClear);
    };
  }, [user, initialData]);

  // Load initial image when initialData changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Only load if we have valid image data and it's different from what we already loaded
    if (initialData && typeof initialData === "string" && initialData.startsWith("data:image")) {
      // Check if this is a different image
      if (currentImageDataRef.current === initialData && imageLoadedRef.current) {
        return; // Already loaded this image
      }

      currentImageDataRef.current = initialData;
      imageLoadedRef.current = false;

      const loadImage = () => {
        // Ensure canvas is sized
        const container = canvas.parentElement;
        if (container && container.clientWidth > 0 && container.clientHeight > 0) {
          canvas.width = container.clientWidth;
          canvas.height = container.clientHeight - 100;
        } else if (canvas.width === 0 || canvas.height === 0) {
          canvas.width = 800;
          canvas.height = 600;
        }

        const img = new Image();
        
        img.onload = () => {
          console.log("Image loaded successfully, drawing to canvas");
          imageLoadedRef.current = true;
          // Clear canvas with white background
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          // Draw the image to fill the canvas
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        };
        
        img.onerror = (e) => {
          console.error("Failed to load canvas image:", e, "Data length:", initialData.length);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        };
        
        console.log("Loading image, data length:", initialData.length, "First 50 chars:", initialData.substring(0, 50));
        img.src = initialData;
      };

      // Wait for canvas to be ready - use longer delay
      const timeoutId = setTimeout(() => {
        requestAnimationFrame(() => {
          loadImage();
        });
      }, 500);

      return () => clearTimeout(timeoutId);
    } else if (!initialData && !imageLoadedRef.current) {
      // Set white background if no initial data
      const container = canvas.parentElement;
      if (container && container.clientWidth > 0 && container.clientHeight > 0) {
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight - 100;
      } else {
        canvas.width = 800;
        canvas.height = 600;
      }
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      currentImageDataRef.current = null;
    }
  }, [initialData]);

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
        ctx.globalAlpha = 0.4; // Semi-transparent like a highlighter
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
        // Add some texture by drawing multiple overlapping lines
        for (let i = 0; i < 3; i++) {
          const offset = (i - 1) * 0.5;
          ctx.beginPath();
          ctx.moveTo(prevX + offset, prevY + offset);
          ctx.lineTo(currentX + offset, currentY + offset);
          ctx.stroke();
        }
        break;

      case "calligraphy":
        // Variable width based on stroke direction
        const dx = currentX - prevX;
        const dy = currentY - prevY;
        const angle = Math.atan2(dy, dx);
        const pressure = Math.min(Math.sqrt(dx * dx + dy * dy) / 10, 1);
        const width = strokeWidth * (0.5 + pressure * 1.5);

        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = width;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.globalAlpha = 1;
        
        // Draw with variable width
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(currentX, currentY);
        ctx.stroke();
        
        // Add extra thickness at angle changes
        ctx.beginPath();
        ctx.arc(currentX, currentY, width / 2, 0, Math.PI * 2);
        ctx.fillStyle = strokeColor;
        ctx.fill();
        break;

      case "spray":
        // Spray paint effect with random dots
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

      const strokeColor = tool === "eraser" ? "#ffffff" : color;
      const strokeWidth = tool === "eraser" ? lineWidth * 2 : lineWidth;
      const style = tool === "eraser" ? "solid" : penStyle;

      drawStroke(ctx, prevX, prevY, currentX, currentY, strokeColor, strokeWidth, style);

      // Emit drawing to server
      socket.emit("canvas:draw", {
        noteId,
        x: currentX,
        y: currentY,
        prevX,
        prevY,
        color: strokeColor,
        lineWidth: strokeWidth,
        penStyle: style,
        userId: user?.email || "",
      });
    },
    [noteId, color, lineWidth, tool, penStyle, user]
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
    
    if (lastPosRef.current) {
      draw(coords.x, coords.y, lastPosRef.current.x, lastPosRef.current.y);
    } else {
      draw(coords.x, coords.y, coords.x, coords.y);
    }
    
    lastPosRef.current = coords;
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    lastPosRef.current = null;
    saveCanvas();
  };

  const saveCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !onSave) return;

    // Debounce saves
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(() => {
      const dataURL = canvas.toDataURL("image/png");
      currentImageDataRef.current = dataURL;
      onSave(dataURL);
    }, 1000);
  }, [onSave]);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Emit clear event
    socket.emit("canvas:clear", { noteId });

    currentImageDataRef.current = null;
    imageLoadedRef.current = false;
    saveCanvas();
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

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border-b p-3 flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setTool("pen")}
            className={`px-3 py-1 rounded ${tool === "pen" ? "bg-blue-600 text-white" : "bg-gray-200"}`}
          >
            ✏️ Pen
          </button>
          <button
            onClick={() => setTool("eraser")}
            className={`px-3 py-1 rounded ${tool === "eraser" ? "bg-blue-600 text-white" : "bg-gray-200"}`}
          >
            🧹 Eraser
          </button>
        </div>

        {tool === "pen" && (
          <div className="flex items-center gap-2 border-l pl-4">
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
        )}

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
          className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600"
        >
          🗑️ Clear
        </button>
      </div>

      <div className="flex-1 overflow-auto bg-gray-100 p-4">
        <canvas
          ref={canvasRef}
          className="bg-white shadow-lg cursor-crosshair touch-none"
          onMouseDown={startDrawing}
          onMouseMove={continueDrawing}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={continueDrawing}
          onTouchEnd={stopDrawing}
          style={{ maxWidth: "100%", maxHeight: "100%" }}
        />
      </div>
    </div>
  );
}
