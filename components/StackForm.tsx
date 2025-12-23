'use client'

import { useState } from 'react'
import { Stack } from '@/types/models'

interface StackFormProps {
  onSave: (stack: Stack) => void
}

export default function StackForm({ onSave }: StackFormProps) {
  const [formData, setFormData] = useState({
    releaseTimeGap: 10,
    releaseStartTime: '',
    height: 2,
    width: 2,
    depth: 2,
    initialVoltage: 12.0,
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    const stack: Stack = {
      id: `stack-${Date.now()}`,
      createdAt: new Date(),
      isComplete: false,
      releaseTimeGap: formData.releaseTimeGap,
      releaseStartTime: new Date(formData.releaseStartTime),
      height: formData.height,
      width: formData.width,
      depth: formData.depth,
      initialVoltage: formData.initialVoltage,
    }

    onSave(stack)
    
    // Reset form
    setFormData({
      releaseTimeGap: 10,
      releaseStartTime: '',
      height: 2,
      width: 2,
      depth: 2,
      initialVoltage: 12.0,
    })
  }

  const totalSatellites = formData.height * formData.width * formData.depth

  return (
    <div className="bg-slate-700 rounded-lg shadow-xl p-6 max-w-2xl border border-slate-600">
      <h2 className="text-2xl font-bold mb-6 text-white">Create New Stack</h2>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-200 mb-2">
              Width
            </label>
            <input
              type="number"
              min="1"
              max="10"
              value={formData.width}
              onChange={(e) => setFormData({ ...formData, width: parseInt(e.target.value) || 1 })}
              className="w-full px-3 py-2 bg-slate-800 border border-slate-600 text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-200 mb-2">
              Height
            </label>
            <input
              type="number"
              min="1"
              max="10"
              value={formData.height}
              onChange={(e) => setFormData({ ...formData, height: parseInt(e.target.value) || 1 })}
              className="w-full px-3 py-2 bg-slate-800 border border-slate-600 text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-200 mb-2">
              Depth
            </label>
            <input
              type="number"
              min="1"
              max="10"
              value={formData.depth}
              onChange={(e) => setFormData({ ...formData, depth: parseInt(e.target.value) || 1 })}
              className="w-full px-3 py-2 bg-slate-800 border border-slate-600 text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-200 mb-2">
            Release Time Gap (seconds)
          </label>
          <input
            type="number"
            min="1"
            value={formData.releaseTimeGap}
            onChange={(e) => setFormData({ ...formData, releaseTimeGap: parseInt(e.target.value) || 1 })}
            className="w-full px-3 py-2 bg-slate-800 border border-slate-600 text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-200 mb-2">
            Release Start Time
          </label>
          <input
            type="datetime-local"
            value={formData.releaseStartTime}
            onChange={(e) => setFormData({ ...formData, releaseStartTime: e.target.value })}
            className="w-full px-3 py-2 bg-slate-800 border border-slate-600 text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-200 mb-2">
            Release Voltage (V)
          </label>
          <input
            type="number"
            min="0"
            step="0.1"
            value={formData.initialVoltage}
            onChange={(e) => setFormData({ ...formData, initialVoltage: parseFloat(e.target.value) || 0 })}
            className="w-full px-3 py-2 bg-slate-800 border border-slate-600 text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>

        <div className="bg-slate-800 border border-slate-600 rounded-md p-4">
          <p className="text-sm text-white">
            <span className="font-semibold">Total Satellites:</span> {totalSatellites}
          </p>
          <p className="text-xs text-slate-300 mt-1">
            ({formData.width} × {formData.height} × {formData.depth})
          </p>
        </div>

        <button
          type="submit"
          className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 transition-colors font-medium"
        >
          Save Stack
        </button>
      </form>
    </div>
  )
}
