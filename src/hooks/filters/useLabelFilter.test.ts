/**
 * © Copyright Union Systems Inc 2026. All rights reserved.
 */

import { Filter_Function } from '@/gen/flyteidl2/common/list_pb'
import { describe, expect, it } from 'vitest'
import {
  parseLabel,
  toggleLabelSelection,
  toLabelFilters,
} from './useLabelFilter'

describe('parseLabel', () => {
  it('splits key from value at the first "="', () => {
    expect(parseLabel('example.com/id=a=b')).toEqual({
      key: 'example.com/id',
      value: 'a=b',
    })
  })

  it('drops entries without a key', () => {
    expect(parseLabel('team')).toBeNull()
    expect(parseLabel('=ml')).toBeNull()
  })
})

describe('toggleLabelSelection', () => {
  const team = { key: 'team', value: 'ml' }
  const env = { key: 'env', value: 'prod' }

  it('adds an unselected label and removes a selected one', () => {
    expect(toggleLabelSelection([env], team)).toEqual([env, team])
    expect(toggleLabelSelection([env, team], team)).toEqual([env])
  })

  it('replaces a selected label with the same key', () => {
    const infra = { key: 'team', value: 'infra' }
    expect(toggleLabelSelection([team, env], infra)).toEqual([env, infra])
  })
})

it('toLabelFilters builds an EQUAL filter on labels.<key>', () => {
  const [filter] = toLabelFilters([{ key: 'team', value: 'ml' }])
  expect(filter.function).toBe(Filter_Function.EQUAL)
  expect(filter.field).toBe('labels.team')
  expect(filter.values).toEqual(['ml'])
})
