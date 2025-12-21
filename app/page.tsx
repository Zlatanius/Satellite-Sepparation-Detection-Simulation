'use client'

import { useState, useEffect } from 'react'
import StackForm from '@/components/StackForm'
import SatelliteGrid from '@/components/SatelliteGrid'
import Stack3DView from '@/components/Stack3DView'
import BracketPointOverview from '@/components/BracketPointOverview'
import { Stack, Satellite } from '@/types/models'
import { store } from '@/lib/store'

export default function Home() {
  const [currentStack, setCurrentStack] = useState<Stack | null>(null)
  const [satellites, setSatellites] = useState<Satellite[]>([])
  
  // Load existing data from localStorage on mount
  useEffect(() => {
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

  const handleSatellitesUpdate = () => {
    if (currentStack) {
      // Refresh satellites from store
      const updatedSatellites = store.getSatellitesByStack(currentStack.id)
      setSatellites(updatedSatellites)
    }
  }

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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div>
            <StackForm onSave={handleSaveStack} />
          </div>

          <div>
            {currentStack && satellites.length > 0 ? (
              <Stack3DView stack={currentStack} satellites={satellites} />
            ) : (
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
            )}
          </div>
        </div>

        {currentStack && satellites.length > 0 && (
          <>
            <div className="mt-8">
              <BracketPointOverview stack={currentStack} satellites={satellites} />
            </div>
            <div className="mt-8">
              <SatelliteGrid 
                stack={currentStack} 
                satellites={satellites}
                onSatellitesUpdate={handleSatellitesUpdate}
              />
            </div>
          </>
        )}
      </div>
    </div>
  )
}
