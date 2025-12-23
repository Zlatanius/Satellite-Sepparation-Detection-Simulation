// In-memory store for stacks and satellites
import { Stack, Satellite, BracketPoint, SatelliteStatus, SatelliteType } from '@/types/models'

class InMemoryStore {
  private stacks: Map<string, Stack> = new Map()
  private satellites: Map<string, Satellite> = new Map()
  private bracketPoints: Map<string, BracketPoint> = new Map()
  
  constructor() {
    // Load data from localStorage on initialization
    if (typeof window !== 'undefined') {
      this.loadFromLocalStorage()
    }
  }
  
  // Save to localStorage
  private saveToLocalStorage() {
    if (typeof window === 'undefined') return
    
    try {
      const data = {
        stacks: Array.from(this.stacks.entries()),
        satellites: Array.from(this.satellites.entries()),
        bracketPoints: Array.from(this.bracketPoints.entries()),
      }
      localStorage.setItem('satellite-release-data', JSON.stringify(data))
    } catch (error) {
      console.error('Failed to save to localStorage:', error)
    }
  }
  
  // Load from localStorage
  private loadFromLocalStorage() {
    if (typeof window === 'undefined') return
    
    try {
      const stored = localStorage.getItem('satellite-release-data')
      if (!stored) return
      
      const data = JSON.parse(stored)
      
      // Restore stacks with Date objects
      if (data.stacks) {
        this.stacks = new Map(data.stacks.map(([key, stack]: [string, any]) => [
          key,
          {
            ...stack,
            createdAt: new Date(stack.createdAt),
          }
        ]))
      }
      
      // Restore satellites with Date objects
      if (data.satellites) {
        this.satellites = new Map(data.satellites.map(([key, sat]: [string, any]) => [
          key,
          sat
        ]))
      }
      
      // Restore bracket points with Date objects in voltage history
      if (data.bracketPoints) {
        this.bracketPoints = new Map(data.bracketPoints.map(([key, bp]: [string, any]) => [
          key,
          {
            ...bp,
            voltageHistory: bp.voltageHistory ? bp.voltageHistory.map((entry: any) => ({
              ...entry,
              timestamp: new Date(entry.timestamp)
            })) : [{
              timestamp: new Date(),
              voltage: bp.voltage || bp.initialVoltage || 0
            }]
          }
        ]))
      }
    } catch (error) {
      console.error('Failed to load from localStorage:', error)
    }
  }

  // Stack operations
  createStack(stack: Stack): Stack {
    this.stacks.set(stack.id, stack)
    this.saveToLocalStorage()
    return stack
  }

  getStack(id: string): Stack | undefined {
    return this.stacks.get(id)
  }

  getAllStacks(): Stack[] {
    return Array.from(this.stacks.values())
  }

  deleteStack(id: string): boolean {
    // Delete associated satellites
    const satellites = this.getSatellitesByStack(id)
    satellites.forEach(sat => this.satellites.delete(sat.id))
    const result = this.stacks.delete(id)
    this.saveToLocalStorage()
    return result
  }

  // Satellite operations
  createSatellite(satellite: Satellite): Satellite {
    this.satellites.set(satellite.id, satellite)
    this.saveToLocalStorage()
    return satellite
  }

  getSatellite(id: string): Satellite | undefined {
    return this.satellites.get(id)
  }

  getSatellitesByStack(stackId: string): Satellite[] {
    return Array.from(this.satellites.values()).filter(sat => sat.stackId === stackId)
  }

  getAllSatellites(): Satellite[] {
    return Array.from(this.satellites.values())
  }

  // BracketPoint operations
  createBracketPoint(bracketPoint: BracketPoint): BracketPoint {
    this.bracketPoints.set(bracketPoint.id, bracketPoint)
    this.saveToLocalStorage()
    return bracketPoint
  }

  getBracketPoint(id: string): BracketPoint | undefined {
    return this.bracketPoints.get(id)
  }
  
  updateBracketPoint(id: string, voltage: number): BracketPoint | undefined {
    const bp = this.bracketPoints.get(id)
    if (bp) {
      bp.voltage = voltage
      // Add to voltage history
      if (!bp.voltageHistory) {
        bp.voltageHistory = []
      }
      bp.voltageHistory.push({
        timestamp: new Date(),
        voltage: voltage
      })
      this.bracketPoints.set(id, bp)
      this.saveToLocalStorage()
    }
    return bp
  }

  // Generate satellites for a stack based on dimensions
  generateSatellitesForStack(stack: Stack): Satellite[] {
    const satellites: Satellite[] = []
    
    // Calculate initial bracket point voltage using formula: voltage / (height + 1)
    const bracketPointVoltage = stack.initialVoltage / (stack.height + 1)
    
    // Create satellites starting from top layer (highest Y), corner position
    // Release order: top to bottom, one by one with 5 second intervals
    let releaseOrder = 0
    const releaseInterval = 5 // 5 seconds between releases
    
    // First, create 4 bracket points for each column (X, Z) - shared by all Y levels
    const columnBracketPoints = new Map<string, string[]>()
    for (let x = 0; x < stack.width; x++) {
      for (let z = 0; z < stack.depth; z++) {
        const columnKey = `${x}-${z}`
        const bracketPointIds: string[] = []
        
        // Create 4 bracket points for this column (shared by all satellites in this column)
        for (let i = 0; i < 4; i++) {
          const bracketPoint: BracketPoint = {
            id: `bp-${stack.id}-${x}-${z}-${i}`,
            name: `BP-X${x}-Z${z}-${i + 1}`, // Column-based name (no Y)
            voltage: bracketPointVoltage,
            initialVoltage: bracketPointVoltage,
            voltageHistory: [{
              timestamp: new Date(),
              voltage: bracketPointVoltage
            }]
          }
          this.createBracketPoint(bracketPoint)
          bracketPointIds.push(bracketPoint.id)
        }
        columnBracketPoints.set(columnKey, bracketPointIds)
      }
    }
    
    // Start from top layer (y = height - 1) down to bottom (y = 0)
    for (let y = stack.height - 1; y >= 0; y--) {
      for (let x = 0; x < stack.width; x++) {
        for (let z = 0; z < stack.depth; z++) {
          // Get the shared bracket points for this column
          const columnKey = `${x}-${z}`
          const bracketPointIds = columnBracketPoints.get(columnKey) || []
          
          const satellite: Satellite = {
            id: `sat-${stack.id}-${x}-${y}-${z}`,
            name: `SAT-${String(releaseOrder + 1).padStart(3, '0')}`,
            stackId: stack.id,
            bracketPointIds: bracketPointIds, // Each satellite has its own 4 bracket points
            type: SatelliteType.WHOLE,
            splitPosition: 1,
            positionX: x,
            positionY: y,
            positionZ: z,
            status: SatelliteStatus.PENDING,
            releaseStateVoltage: stack.initialVoltage / (y + 1),
          }
          this.createSatellite(satellite)
          satellites.push(satellite)
          releaseOrder++
        }
      }
    }
    
    return satellites
  }
  
  // Get all bracket points for a satellite
  getBracketPointsForSatellite(satelliteId: string): BracketPoint[] {
    const satellite = this.getSatellite(satelliteId)
    if (!satellite) return []
    
    return satellite.bracketPointIds
      .map(id => this.getBracketPoint(id))
      .filter((bp): bp is BracketPoint => bp !== undefined)
  }

  // Split a satellite into halves or quarters
  splitSatellite(satelliteId: string, splitType: 'HALF' | 'QUARTER'): Satellite[] {
    const satellite = this.getSatellite(satelliteId)
    if (!satellite) return []
    
    // Remove the original satellite
    this.satellites.delete(satelliteId)
    
    const newSatellites: Satellite[] = []
    const count = splitType === 'HALF' ? 2 : 4
    const suffixes = ['A', 'B', 'C', 'D']
    
    for (let i = 0; i < count; i++) {
      const newSatellite: Satellite = {
        ...satellite,
        id: `${satelliteId}-split-${i}`,
        name: `${satellite.name}-${suffixes[i]}`,
        type: splitType === 'HALF' ? SatelliteType.HALF : SatelliteType.QUARTER,
        splitPosition: i + 1,
        releaseStateVoltage: satellite.releaseStateVoltage,
      }
      this.createSatellite(newSatellite)
      newSatellites.push(newSatellite)
    }
    
    this.saveToLocalStorage()
    return newSatellites
  }
  
  // Merge split satellites back into a whole satellite
  mergeSatellites(satelliteIds: string[]): Satellite | null {
    if (satelliteIds.length === 0) return null
    
    const firstSat = this.getSatellite(satelliteIds[0])
    if (!firstSat) return null
    
    // Remove all split satellites
    satelliteIds.forEach(id => this.satellites.delete(id))
    
    // Create a new whole satellite
    const mergedSatellite: Satellite = {
      ...firstSat,
      id: firstSat.id.split('-split-')[0], // Remove split suffix
      name: firstSat.name.split('-')[0], // Remove split suffix from name (e.g., SAT-001-A -> SAT-001)
      type: SatelliteType.WHOLE,
      splitPosition: 1,
      releaseStateVoltage: firstSat.releaseStateVoltage,
    }
    
    this.createSatellite(mergedSatellite)
    this.saveToLocalStorage()
    return mergedSatellite
  }

  // Update all bracket points voltage for a stack
  updateAllBracketPointsVoltage(stackId: string, voltage: number): void {
    const satellites = this.getSatellitesByStack(stackId)
    const bracketPointIds = new Set<string>()
    
    // Collect all unique bracket point IDs
    satellites.forEach(sat => {
      sat.bracketPointIds.forEach(bpId => bracketPointIds.add(bpId))
    })
    
    // Update voltage for all bracket points
    bracketPointIds.forEach(bpId => {
      this.updateBracketPoint(bpId, voltage)
    })
  }
  
  // Update bracket points voltage for a specific Y layer
  updateBracketPointsVoltageForLayer(stackId: string, yPosition: number, voltage: number): void {
    const satellites = this.getSatellitesByStack(stackId)
    const bracketPointIds = new Set<string>()
    
    // Collect bracket point IDs only for satellites at the specified Y position
    satellites
      .filter(sat => sat.positionY === yPosition)
      .forEach(sat => {
        sat.bracketPointIds.forEach(bpId => bracketPointIds.add(bpId))
      })
    
    // Update voltage for this layer's bracket points
    bracketPointIds.forEach(bpId => {
      this.updateBracketPoint(bpId, voltage)
    })
  }
  
  // Get all bracket point IDs for a specific Y layer (ordered)
  getBracketPointIdsForLayer(stackId: string, yPosition: number): string[] {
    const satellites = this.getSatellitesByStack(stackId)
    const bracketPointIds: string[] = []
    
    // Get satellites at this Y position, sorted by position
    const layerSatellites = satellites
      .filter(sat => sat.positionY === yPosition)
      .sort((a, b) => {
        // Sort by X then Z
        if (a.positionX !== b.positionX) return a.positionX - b.positionX
        return a.positionZ - b.positionZ
      })
    
    // Collect all bracket point IDs in order
    layerSatellites.forEach(sat => {
      bracketPointIds.push(...sat.bracketPointIds)
    })
    
    return bracketPointIds
  }
  
  // Get all bracket points for a stack
  getBracketPointsForStack(stackId: string): BracketPoint[] {
    const satellites = this.getSatellitesByStack(stackId)
    const bracketPointIds = new Set<string>()
    
    satellites.forEach(sat => {
      sat.bracketPointIds.forEach(bpId => bracketPointIds.add(bpId))
    })
    
    return Array.from(bracketPointIds)
      .map(id => this.getBracketPoint(id))
      .filter((bp): bp is BracketPoint => bp !== undefined)
  }

  // Reset all bracket points for a stack to initial values and clear history
  resetBracketPointsForStack(stackId: string): void {
    const satellites = this.getSatellitesByStack(stackId)
    const bracketPointIds = new Set<string>()
    
    // Collect all unique bracket point IDs
    satellites.forEach(sat => {
      sat.bracketPointIds.forEach(bpId => bracketPointIds.add(bpId))
    })
    
    // Reset each bracket point to initial voltage and clear history
    bracketPointIds.forEach(bpId => {
      const bp = this.bracketPoints.get(bpId)
      if (bp) {
        bp.voltage = bp.initialVoltage
        bp.voltageHistory = [{
          timestamp: new Date(),
          voltage: bp.initialVoltage
        }]
        this.bracketPoints.set(bpId, bp)
      }
    })
    
    this.saveToLocalStorage()
  }

  // Get the maximum number of history steps for a stack
  getMaxHistorySteps(stackId: string): number {
    const bracketPoints = this.getBracketPointsForStack(stackId)
    if (bracketPoints.length === 0) return 0
    
    // Find the bracket point with the longest history
    return Math.max(...bracketPoints.map(bp => (bp.voltageHistory?.length || 1) - 1))
  }

  // Get voltage for a bracket point at a specific history index
  getBracketPointVoltageAtStep(bpId: string, step: number): number {
    const bp = this.bracketPoints.get(bpId)
    if (!bp || !bp.voltageHistory || bp.voltageHistory.length === 0) {
      return bp?.voltage || 0
    }
    
    // Clamp step to valid range
    const index = Math.min(step, bp.voltageHistory.length - 1)
    return bp.voltageHistory[index].voltage
  }

  // Clear all data
  clear(): void {
    this.stacks.clear()
    this.satellites.clear()
    this.bracketPoints.clear()
    this.saveToLocalStorage()
  }
}

// Export singleton instance
export const store = new InMemoryStore()
