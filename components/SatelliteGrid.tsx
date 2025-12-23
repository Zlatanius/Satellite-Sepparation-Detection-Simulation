'use client'

import { useState } from 'react'
import { Satellite, Stack } from '@/types/models'
import { store } from '@/lib/store'
import SatelliteSplitModal from './SatelliteSplitModal'

interface SatelliteGridProps {
  stack: Stack
  satellites: Satellite[]
  onSatellitesUpdate: () => void
}

export default function SatelliteGrid({ stack, satellites, onSatellitesUpdate }: SatelliteGridProps) {
  const [selectedSatellite, setSelectedSatellite] = useState<Satellite | null>(null)
  
  // Helper function to get release voltage with fallback for old data
  const getReleaseVoltage = (satellite: Satellite) => {
    return satellite.releaseStateVoltage ?? (stack.initialVoltage / (satellite.positionY + 1))
  }
  
  // Helper function to determine if bracket point is detached
  const isBracketPointDetached = (bpVoltage: number, releaseVoltage: number) => {
    return bpVoltage >= releaseVoltage
  }
  
  // Helper function to check if all bracket points are detached
  const areAllBracketPointsDetached = (satellite: Satellite) => {
    const bracketPoints = store.getBracketPointsForSatellite(satellite.id)
    const releaseVoltage = getReleaseVoltage(satellite)
    return bracketPoints.length > 0 && bracketPoints.every(bp => isBracketPointDetached(bp.voltage, releaseVoltage))
  }
  
  // Group satellites by their position for easier rendering
  const getSatellitesAt = (x: number, y: number, z: number) => {
    return satellites.filter(sat => sat.positionX === x && sat.positionY === y && sat.positionZ === z)
  }

  // Generate color based on column position (x, z)
  const getColumnColor = (x: number, z: number) => {
    const colors = [
      'bg-blue-500',
      'bg-purple-500',
      'bg-pink-500',
      'bg-rose-500',
      'bg-orange-500',
      'bg-amber-500',
      'bg-lime-500',
      'bg-emerald-500',
      'bg-teal-500',
      'bg-cyan-500',
      'bg-sky-500',
      'bg-indigo-500',
    ]
    const index = (x * stack.depth + z) % colors.length
    return colors[index]
  }

  const getColumnBorderColor = (x: number, z: number) => {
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING': return 'bg-slate-500'
      case 'SCHEDULED': return 'bg-blue-600'
      case 'RELEASING': return 'bg-amber-500'
      case 'RELEASED': return 'bg-emerald-600'
      case 'FAILED': return 'bg-red-600'
      default: return 'bg-slate-600'
    }
  }

  const handleSatelliteClick = (satellite: Satellite) => {
    setSelectedSatellite(satellite)
  }

  const handleSplit = (type: 'HALF' | 'QUARTER') => {
    if (selectedSatellite) {
      store.splitSatellite(selectedSatellite.id, type)
      setSelectedSatellite(null)
      onSatellitesUpdate()
    }
  }

  return (
    <div className="bg-slate-700 rounded-lg shadow-xl p-6 border border-slate-600">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white mb-4">Stack Details</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          <div className="bg-slate-800 border border-slate-600 rounded-lg p-3">
            <div className="text-slate-400 text-xs mb-1">Width (X)</div>
            <div className="text-white font-semibold text-lg">{stack.width}</div>
          </div>
          <div className="bg-slate-800 border border-slate-600 rounded-lg p-3">
            <div className="text-slate-400 text-xs mb-1">Height (Y)</div>
            <div className="text-white font-semibold text-lg">{stack.height}</div>
          </div>
          <div className="bg-slate-800 border border-slate-600 rounded-lg p-3">
            <div className="text-slate-400 text-xs mb-1">Depth (Z)</div>
            <div className="text-white font-semibold text-lg">{stack.depth}</div>
          </div>
          <div className="bg-slate-800 border border-slate-600 rounded-lg p-3">
            <div className="text-slate-400 text-xs mb-1">Stack Coordinates</div>
            <div className="text-white font-semibold text-lg">({stack.width}x{stack.height}x{stack.depth})</div>
          </div>
          <div className="bg-slate-800 border border-slate-600 rounded-lg p-3">
            <div className="text-slate-400 text-xs mb-1">Total Satellites</div>
            <div className="text-white font-semibold text-lg">{satellites.length}</div>
          </div>
          <div className="col-span-2 bg-slate-800 border border-slate-600 rounded-lg p-3">
            <div className="text-slate-400 text-xs mb-1">Release Gap</div>
            <div className="text-white font-semibold">{stack.releaseTimeGap}s</div>
          </div>
          <div className="col-span-2 bg-slate-800 border border-slate-600 rounded-lg p-3">
            <div className="text-slate-400 text-xs mb-1">Start Time</div>
            <div className="text-white font-semibold">{stack.releaseStartTime.toLocaleString()}</div>
          </div>
        </div>
      </div>

      <h3 className="text-xl font-semibold mb-4 text-white">Satellites</h3>
      
      {/* Render each height layer (from top to bottom) */}
      <div className="space-y-8">
        {Array.from({ length: stack.height }, (_, yIndex) => {
          const y = stack.height - 1 - yIndex // Start from top (highest Y)
          return (
            <div key={y} className="border border-slate-600 rounded-lg p-4 bg-slate-800">
              <h4 className="text-sm font-semibold mb-3 text-slate-300">
                Height Layer {y + 1} (Y = {y})
              </h4>
              
              {/* Grid for this height layer (X and Z axes) */}
              <div className="grid gap-1 max-w-2xl" style={{
                gridTemplateColumns: `repeat(${stack.width}, minmax(0, 1fr))`
              }}>
                {Array.from({ length: stack.depth }, (_, z) => 
                  Array.from({ length: stack.width }, (_, x) => {
                    const satsAtPosition = getSatellitesAt(x, y, z)
                  
                    // If no satellites, show empty cell
                    if (satsAtPosition.length === 0) {
                      return (
                        <div
                          key={`${x}-${y}-${z}`}
                          className="aspect-square rounded-md border border-slate-600 bg-slate-900"
                        />
                      )
                    }
                    
                    // If one WHOLE satellite, show as before
                    if (satsAtPosition.length === 1 && satsAtPosition[0].type === 'WHOLE') {
                      const satellite = satsAtPosition[0]
                      const bracketPoints = store.getBracketPointsForSatellite(satellite.id)
                      const allDetached = areAllBracketPointsDetached(satellite)
                      
                      return (
                        <div
                          key={`${x}-${y}-${z}`}
                          onClick={() => handleSatelliteClick(satellite)}
                          className="aspect-square rounded-md border border-slate-600 bg-slate-700 cursor-pointer hover:bg-slate-600 flex flex-col items-center justify-center p-1 relative transition-colors"
                        >
                          {/* Colored circle indicator */}
                          <div className={`absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full ${getColumnColor(x, z)} border ${getColumnBorderColor(x, z)}`} />
                          
                          <div className="text-xs font-extrabold text-white drop-shadow mb-0.5">
                            {satellite.name}
                          </div>
                          
                          <div style={{ fontSize: '0.6rem' }} className="text-slate-400 drop-shadow mb-0.5">
                            ({x},{y},{z})
                          </div>
                          
                          <div style={{ fontSize: '0.6rem' }} className="text-blue-300 drop-shadow mb-0.5 font-bold">
                            Release V: {getReleaseVoltage(satellite).toFixed(2)}V
                          </div>
                        
                        <div style={{ fontSize: '0.55rem' }} className="text-slate-400 mb-0.5">
                          <span className="font-semibold">Release: </span>
                          <span className="font-bold text-slate-300">
                            {satellite.scheduledReleaseAt.toLocaleTimeString()}
                          </span>
                        </div>
                        
                        {allDetached && (
                          <div style={{ fontSize: '0.55rem' }} className="bg-green-900 bg-opacity-70 border border-green-500 rounded px-1 py-0.5 mb-0.5">
                            <span className="text-green-200 font-bold">🟢 DETACHED</span>
                          </div>
                        )}
                        
                        {bracketPoints.length > 0 && (
                          <div className="grid grid-cols-2 gap-0.5 w-full">
                            {bracketPoints.filter(bp => bp && bp.name).map((bp) => {
                              const releaseVoltage = getReleaseVoltage(satellite)
                              const isDetached = isBracketPointDetached(bp.voltage, releaseVoltage)
                              return (
                                <div 
                                  key={bp.id} 
                                  className={`rounded px-0.5 py-0.5 text-center border ${
                                    isDetached 
                                      ? 'bg-green-900 bg-opacity-70 border-green-500' 
                                      : 'bg-yellow-900 bg-opacity-70 border-yellow-500'
                                  }`}
                                >
                                  <div style={{ fontSize: '0.5rem' }} className="text-slate-300 font-semibold" title={bp.name}>
                                    {bp.name.split('-').pop()}
                                  </div>
                                  <div style={{ fontSize: '0.5rem' }} className={`font-bold ${
                                    isDetached ? 'text-green-300' : 'text-yellow-300'
                                  }`}>
                                    {bp.voltage.toFixed(2)}V
                                  </div>
                                  <div style={{ fontSize: '0.45rem' }} className={`font-bold ${
                                    isDetached ? 'text-green-300' : 'text-yellow-300'
                                  }`}>
                                    {isDetached ? 'Det.' : 'Att.'}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )
                  }
                  
                    // If split satellites, show them as grid
                    const isHalf = satsAtPosition[0].type === 'HALF'
                    const gridCols = isHalf ? 2 : 2 // 2x1 for HALF, 2x2 for QUARTER
                    const gridRows = isHalf ? 1 : 2
                    
                    return (
                      <div
                        key={`${x}-${y}-${z}`}
                        className="aspect-square rounded-md border border-slate-600 bg-slate-800 p-0.5 relative flex flex-col"
                      >
                        {/* Colored circle indicator */}
                        <div className={`absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full ${getColumnColor(x, z)} border ${getColumnBorderColor(x, z)} z-10`} />
                        
                        {/* Satellite Name and Coordinates */}
                        <div style={{ fontSize: '0.55rem' }} className="font-bold text-white drop-shadow mb-0.5 text-center">
                          {satsAtPosition.length > 0 && satsAtPosition[0].name}
                        </div>
                        <div style={{ fontSize: '0.5rem' }} className="text-slate-400 drop-shadow mb-0.5 text-center">
                          ({x},{y},{z})
                        </div>
                        
                        {/* Release Voltage */}
                        {satsAtPosition.length > 0 && (
                          <div style={{ fontSize: '0.5rem' }} className="text-blue-300 drop-shadow mb-0.5 text-center font-bold">
                            Release V: {getReleaseVoltage(satsAtPosition[0]).toFixed(2)}V
                          </div>
                        )}
                      
                      {satsAtPosition.length > 0 && areAllBracketPointsDetached(satsAtPosition[0]) && (
                        <div style={{ fontSize: '0.5rem' }} className="bg-green-900 bg-opacity-70 border border-green-500 rounded px-0.5 py-0.5 mb-0.5 text-center">
                          <span className="font-bold text-green-200">🟢 DETACHED</span>
                        </div>
                      )}
                      
                      <div className="grid gap-0.5 flex-1" style={{
                        gridTemplateColumns: `repeat(${gridCols}, 1fr)`,
                        gridTemplateRows: `repeat(${gridRows}, 1fr)`
                      }}>
                        {satsAtPosition.map((sat) => {
                          const bracketPoints = store.getBracketPointsForSatellite(sat.id)
                          return (
                            <div
                              key={sat.id}
                              onClick={() => handleSatelliteClick(sat)}
                              className="bg-slate-700 hover:bg-slate-600 cursor-pointer rounded flex flex-col items-center justify-center p-0.5 transition-colors"
                            >
                              {bracketPoints.length > 0 && (
                                <div className="grid grid-cols-2 gap-0.5 w-full h-full">
                                  {bracketPoints.filter(bp => bp && bp.name).map((bp) => {
                                    const releaseVoltage = getReleaseVoltage(sat)
                                    const isDetached = isBracketPointDetached(bp.voltage, releaseVoltage)
                                    return (
                                      <div 
                                        key={bp.id} 
                                        className={`rounded flex flex-col items-center justify-center p-0.5 border ${
                                          isDetached 
                                            ? 'bg-green-900 bg-opacity-70 border-green-500' 
                                            : 'bg-yellow-900 bg-opacity-70 border-yellow-500'
                                        }`}
                                        title={`${bp.name} - ${bp.voltage.toFixed(2)}V`}
                                      >
                                        <div className="text-slate-300 font-semibold" style={{ fontSize: '0.45rem' }}>
                                          {bp.name.split('-').pop()}
                                        </div>
                                        <div 
                                          className={`font-bold ${
                                            isDetached ? 'text-green-300' : 'text-yellow-300'
                                          }`} 
                                          style={{ fontSize: '0.45rem' }}
                                        >
                                          {bp.voltage.toFixed(2)}V
                                        </div>
                                        <div 
                                          className={`font-bold ${
                                            isDetached ? 'text-green-300' : 'text-yellow-300'
                                          }`} 
                                          style={{ fontSize: '0.45rem' }}
                                        >
                                          {isDetached ? 'Det.' : 'Att.'}
                                        </div>
                                      </div>
                                    )
                                  })}
                                </div>
                              )}
                            </div>
                          )
                        })}
                        </div>
                      </div>
                    )
                  })
                ).flat()}
              </div>
            </div>
          )
        })}
      </div>

      {/* Split Modal */}
      {selectedSatellite && (
        <SatelliteSplitModal
          satellite={selectedSatellite}
          onSplit={handleSplit}
          onClose={() => setSelectedSatellite(null)}
        />
      )}

      {/* Legend */}
      <div className="mt-6 pt-4 border-t border-slate-600 space-y-3">
        <div>
          <h4 className="text-sm font-semibold mb-2 text-white">Bracket Point Status:</h4>
          <div className="flex flex-wrap gap-3 text-xs text-slate-200">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-900 border border-green-500 rounded"></div>
              <span>Detached (Voltage ≥ Release Voltage)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-yellow-900 border border-yellow-500 rounded"></div>
              <span>Attached (Voltage &lt; Release Voltage)</span>
            </div>
          </div>
        </div>
        
        <div>
          <h4 className="text-sm font-semibold mb-2 text-white">Satellite Status:</h4>
          <div className="flex flex-wrap gap-3 text-xs text-slate-200">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-slate-500 rounded"></div>
              <span>Pending</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-blue-600 rounded"></div>
              <span>Scheduled</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-amber-500 rounded"></div>
              <span>Releasing</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-emerald-600 rounded"></div>
              <span>Released</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-red-600 rounded"></div>
              <span>Failed</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
