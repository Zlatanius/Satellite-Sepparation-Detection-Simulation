'use client'

import { BracketPoint, Satellite, Stack } from '@/types/models'
import { store } from '@/lib/store'

interface BracketPointOverviewProps {
  stack: Stack
  satellites: Satellite[]
  timelineStep?: number
}

export default function BracketPointOverview({ stack, satellites, timelineStep = -1 }: BracketPointOverviewProps) {
  const getBracketPointVoltage = (bpId: string) => {
    if (timelineStep >= 0) {
      return store.getBracketPointVoltageAtStep(bpId, timelineStep)
    }
    const bp = store.getBracketPoint(bpId)
    return bp?.voltage || 0
  }
  // Generate color based on column position (x, z)
  const getColumnColor = (x: number, z: number) => {
    const colors = [
      'border-blue-500',
      'border-purple-500',
      'border-pink-500',
      'border-rose-500',
      'border-orange-500',
      'border-amber-500',
      'border-lime-500',
      'border-emerald-500',
      'border-teal-500',
      'border-cyan-500',
      'border-sky-500',
      'border-indigo-500',
    ]
    const index = (x * stack.depth + z) % colors.length
    return colors[index]
  }

  const getColumnBgColor = (x: number, z: number) => {
    const colors = [
      'bg-blue-500/10',
      'bg-purple-500/10',
      'bg-pink-500/10',
      'bg-rose-500/10',
      'bg-orange-500/10',
      'bg-amber-500/10',
      'bg-lime-500/10',
      'bg-emerald-500/10',
      'bg-teal-500/10',
      'bg-cyan-500/10',
      'bg-sky-500/10',
      'bg-indigo-500/10',
    ]
    const index = (x * stack.depth + z) % colors.length
    return colors[index]
  }

  // Group satellites by vertical column (x, z)
  const columns = new Map<string, Satellite[]>()
  
  satellites.forEach(sat => {
    const key = `${sat.positionX}-${sat.positionZ}`
    if (!columns.has(key)) {
      columns.set(key, [])
    }
    columns.get(key)!.push(sat)
  })
  
  // Get bracket points for each column (all satellites in column share same 4 BPs)
  const columnData: Array<{
    x: number
    z: number
    satelliteCount: number
    bracketPoints: BracketPoint[]
  }> = Array.from(columns.entries()).map(([key, sats]) => {
    const [x, z] = key.split('-').map(Number)
    // All satellites in this column share the same 4 bracket points
    const bracketPoints = sats.length > 0 ? store.getBracketPointsForSatellite(sats[0].id) : []
    return {
      x,
      z,
      satelliteCount: sats.length,
      bracketPoints
    }
  })

  const totalBracketPoints = columnData.reduce((sum, col) => sum + col.bracketPoints.length, 0)
  const avgVoltage = columnData.reduce((sum, col) => {
    return sum + col.bracketPoints.reduce((s, bp) => s + getBracketPointVoltage(bp.id), 0)
  }, 0) / totalBracketPoints || 0

  return (
    <div className="bg-slate-700 rounded-lg shadow-xl p-6 border border-slate-600">
      <h2 className="text-2xl font-bold text-white mb-4">Bracket Points Overview</h2>
      
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="bg-slate-800 border border-slate-600 rounded-lg p-3">
          <div className="text-slate-400 text-xs mb-1">Total Points</div>
          <div className="text-white font-semibold text-lg">{totalBracketPoints}</div>
        </div>
        <div className="bg-slate-800 border border-slate-600 rounded-lg p-3">
          <div className="text-slate-400 text-xs mb-1">Vertical Columns</div>
          <div className="text-white font-semibold text-lg">{columnData.length}</div>
        </div>
        <div className="bg-slate-800 border border-slate-600 rounded-lg p-3">
          <div className="text-slate-400 text-xs mb-1">Release Voltage</div>
          <div className="text-white font-semibold text-lg">{stack.initialVoltage.toFixed(1)}V</div>
        </div>
        <div className="bg-slate-800 border border-slate-600 rounded-lg p-3">
          <div className="text-slate-400 text-xs mb-1">Avg Voltage</div>
          <div className="text-white font-semibold text-lg">{avgVoltage.toFixed(2)}V</div>
        </div>
      </div>

      {/* Bracket Points List */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-white">Bracket Points by Satellite</h3>
        <p className="text-slate-400 text-sm">Each satellite has its own 4 unique bracket points</p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {columnData.map((column) => (
            <div 
              key={`${column.x}-${column.z}`}
              className={`bg-slate-800 border-2 ${getColumnColor(column.x, column.z)} rounded-lg p-4 ${getColumnBgColor(column.x, column.z)}`}
            >
              <div className="flex items-center justify-between mb-3">
                <div>
                  <div className="text-white font-semibold">
                    Column (X={column.x}, Z={column.z})
                  </div>
                  <div className="text-slate-400 text-xs">
                    {column.satelliteCount} satellites in this column
                  </div>
                </div>
                <div className="text-xs px-2 py-1 bg-slate-700 rounded text-slate-300">
                  {column.bracketPoints.length} BPs
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {column.bracketPoints.map((bp) => {
                  const voltage = getBracketPointVoltage(bp.id)
                  return (
                    <div 
                      key={bp.id}
                      className="bg-slate-900 border border-slate-700 rounded p-2"
                    >
                      <div className="text-slate-400 text-xs mb-1 font-semibold">
                        {bp.name}
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-white font-semibold text-lg">
                          {voltage.toFixed(1)}
                        </span>
                        <span className="text-slate-400 text-xs">V</span>
                      </div>
                      {voltage !== bp.initialVoltage && (
                        <div className="text-xs mt-1">
                          <span className="text-amber-400">
                            Δ {(voltage - bp.initialVoltage).toFixed(1)}V
                          </span>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
