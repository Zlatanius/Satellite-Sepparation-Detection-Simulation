'use client'

import { Satellite } from '@/types/models'
import { store } from '@/lib/store'

interface SingleSatelliteProps {
  satellite: Satellite
  x: number
  y: number
  z: number
  releaseVoltage: number
  columnColor: string
  columnBorderColor: string
  isAllDetached: boolean
  onClick: () => void
  timelineStep?: number
}

export default function SingleSatellite({
  satellite,
  x,
  y,
  z,
  releaseVoltage,
  columnColor,
  columnBorderColor,
  isAllDetached,
  onClick,
  timelineStep = -1
}: SingleSatelliteProps) {
  const bracketPoints = store.getBracketPointsForSatellite(satellite.id)
  
  const getBracketPointVoltage = (bpId: string) => {
    if (timelineStep >= 0) {
      return store.getBracketPointVoltageAtStep(bpId, timelineStep)
    }
    const bp = store.getBracketPoint(bpId)
    return bp?.voltage || 0
  }

  const isBracketPointDetached = (bpVoltage: number) => {
    return bpVoltage >= releaseVoltage
  }

  return (
    <div
      onClick={onClick}
      className="aspect-square rounded-md border border-slate-600 bg-slate-700 cursor-pointer hover:bg-slate-600 flex flex-col items-center justify-center p-1 relative transition-colors"
    >
      {/* Colored circle indicator */}
      <div className={`absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full ${columnColor} border ${columnBorderColor}`} />
      
      <div className="text-xs font-extrabold text-white drop-shadow mb-0.5">
        {satellite.name}
      </div>
      
      <div style={{ fontSize: '0.6rem' }} className="text-slate-400 drop-shadow mb-0.5">
        ({x},{y},{z})
      </div>
      
      <div style={{ fontSize: '0.6rem' }} className="text-blue-300 drop-shadow mb-0.5 font-bold">
        Release V: {releaseVoltage.toFixed(2)}V
      </div>
      
      {isAllDetached && (
        <div style={{ fontSize: '0.55rem' }} className="bg-green-900 bg-opacity-70 border border-green-500 rounded px-1 py-0.5 mb-0.5">
          <span className="text-green-200 font-bold">🟢 DETACHED</span>
        </div>
      )}
      
      {bracketPoints.length > 0 && (
        <div className="grid grid-cols-2 gap-0.5 w-full">
          {bracketPoints.filter(bp => bp && bp.name).map((bp) => {
            const voltage = getBracketPointVoltage(bp.id)
            const isDetached = isBracketPointDetached(voltage)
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
                  {voltage.toFixed(2)}V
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

