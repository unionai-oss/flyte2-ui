/**
 * © Copyright Union Systems Inc 2026. All rights reserved.
 */

import { create } from '@bufbuild/protobuf'
import { describe, expect, it } from 'vitest'

import {
  ArtifactTriggerSchema,
  FixedRateUnit,
  TriggerAutomationSpecSchema,
} from '@/gen/flyteidl2/task/common_pb'

import { getNextExecutionTime, getTriggerScheduleString } from './triggerUtils'

const rateSchedule = create(TriggerAutomationSpecSchema, {
  automation: {
    case: 'schedule',
    value: {
      expression: {
        case: 'rate',
        value: { value: 5, unit: FixedRateUnit.MINUTE },
      },
    },
  },
}).automation

const artifactTrigger = create(TriggerAutomationSpecSchema, {
  automation: { case: 'artifact', value: create(ArtifactTriggerSchema) },
}).automation

describe('getTriggerScheduleString', () => {
  it('describes a rate schedule', () => {
    expect(getTriggerScheduleString(rateSchedule)).toBe('Every 5 minutes')
  })

  it('returns "-" for an artifact trigger', () => {
    expect(getTriggerScheduleString(artifactTrigger)).toBe('-')
  })

  it('returns "-" when there is no automation', () => {
    expect(getTriggerScheduleString(undefined)).toBe('-')
  })
})

describe('getNextExecutionTime', () => {
  it('returns a time for a rate schedule', () => {
    expect(getNextExecutionTime(rateSchedule)).not.toBeNull()
  })

  it('returns null for an artifact trigger', () => {
    expect(getNextExecutionTime(artifactTrigger)).toBeNull()
  })
})
