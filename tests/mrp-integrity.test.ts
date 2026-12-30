import { describe, expect, it } from 'vitest'
import { lessons, referenceActions } from '../src/content/lessons'
import { MRP_KEYS, mrpStateProblem } from '../src/lib/mrp'
import { dispatch, evaluate, seedState } from '../src/lib/simulation'
import { validateProgress } from '../src/lib/progress'
import type { Action, BusinessState, Lesson, Role } from '../src/lib/contracts'

const productionIds = ['mrp-manufacture', 'quality-rework', 'maintenance-recovery', 'production-capstone'] as const
const roles: Role[] = ['salesperson', 'manager', 'warehouse', 'accountant', 'buyer', 'project-manager', 'manufacturer', 'quality-inspector', 'maintenance-technician']

/** Finite exploration of real mission seeds, across every role and these representative
 * values. This tests every state reachable under this bounded action set, not every
 * quantity, possible import or conceivable full-ERP workflow. */
const actions: Action[] = [
  ...roles.map(role => ({ type: 'role' as const, role })),
  { type: 'role', role: 'invalid-role' as Role },
  ...[-1, 0, 1, 2, 3, 4, 5, 6, 7, 1.5, 250_000, 250_001, NaN, Infinity, '3' as unknown as number].map(quantity => ({ type: 'mrpEditOrder' as const, quantity })),
  { type: 'mrpSaveBom', panelsPerUnit: 2, hardwarePerUnit: 4 },
  { type: 'mrpSaveBom', panelsPerUnit: 0, hardwarePerUnit: 4 },
  { type: 'mrpSaveBom', panelsPerUnit: 2, hardwarePerUnit: 5 },
  { type: 'mrpRecordQuality', passed: true },
  { type: 'mrpRecordQuality', passed: false },
  { type: 'mrpRecordQuality', passed: 1 as unknown as boolean },
  ...(['mrpConfirmOrder', 'mrpReserveComponents', 'mrpStartWork', 'mrpCompleteWork', 'mrpRework', 'mrpMarkDone', 'mrpRequestMaintenance', 'mrpStartMaintenance', 'mrpCompleteMaintenance'] as const).map(type => ({ type })),
]

// History is deliberately excluded from the graph key. It records successful
// actions but has no influence on the production operation's current state.
function key(s: BusinessState) {
  return JSON.stringify([s.role, ...MRP_KEYS.map(k => s[k])])
}
function backup(lesson: Lesson, state: BusinessState, completed = false) {
  return {
    version: 1,
    records: [{
      lessonId: lesson.id, revision: lesson.revision, mode: lesson.section === 'capstone' ? 'challenge' : 'guided',
      state, completed, hintsUsed: 0, solutionRevealed: false, updatedAt: 1,
    }],
  }
}
function scenario(id: string) {
  const lesson = lessons.find(item => item.id === id)
  if (!lesson || !lesson.seed.mrpProduct) throw new Error('Missing production curriculum: ' + id)
  return lesson
}

describe('production mission bounded state exploration', () => {
  for (const id of productionIds) {
    it(id + ' completes the documented workflow and conserves quantities under the bounded action set', () => {
      const lesson = scenario(id)
      let reference = seedState(lesson)
      expect(referenceActions[id].length).toBeGreaterThan(0)
      for (const action of referenceActions[id]) {
        const result = dispatch(reference, action, lesson)
        expect(result.ok, result.message).toBe(true)
        reference = result.state
      }
      expect(evaluate(reference, lesson.criteria).every(c => c.passed)).toBe(true)

      const queue = [seedState(lesson)]
      const visited = new Set([key(queue[0])])
      let terminalStates = 0
      let successes = 0
      let rejected = 0
      for (let i = 0; i < queue.length; i++) {
        const state = queue[i]
        // Explicit cap guards against a regression unexpectedly making stored quantities unbounded.
        expect(queue.length).toBeLessThan(10_000)
        expect(mrpStateProblem(state)).toBeUndefined()
        expect(validateProgress(backup(lesson, state)).records[0].state).toEqual(state)
        expect(state.mrpPanelsStock! + state.mrpPanelsConsumed!).toBe(lesson.seed.mrpInitialPanels)
        expect(state.mrpHardwareStock! + state.mrpHardwareConsumed!).toBe(lesson.seed.mrpInitialHardware)
        expect(state.mrpPanelsStock!).toBeGreaterThanOrEqual(state.mrpPanelsReserved!)
        expect(state.mrpHardwareStock!).toBeGreaterThanOrEqual(state.mrpHardwareReserved!)
        if (state.mrpOrderStatus === 'done') {
          terminalStates++
          expect(state.mrpFinishedStock).toBe(state.mrpOrderQuantity)
          expect(['passed', 'notRequired']).toContain(state.mrpQualityStatus)
          expect(state.mrpEquipmentStatus).toBe('ready')
        } else expect(state.mrpFinishedStock).toBe(0)

        for (const action of actions) {
          const before = JSON.stringify(state)
          const result = dispatch(state, action, lesson)
          expect(JSON.stringify(state)).toBe(before)
          if (!result.ok) {
            expect(result.state).toBe(state)
            rejected++
            continue
          }
          successes++
          if (state.mrpOrderStatus === 'done') expect(action.type).toBe('role')
          expect(mrpStateProblem(result.state)).toBeUndefined()
          expect(result.state.mrpMaintenanceRequired).toBe(lesson.seed.mrpMaintenanceRequired)
          expect(result.state.mrpQualityStatus === 'notRequired').toBe(lesson.seed.mrpQualityStatus === 'notRequired')
          const snapshot = key(result.state)
          if (!visited.has(snapshot)) {
            visited.add(snapshot)
            queue.push(result.state)
          }
        }
      }
      expect(terminalStates).toBeGreaterThan(0)
      expect(successes).toBeGreaterThan(0)
      expect(rejected).toBeGreaterThan(0)
    })
  }
})
