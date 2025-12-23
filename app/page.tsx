'use client'

import { useState, useEffect, useCallback } from 'react'
import StackForm from '@/components/StackForm'
import SatelliteGrid from '@/components/SatelliteGrid'
import Stack3DView from '@/components/Stack3DView'
import BracketPointOverview from '@/components/BracketPointOverview'
import VoltageChart from '@/components/VoltageChart'
import TimelineSlider from '@/components/TimelineSlider'
import { Stack, Satellite } from '@/types/models'
import { store } from '@/lib/store'

export default function Home() {
  const [mounted, setMounted] = useState(false)
  const [currentStack, setCurrentStack] = useState<Stack | null>(null)
  const [satellites, setSatellites] = useState<Satellite[]>([])
  const [isAutoReleasing, setIsAutoReleasing] = useState(false)
  const [isAutoReleasingWithError, setIsAutoReleasingWithError] = useState(false)
  const [currentVoltageStep, setCurrentVoltageStep] = useState(0)
  const [updateTrigger, setUpdateTrigger] = useState(0) // Force re-render trigger
  const [bracketPointQueue, setBracketPointQueue] = useState<Array<{bpId: string, voltage: number}>>([]) // Queue of bracket points to update
  
  // Timeline state
  const [timelineStep, setTimelineStep] = useState(0)
  const [isTimelinePlaying, setIsTimelinePlaying] = useState(false)
  const [maxTimelineSteps, setMaxTimelineSteps] = useState(0)
  
  // Load existing data from localStorage on mount
  useEffect(() => {
    setMounted(true)
    const stacks = store.getAllStacks()
    if (stacks.length > 0) {
      const lastStack = stacks[stacks.length - 1]
      setCurrentStack(lastStack)
      setSatellites(store.getSatellitesByStack(lastStack.id))
    }
  }, [])

  const handleSaveStack = (stack: Stack) => {
    // Save stack to in-memory store
    store.createStack(stack)
    
    // Generate satellites for this stack
    const generatedSatellites = store.generateSatellitesForStack(stack)
    
    // Update UI state
    setCurrentStack(stack)
    setSatellites(generatedSatellites)
  }

  const handleSatellitesUpdate = useCallback(() => {
    if (currentStack) {
      // Refresh satellites from store
      const updatedSatellites = store.getSatellitesByStack(currentStack.id)
      setSatellites(updatedSatellites)
      // Update max timeline steps
      const maxSteps = store.getMaxHistorySteps(currentStack.id)
      setMaxTimelineSteps(maxSteps)
      // Move timeline to the latest step
      setTimelineStep(maxSteps)
      // Force re-render of all components
      setUpdateTrigger(prev => prev + 1)
    }
  }, [currentStack])

  // Build bracket point queue when auto-release starts
  useEffect(() => {
    if (!isAutoReleasing || !currentStack || bracketPointQueue.length > 0) return
    
    // Build a queue of all bracket points to update, layer by layer
    const queue: Array<{bpId: string, voltage: number}> = []
    
    // Start from top layer (y = height - 1) down to bottom (y = 0)
    for (let y = currentStack.height - 1; y >= 0; y--) {
      const voltage = currentStack.initialVoltage / (y + 1)
      const bpIds = store.getBracketPointIdsForLayer(currentStack.id, y)
      
      // Add each bracket point to the queue
      bpIds.forEach(bpId => {
        queue.push({ bpId, voltage })
      })
    }
    
    setBracketPointQueue(queue)
  }, [isAutoReleasing, currentStack, bracketPointQueue.length])

  // Build bracket point queue with errors when auto-release with error starts
  useEffect(() => {
    if (!isAutoReleasingWithError || !currentStack || bracketPointQueue.length > 0) return
    
    // Build a queue of all bracket points to update, layer by layer
    const queue: Array<{bpId: string, voltage: number}> = []
    
    // Start from top layer (y = height - 1) down to bottom (y = 0)
    for (let y = currentStack.height - 1; y >= 0; y--) {
      const voltage = currentStack.initialVoltage / (y + 1)
      const bpIds = store.getBracketPointIdsForLayer(currentStack.id, y)
      
      // Skip random bracket points on upper layers (not the bottom layer y = 0)
      if (y > 0) {
        // Skip a random pair of bracket points (2 random points)
        const skipCount = 2
        const indicesToSkip = new Set<number>()
        
        while (indicesToSkip.size < Math.min(skipCount, bpIds.length)) {
          const randomIndex = Math.floor(Math.random() * bpIds.length)
          indicesToSkip.add(randomIndex)
        }
        
        // Add bracket points to queue, skipping the random ones
        bpIds.forEach((bpId, index) => {
          if (!indicesToSkip.has(index)) {
            queue.push({ bpId, voltage })
          }
        })
      } else {
        // For bottom layer (y = 0), add all bracket points
        bpIds.forEach(bpId => {
          queue.push({ bpId, voltage })
        })
      }
    }
    
    setBracketPointQueue(queue)
  }, [isAutoReleasingWithError, currentStack, bracketPointQueue.length])
  
  // Auto-release functionality - updates 4 bracket points at a time (on the same Y layer)
  useEffect(() => {
    const isAnyAutoReleasing = isAutoReleasing || isAutoReleasingWithError
    
    if (!isAnyAutoReleasing || bracketPointQueue.length === 0) {
      // If auto-release is stopped or queue is empty, don't start the interval
      if (!isAnyAutoReleasing && bracketPointQueue.length > 0) {
        // Clean up the queue when stopping
        setBracketPointQueue([])
      }
      return
    }

    const interval = setInterval(() => {
      setBracketPointQueue((prevQueue) => {
        if (prevQueue.length === 0 || !isAnyAutoReleasing) {
          setIsAutoReleasing(false)
          setIsAutoReleasingWithError(false)
          return []
        }
        
        // Get the first 4 bracket points from the queue (all on same Y layer)
        const batchSize = Math.min(4, prevQueue.length)
        const currentBatch = prevQueue.slice(0, batchSize)
        const remaining = prevQueue.slice(batchSize)
        
        // Update all 4 bracket points simultaneously
        currentBatch.forEach(item => {
          store.updateBracketPoint(item.bpId, item.voltage)
        })
        
        // Refresh UI
        handleSatellitesUpdate()
        
        // If no more items remain, stop auto-release
        if (remaining.length === 0) {
          setIsAutoReleasing(false)
          setIsAutoReleasingWithError(false)
        }
        
        return remaining
      })
    }, 1000) // 1 second between each batch of 4 bracket points

    return () => clearInterval(interval)
  }, [isAutoReleasing, isAutoReleasingWithError, bracketPointQueue.length, handleSatellitesUpdate])

  // Timeline player - auto-advance through timeline
  useEffect(() => {
    if (!isTimelinePlaying || timelineStep >= maxTimelineSteps) {
      if (timelineStep >= maxTimelineSteps && isTimelinePlaying) {
        setIsTimelinePlaying(false)
      }
      return
    }

    const interval = setInterval(() => {
      setTimelineStep(prev => {
        if (prev >= maxTimelineSteps) {
          setIsTimelinePlaying(false)
          return prev
        }
        setUpdateTrigger(t => t + 1)
        return prev + 1
      })
    }, 500) // Advance every 500ms

    return () => clearInterval(interval)
  }, [isTimelinePlaying, timelineStep, maxTimelineSteps])

  const handleStartAutoRelease = () => {
    if (!currentStack) return
    
    if (isAutoReleasing) {
      // Stop auto-release
      setIsAutoReleasing(false)
      setCurrentVoltageStep(0)
      setBracketPointQueue([])
    } else {
      // Start auto-release - reset all bracket points to initial values and clear history
      store.resetBracketPointsForStack(currentStack.id)
      setCurrentVoltageStep(0)
      setBracketPointQueue([]) // Clear queue so it rebuilds
      setIsAutoReleasingWithError(false) // Stop error simulation if running
      setTimelineStep(0) // Reset timeline
      setMaxTimelineSteps(0)
      setIsTimelinePlaying(false)
      handleSatellitesUpdate() // Refresh UI with reset values
      setIsAutoReleasing(true)
    }
  }

  const handleStartAutoReleaseWithError = () => {
    if (!currentStack) return
    
    if (isAutoReleasingWithError) {
      // Stop auto-release with error
      setIsAutoReleasingWithError(false)
      setCurrentVoltageStep(0)
      setBracketPointQueue([])
    } else {
      // Start auto-release with error - reset all bracket points to initial values and clear history
      store.resetBracketPointsForStack(currentStack.id)
      setCurrentVoltageStep(0)
      setBracketPointQueue([]) // Clear queue so it rebuilds
      setIsAutoReleasing(false) // Stop normal simulation if running
      setTimelineStep(0) // Reset timeline
      setMaxTimelineSteps(0)
      setIsTimelinePlaying(false)
      handleSatellitesUpdate() // Refresh UI with reset values
      setIsAutoReleasingWithError(true)
    }
  }

  const handleTimelineStepChange = (step: number) => {
    setTimelineStep(step)
    setUpdateTrigger(prev => prev + 1)
  }

  const handleTimelinePlayPause = () => {
    setIsTimelinePlaying(!isTimelinePlaying)
  }

  // Prevent hydration mismatch by not rendering until mounted
  if (!mounted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-800 to-slate-900 py-8 px-4">
        <div className="max-w-7xl mx-auto">
          <header className="mb-8">
            <h1 className="text-4xl font-bold text-white mb-2">
              Satellite Release System
            </h1>
            <p className="text-slate-300">
              Define a stack and view all satellites in the configuration
            </p>
          </header>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-800 to-slate-900 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <header className="mb-8 flex justify-between items-start">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">
              Satellite Release System
            </h1>
            <p className="text-slate-300">
              Define a stack and view all satellites in the configuration
            </p>
          </div>
          {currentStack && (
            <div className="flex gap-3">
              <button
                onClick={handleStartAutoRelease}
                className={`text-sm py-2 px-4 rounded-md transition-colors border ${
                  isAutoReleasing
                    ? 'bg-red-600 text-white border-red-500 hover:bg-red-700'
                    : 'bg-green-600 text-white border-green-500 hover:bg-green-700'
                }`}
                disabled={isAutoReleasingWithError}
              >
                {isAutoReleasing ? '⏸ Stop Auto Release' : '▶ Run Simulation'}
              </button>
              <button
                onClick={handleStartAutoReleaseWithError}
                className={`text-sm py-2 px-4 rounded-md transition-colors border ${
                  isAutoReleasingWithError
                    ? 'bg-red-600 text-white border-red-500 hover:bg-red-700'
                    : 'bg-orange-600 text-white border-orange-500 hover:bg-orange-700'
                }`}
                disabled={isAutoReleasing}
              >
                {isAutoReleasingWithError ? '⏸ Stop Simulation' : '▶ Run Simulation with Error'}
              </button>
              <button
                onClick={() => {
                  if (confirm('Are you sure you want to clear the current stack and create a new one?')) {
                    store.clear()
                    setCurrentStack(null)
                    setSatellites([])
                    setIsAutoReleasing(false)
                    setIsAutoReleasingWithError(false)
                    setCurrentVoltageStep(0)
                    setBracketPointQueue([])
                  }
                }}
                className="text-sm bg-slate-700 text-slate-300 py-2 px-4 rounded-md hover:bg-slate-600 hover:text-white transition-colors border border-slate-600"
              >
                Regenerate stack
              </button>
            </div>
          )}
        </header>

        {!currentStack ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <StackForm onSave={handleSaveStack} />
            </div>

            <div className="bg-slate-700 rounded-lg shadow-xl p-8 text-center border border-slate-600">
              <div className="text-slate-400 mb-4">
                <svg
                  className="w-16 h-16 mx-auto"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                  />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">
                No Stack Created Yet
              </h3>
              <p className="text-slate-300">
                Create a stack using the form to see the satellite grid
              </p>
            </div>
          </div>
        ) : (
          <div>
            <Stack3DView key={`3dview-${updateTrigger}`} stack={currentStack} satellites={satellites} />
          </div>
        )}

        {currentStack && satellites.length > 0 && (
          <>
            {maxTimelineSteps > 0 && (
              <div className="mt-8">
                <TimelineSlider
                  currentStep={timelineStep}
                  maxSteps={maxTimelineSteps}
                  onStepChange={handleTimelineStepChange}
                  isPlaying={isTimelinePlaying}
                  onPlayPause={handleTimelinePlayPause}
                  disabled={isAutoReleasing || isAutoReleasingWithError}
                />
              </div>
            )}
            <div className="mt-8">
              <BracketPointOverview 
                key={`bp-overview-${updateTrigger}`} 
                stack={currentStack} 
                satellites={satellites}
                timelineStep={timelineStep}
              />
            </div>
            <div className="mt-8">
              <VoltageChart 
                key={`voltage-chart-${updateTrigger}`} 
                stack={currentStack} 
                satellites={satellites}
                timelineStep={timelineStep}
              />
            </div>
            <div className="mt-8">
              <SatelliteGrid 
                key={`sat-grid-${updateTrigger}`}
                stack={currentStack} 
                satellites={satellites}
                onSatellitesUpdate={handleSatellitesUpdate}
                timelineStep={timelineStep}
              />
            </div>
          </>
        )}
      </div>
    </div>
  )
}
