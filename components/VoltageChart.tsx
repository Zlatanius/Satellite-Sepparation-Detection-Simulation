'use client'

import { Stack, Satellite } from '@/types/models'
import { store } from '@/lib/store'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useMemo } from 'react'

interface VoltageChartProps {
  stack: Stack
  satellites: Satellite[]
  timelineStep?: number
}

export default function VoltageChart({ stack, satellites, timelineStep = -1 }: VoltageChartProps) {
  // Generate color for each bracket point
  const bracketPointColors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444']

  // Format time for display
  const formatTime = (date: Date): string => {
    const hours = date.getHours().toString().padStart(2, '0')
    const minutes = date.getMinutes().toString().padStart(2, '0')
    const seconds = date.getSeconds().toString().padStart(2, '0')
    return `${hours}:${minutes}:${seconds}`
  }

  // Prepare data for individual column charts with time-based history
  const columnsData = useMemo(() => {
    const columns: Array<{
      x: number
      z: number
      key: string
      data: Array<{ time: string, timestamp: number, BP1: number, BP2: number, BP3: number, BP4: number }>
    }> = []
    
    // Group satellites by column (X, Z)
    for (let x = 0; x < stack.width; x++) {
      for (let z = 0; z < stack.depth; z++) {
        const columnKey = `X${x}-Z${z}`
        
        // Get any satellite from this column to access bracket points
        const sat = satellites.find(s => s.positionX === x && s.positionZ === z)
        
        if (sat && sat.bracketPointIds.length >= 4) {
          // Get bracket points for this column
          const bps = sat.bracketPointIds.map(bpId => store.getBracketPoint(bpId)).filter(bp => bp !== undefined)
          
          if (bps.length >= 4) {
            // Collect all unique timestamps from all bracket points
            const allTimestamps = new Set<number>()
            bps.forEach(bp => {
              bp.voltageHistory?.forEach(entry => {
                allTimestamps.add(entry.timestamp.getTime())
              })
            })
            
            // Sort timestamps
            const sortedTimestamps = Array.from(allTimestamps).sort((a, b) => a - b)
            
            // Build data points for each timestamp
            const dataPoints = sortedTimestamps.map(ts => {
              const dataPoint: any = {
                time: formatTime(new Date(ts)),
                timestamp: ts
              }
              
              // For each bracket point, find the voltage at this timestamp (or the most recent before it)
              bps.forEach((bp, idx) => {
                let voltage = bp.initialVoltage
                if (bp.voltageHistory) {
                  // Find the most recent voltage <= this timestamp
                  for (const entry of bp.voltageHistory) {
                    if (entry.timestamp.getTime() <= ts) {
                      voltage = entry.voltage
                    }
                  }
                }
                dataPoint[`BP${idx + 1}`] = voltage
              })
              
              return dataPoint
            })
            
            // Remove duplicates with same formatted time, keep the latest (second one)
            const timeMap = new Map<string, any>()
            dataPoints.forEach(point => {
              timeMap.set(point.time, point) // Overwrite with latest
            })
            
            let columnData = Array.from(timeMap.values())
            
            // Filter data based on timeline step (show only data up to that step)
            if (timelineStep >= 0 && columnData.length > 0) {
              columnData = columnData.slice(0, timelineStep + 1)
            }
            
            if (columnData.length > 0) {
              columns.push({ x, z, key: columnKey, data: columnData })
            }
          }
        }
      }
    }
    
    return columns
  }, [stack, satellites, timelineStep])

  return (
    <div className="bg-slate-700 rounded-lg shadow-xl p-6 border border-slate-600">
      <h2 className="text-xl font-semibold text-white mb-4">
        Voltage Charts by Column (Time Based)
      </h2>
      <p className="text-slate-300 text-sm mb-6">
        Real-time voltage changes for each column showing all 4 bracket points over time
      </p>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {columnsData.map((column) => (
          <div key={column.key} className="bg-slate-800 rounded-lg p-4 border border-slate-600">
            <h3 className="text-sm font-semibold text-white mb-3 text-center">
              Column {column.key}
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={column.data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis 
                  dataKey="time" 
                  stroke="#cbd5e1"
                  style={{ fontSize: '9px' }}
                  angle={-45}
                  textAnchor="end"
                  height={60}
                />
                <YAxis 
                  stroke="#cbd5e1"
                  style={{ fontSize: '10px' }}
                  width={45}
                  label={{ value: 'V', angle: -90, position: 'insideLeft', style: { fill: '#cbd5e1', fontSize: '10px' } }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1e293b', 
                    border: '1px solid #475569',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '12px'
                  }}
                  labelFormatter={(value) => `Time: ${value}`}
                />
                
                <Line
                  type="stepAfter"
                  dataKey="BP1"
                  stroke={bracketPointColors[0]}
                  strokeWidth={2}
                  dot={{ r: 3, fill: bracketPointColors[0] }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="stepAfter"
                  dataKey="BP2"
                  stroke={bracketPointColors[1]}
                  strokeWidth={2}
                  dot={{ r: 3, fill: bracketPointColors[1] }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="stepAfter"
                  dataKey="BP3"
                  stroke={bracketPointColors[2]}
                  strokeWidth={2}
                  dot={{ r: 3, fill: bracketPointColors[2] }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="stepAfter"
                  dataKey="BP4"
                  stroke={bracketPointColors[3]}
                  strokeWidth={2}
                  dot={{ r: 3, fill: bracketPointColors[3] }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
            <div className="flex justify-center gap-3 mt-3 text-xs">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-center gap-1">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: bracketPointColors[i - 1] }}
                  />
                  <span className="text-slate-300">BP{i}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      
      <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        <div className="bg-slate-800 rounded-md p-3 border border-slate-600">
          <div className="text-slate-400 text-xs mb-1">Total Columns</div>
          <div className="text-white text-lg font-semibold">
            {stack.width * stack.depth}
          </div>
        </div>
        <div className="bg-slate-800 rounded-md p-3 border border-slate-600">
          <div className="text-slate-400 text-xs mb-1">Y Levels</div>
          <div className="text-white text-lg font-semibold">
            {stack.height}
          </div>
        </div>
        <div className="bg-slate-800 rounded-md p-3 border border-slate-600">
          <div className="text-slate-400 text-xs mb-1">Initial Voltage</div>
          <div className="text-white text-lg font-semibold">
            {stack.initialVoltage}V
          </div>
        </div>
        <div className="bg-slate-800 rounded-md p-3 border border-slate-600">
          <div className="text-slate-400 text-xs mb-1">BP per Column</div>
          <div className="text-white text-lg font-semibold">
            4
          </div>
        </div>
      </div>
    </div>
  )
}

