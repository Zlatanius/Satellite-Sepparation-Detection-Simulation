// Data models for Satellite Release System

export enum SatelliteStatus {
  PENDING = 'PENDING',
  SCHEDULED = 'SCHEDULED',
  RELEASING = 'RELEASING',
  RELEASED = 'RELEASED',
  FAILED = 'FAILED',
}

export enum SatelliteType {
  WHOLE = 'WHOLE',
  HALF = 'HALF',
  QUARTER = 'QUARTER',
}

export interface Stack {
  id: string
  createdAt: Date
  isComplete: boolean
  releaseTimeGap: number // Time gap in seconds between satellite releases
  releaseStartTime: Date // When the release sequence should start
  height: number // Height of the stack
  width: number // Width of the stack
  depth: number // Length of the stack
  initialVoltage: number // Initial voltage for all bracket points
}

export interface Satellite {
  id: string
  name: string // Human-readable name for the satellite
  stackId: string
  bracketPointIds: string[] // Array of BracketPoint IDs
  type: SatelliteType // Whole, half, or quarter satellite
  splitPosition: number // Position number (1, 2, 3, 4)
  positionX: number // X coordinate in 3D space
  positionY: number // Y coordinate in 3D space
  positionZ: number // Z coordinate in 3D space
  scheduledReleaseAt: Date // Scheduled time for release
  status: SatelliteStatus
  releaseStateVoltage?: number // Voltage required for release (calculated as initialVoltage / (positionY + 1))
}

export interface VoltageHistoryEntry {
  timestamp: Date
  voltage: number
}

export interface BracketPoint {
  id: string
  name: string // Unique human-readable name for the bracket point
  voltage: number // Current voltage
  initialVoltage: number // Initial voltage when created
  voltageHistory?: VoltageHistoryEntry[] // History of voltage changes over time
}

// Helper type for 3D position
export interface Position3D {
  x: number
  y: number
  z: number
}
