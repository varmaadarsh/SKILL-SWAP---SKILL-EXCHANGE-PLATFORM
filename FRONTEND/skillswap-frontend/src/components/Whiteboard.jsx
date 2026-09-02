import { useRef, useEffect, useState, useCallback } from "react"

const COLORS = ["#0B3D3D", "#FF6B4A", "#1B2521", "#2563EB", "#15803D", "#FFFFFF"]
const CANVAS_W = 900
const CANVAS_H = 480

// A small shared whiteboard - "the teach can use that board." Drawing is
// mentor-only (canDraw), enforced here on the UI and again server-side in the
// socket handler so a learner can't spoof strokes even by hitting the API
// directly. `strokes` is the full authoritative list (from the booking doc /
// socket events) and this component just renders it plus, for the mentor,
// captures new strokes and hands them to onStrokeComplete.
const Whiteboard = ({ strokes, canDraw, onStrokeComplete, onClear }) => {
  const canvasRef = useRef(null)
  const drawingRef = useRef(false)
  const currentPointsRef = useRef([])
  const [color, setColor] = useState(COLORS[0])
  const [tool, setTool] = useState("pen")
  const [width, setWidth] = useState(2)

  const redrawAll = useCallback(() => {
    const ctx = canvasRef.current?.getContext("2d")
    if (!ctx) return
    ctx.fillStyle = "#ffffff"
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
    for (const stroke of strokes) drawStroke(ctx, stroke)
  }, [strokes])

  useEffect(() => {
    redrawAll()
  }, [redrawAll])

  const drawStroke = (ctx, stroke) => {
    if (!stroke.points || stroke.points.length < 2) return
    ctx.save()
    ctx.lineJoin = "round"
    ctx.lineCap = "round"
    ctx.lineWidth = stroke.tool === "eraser" ? (stroke.width || 3) * 4 : stroke.width || 3
    ctx.strokeStyle = stroke.tool === "eraser" ? "#ffffff" : stroke.color || "#0B3D3D"
    ctx.beginPath()
    ctx.moveTo(stroke.points[0].x, stroke.points[0].y)
    for (const p of stroke.points.slice(1)) ctx.lineTo(p.x, p.y)
    ctx.stroke()
    ctx.restore()
  }

  const toCanvasPoint = (e) => {
    const rect = canvasRef.current.getBoundingClientRect()
    const scaleX = CANVAS_W / rect.width
    const scaleY = CANVAS_H / rect.height
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY }
  }

  const handlePointerDown = (e) => {
    if (!canDraw) return
    drawingRef.current = true
    currentPointsRef.current = [toCanvasPoint(e)]
    canvasRef.current.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e) => {
    if (!canDraw || !drawingRef.current) return
    const point = toCanvasPoint(e)
    currentPointsRef.current.push(point)
    // Live-draw the in-progress stroke locally for immediate feedback
    const ctx = canvasRef.current.getContext("2d")
    const pts = currentPointsRef.current
    if (pts.length >= 2) {
      ctx.save()
      ctx.lineJoin = "round"
      ctx.lineCap = "round"
      ctx.lineWidth = tool === "eraser" ? width * 4 : width
      ctx.strokeStyle = tool === "eraser" ? "#ffffff" : color
      ctx.beginPath()
      ctx.moveTo(pts[pts.length - 2].x, pts[pts.length - 2].y)
      ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y)
      ctx.stroke()
      ctx.restore()
    }
  }

  const handlePointerUp = () => {
    if (!canDraw || !drawingRef.current) return
    drawingRef.current = false
    if (currentPointsRef.current.length > 1) {
      onStrokeComplete({ points: currentPointsRef.current, color, width, tool })
    }
    currentPointsRef.current = []
  }

  return (
    <div>
      {canDraw && (
        <div className="flex items-center gap-3 mb-3 flex-wrap">
          <div className="flex gap-1.5">
            {COLORS.map((c) => (
              <button
                key={c}
                onClick={() => {
                  setColor(c)
                  setTool("pen")
                }}
                className={`w-6 h-6 rounded-full border-2 ${color === c && tool === "pen" ? "border-coral" : "border-paper-dim"}`}
                style={{ backgroundColor: c }}
                aria-label={`Color ${c}`}
              />
            ))}
          </div>
          <select
            value={width}
            onChange={(e) => setWidth(Number(e.target.value))}
            className="px-2 py-1.5 rounded-lg border border-paper-dim bg-white font-body text-xs text-ink"
          >
            <option value={2}>Thin</option>
            <option value={4}>Medium</option>
            <option value={8}>Thick</option>
          </select>
          <button
            onClick={() => setTool(tool === "eraser" ? "pen" : "eraser")}
            className={`font-body text-xs px-3 py-1.5 rounded-lg border transition-colors ${
              tool === "eraser" ? "border-coral bg-coral/5 text-ink" : "border-paper-dim text-moss hover:bg-paper"
            }`}
          >
            Eraser
          </button>
          <button
            onClick={onClear}
            className="font-body text-xs px-3 py-1.5 rounded-lg border border-paper-dim text-moss hover:bg-paper"
          >
            Clear Board
          </button>
        </div>
      )}
      <div className="rounded-xl overflow-hidden border border-paper-dim bg-white">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          style={{ width: "100%", height: "auto", touchAction: "none", cursor: canDraw ? "crosshair" : "default" }}
        />
      </div>
      {!canDraw && (
        <p className="font-body text-xs text-moss/70 mt-2 italic">Your mentor controls the whiteboard.</p>
      )}
    </div>
  )
}

export default Whiteboard
