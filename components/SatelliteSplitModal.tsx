'use client'

import { Satellite } from '@/types/models'

interface SatelliteSplitModalProps {
  satellite: Satellite
  onSplit: (type: 'HALF' | 'QUARTER') => void
  onClose: () => void
}

export default function SatelliteSplitModal({ satellite, onSplit, onClose }: SatelliteSplitModalProps) {
  // Fallback for old data without releaseStateVoltage
  const releaseVoltage = satellite.releaseStateVoltage ?? 0
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-slate-800 rounded-lg shadow-xl p-6 max-w-md w-full mx-4 border border-slate-600" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-xl font-bold text-white mb-4">Split Satellite</h3>
        
        <div className="mb-4 space-y-2">
          <p className="text-white text-lg font-semibold">
            {satellite.name}
          </p>
          <p className="text-slate-300 text-sm">
            Position: ({satellite.positionX}, {satellite.positionY}, {satellite.positionZ})
          </p>
          <p className="text-slate-400 text-xs">
            Current type: <span className="text-white font-semibold">{satellite.type}</span>
          </p>
          {releaseVoltage > 0 && (
            <div className="bg-green-900 bg-opacity-50 border border-green-600 rounded px-3 py-2">
              <p className="text-xs">
                <span className="text-green-300 font-semibold">Release State Voltage: </span>
                <span className="text-green-200 font-bold text-sm">{releaseVoltage.toFixed(2)}V</span>
              </p>
            </div>
          )}
          <p className="text-slate-400 text-xs">
            Scheduled release: <span className="text-slate-300 font-semibold">{satellite.scheduledReleaseAt.toLocaleString()}</span>
          </p>
        </div>

        {satellite.type === 'WHOLE' ? (
          <div className="space-y-3">
            <button
              onClick={() => onSplit('HALF')}
              className="w-full p-4 rounded-lg border-2 border-blue-500 bg-blue-500/10 hover:bg-blue-500/20 text-white cursor-pointer transition-all"
            >
              <div className="font-semibold mb-1">Split in Half</div>
              <div className="text-xs opacity-80">Create 2 half-sized satellites</div>
            </button>

            <button
              onClick={() => onSplit('QUARTER')}
              className="w-full p-4 rounded-lg border-2 border-purple-500 bg-purple-500/10 hover:bg-purple-500/20 text-white cursor-pointer transition-all"
            >
              <div className="font-semibold mb-1">Split in Quarters</div>
              <div className="text-xs opacity-80">Create 4 quarter-sized satellites</div>
            </button>
          </div>
        ) : (
          <div className="p-4 bg-slate-700 rounded-lg border border-slate-600">
            <p className="text-slate-300 text-sm text-center">
              Only WHOLE satellites can be split.
            </p>
            <p className="text-slate-400 text-xs text-center mt-2">
              This satellite is already split as <span className="text-white font-semibold">{satellite.type}</span>.
            </p>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-md transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
