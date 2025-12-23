'use client'

interface TimelineSliderProps {
  currentStep: number
  maxSteps: number
  onStepChange: (step: number) => void
  isPlaying: boolean
  onPlayPause: () => void
  disabled?: boolean
}

export default function TimelineSlider({
  currentStep,
  maxSteps,
  onStepChange,
  isPlaying,
  onPlayPause,
  disabled = false
}: TimelineSliderProps) {
  if (maxSteps === 0) {
    return null
  }

  const handleStepBack = () => {
    if (currentStep > 0) {
      onStepChange(currentStep - 1)
    }
  }

  const handleStepForward = () => {
    if (currentStep < maxSteps) {
      onStepChange(currentStep + 1)
    }
  }

  const handleReset = () => {
    onStepChange(0)
  }

  const handleEnd = () => {
    onStepChange(maxSteps)
  }

  return (
    <div className="bg-slate-700 rounded-lg shadow-xl p-6 border border-slate-600">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-semibold text-white">Timeline Kontrole</h3>
        <div className="text-sm text-slate-300">
          Korak <span className="font-bold text-white">{currentStep}</span> od {maxSteps}
        </div>
      </div>

      {/* Timeline Slider */}
      <div className="mb-4">
        <input
          type="range"
          min="0"
          max={maxSteps}
          value={currentStep}
          onChange={(e) => onStepChange(parseInt(e.target.value))}
          disabled={disabled}
          className="w-full h-2 bg-slate-600 rounded-lg appearance-none cursor-pointer slider"
          style={{
            background: `linear-gradient(to right, #10b981 0%, #10b981 ${(currentStep / maxSteps) * 100}%, #475569 ${(currentStep / maxSteps) * 100}%, #475569 100%)`
          }}
        />
      </div>

      {/* Control Buttons */}
      <div className="flex items-center justify-center gap-2">
        <button
          onClick={handleReset}
          disabled={disabled || currentStep === 0}
          className="px-3 py-2 bg-slate-600 text-white rounded-md hover:bg-slate-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
          title="Idi na početak"
        >
          ⏮
        </button>
        
        <button
          onClick={handleStepBack}
          disabled={disabled || currentStep === 0}
          className="px-3 py-2 bg-slate-600 text-white rounded-md hover:bg-slate-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
          title="Korak nazad"
        >
          ⏪
        </button>

        <button
          onClick={onPlayPause}
          disabled={disabled || currentStep === maxSteps}
          className={`px-6 py-2 rounded-md transition-colors text-sm font-semibold ${
            isPlaying
              ? 'bg-red-600 text-white hover:bg-red-700'
              : 'bg-green-600 text-white hover:bg-green-700'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          {isPlaying ? '⏸ Pauza' : '▶ Play'}
        </button>

        <button
          onClick={handleStepForward}
          disabled={disabled || currentStep === maxSteps}
          className="px-3 py-2 bg-slate-600 text-white rounded-md hover:bg-slate-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
          title="Korak napred"
        >
          ⏩
        </button>

        <button
          onClick={handleEnd}
          disabled={disabled || currentStep === maxSteps}
          className="px-3 py-2 bg-slate-600 text-white rounded-md hover:bg-slate-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
          title="Idi na kraj"
        >
          ⏭
        </button>
      </div>

      {/* Timeline Info */}
      <div className="mt-4 text-center text-xs text-slate-400">
        Koristi slider ili kontrole da prođeš kroz historiju simulacije korak po korak
      </div>
    </div>
  )
}

