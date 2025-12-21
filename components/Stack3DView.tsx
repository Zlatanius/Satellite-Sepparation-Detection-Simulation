'use client'

import { Satellite, Stack } from '@/types/models'

interface Stack3DViewProps {
  stack: Stack
  satellites: Satellite[]
}

export default function Stack3DView({ stack, satellites }: Stack3DViewProps) {
  const getSatelliteAt = (x: number, y: number, z: number) => {
    return satellites.find(sat => sat.positionX === x && sat.positionY === y && sat.positionZ === z)
  }

  const getColumnColor = (x: number, z: number) => {
    const colors = [
      '#3b82f6', // blue-500
      '#a855f7', // purple-500
      '#ec4899', // pink-500
      '#f43f5e', // rose-500
      '#f97316', // orange-500
      '#f59e0b', // amber-500
      '#84cc16', // lime-500
      '#10b981', // emerald-500
      '#14b8a6', // teal-500
      '#06b6d4', // cyan-500
      '#0ea5e9', // sky-500
      '#6366f1', // indigo-500
    ]
    const index = (x * stack.depth + z) % colors.length
    return colors[index]
  }

  // Calculate isometric projection
  const toIsometric = (x: number, y: number, z: number) => {
    const scale = 40
    const isoX = (x - z) * scale * 0.866 // cos(30°)
    const isoY = (x + z) * scale * 0.5 - y * scale
    return { x: isoX, y: isoY }
  }

  const centerX = 300
  const centerY = 200

  return (
    <div className="bg-slate-700 rounded-lg shadow-xl p-6 border border-slate-600">
      <h2 className="text-2xl font-bold text-white mb-4">3D Visualization</h2>
      
      <div className="bg-slate-800 rounded-lg p-4 border border-slate-600">
        <svg 
          viewBox="0 0 600 400" 
          className="w-full h-auto"
          style={{ maxHeight: '500px' }}
        >
          {/* Draw grid base */}
          <g opacity="0.3">
            {Array.from({ length: stack.width + 1 }, (_, i) => {
              const start = toIsometric(i, 0, 0)
              const end = toIsometric(i, 0, stack.depth)
              return (
                <line
                  key={`grid-x-${i}`}
                  x1={centerX + start.x}
                  y1={centerY + start.y}
                  x2={centerX + end.x}
                  y2={centerY + end.y}
                  stroke="#475569"
                  strokeWidth="1"
                />
              )
            })}
            {Array.from({ length: stack.depth + 1 }, (_, i) => {
              const start = toIsometric(0, 0, i)
              const end = toIsometric(stack.width, 0, i)
              return (
                <line
                  key={`grid-z-${i}`}
                  x1={centerX + start.x}
                  y1={centerY + start.y}
                  x2={centerX + end.x}
                  y2={centerY + end.y}
                  stroke="#475569"
                  strokeWidth="1"
                />
              )
            })}
          </g>

          {/* Draw satellites from back to front for proper layering */}
          {Array.from({ length: stack.depth }, (_, z) =>
            Array.from({ length: stack.height }, (_, y) =>
              Array.from({ length: stack.width }, (_, x) => {
                const satellite = getSatelliteAt(x, y, z)
                if (!satellite) return null

                const pos = toIsometric(x + 0.5, y + 0.5, z + 0.5)
                const size = 25
                const color = getColumnColor(x, z)

                // Draw cube faces for 3D effect
                const topLeft = toIsometric(x, y + 1, z)
                const topRight = toIsometric(x + 1, y + 1, z)
                const topFront = toIsometric(x + 1, y + 1, z + 1)
                const topBack = toIsometric(x, y + 1, z + 1)

                const bottomLeft = toIsometric(x, y, z)
                const bottomRight = toIsometric(x + 1, y, z)
                const bottomFront = toIsometric(x + 1, y, z + 1)
                const bottomBack = toIsometric(x, y, z + 1)

                return (
                  <g key={`sat-${x}-${y}-${z}`}>
                    {/* Top face */}
                    <polygon
                      points={`
                        ${centerX + topLeft.x},${centerY + topLeft.y}
                        ${centerX + topRight.x},${centerY + topRight.y}
                        ${centerX + topFront.x},${centerY + topFront.y}
                        ${centerX + topBack.x},${centerY + topBack.y}
                      `}
                      fill={color}
                      stroke="#1e293b"
                      strokeWidth="1.5"
                      opacity="1"
                    />
                    
                    {/* Right face */}
                    <polygon
                      points={`
                        ${centerX + topRight.x},${centerY + topRight.y}
                        ${centerX + bottomRight.x},${centerY + bottomRight.y}
                        ${centerX + bottomFront.x},${centerY + bottomFront.y}
                        ${centerX + topFront.x},${centerY + topFront.y}
                      `}
                      fill={color}
                      stroke="#1e293b"
                      strokeWidth="1.5"
                      opacity="0.7"
                    />
                    
                    {/* Left face */}
                    <polygon
                      points={`
                        ${centerX + topLeft.x},${centerY + topLeft.y}
                        ${centerX + bottomLeft.x},${centerY + bottomLeft.y}
                        ${centerX + bottomBack.x},${centerY + bottomBack.y}
                        ${centerX + topBack.x},${centerY + topBack.y}
                      `}
                      fill={color}
                      stroke="#1e293b"
                      strokeWidth="1.5"
                      opacity="0.5"
                    />

                    {/* Label */}
                    <text
                      x={centerX + pos.x}
                      y={centerY + pos.y}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="white"
                      fontSize="8"
                      fontWeight="bold"
                      style={{ textShadow: '0 0 3px rgba(0,0,0,0.8)' }}
                    >
                      {x},{y},{z}
                    </text>
                  </g>
                )
              })
            )
          ).flat(3)}

          {/* Axes labels */}
          <text x="30" y="30" fill="#94a3b8" fontSize="12" fontWeight="bold">
            X: Width
          </text>
          <text x="30" y="50" fill="#94a3b8" fontSize="12" fontWeight="bold">
            Y: Height
          </text>
          <text x="30" y="70" fill="#94a3b8" fontSize="12" fontWeight="bold">
            Z: Depth
          </text>
        </svg>
      </div>

      <div className="mt-4 text-xs text-slate-400 text-center">
        Isometric 3D view of satellite stack
      </div>
    </div>
  )
}
