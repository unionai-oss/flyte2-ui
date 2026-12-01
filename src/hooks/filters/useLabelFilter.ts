/**
 * © Copyright Union Systems Inc 2026. All rights reserved.
 */

import { Filter, Filter_Function } from '@/gen/flyteidl2/common/list_pb'
import { getFilter } from '@/lib/filterUtils'
import { parseAsNativeArrayOf, parseAsString, useQueryState } from 'nuqs'
import { useCallback, useMemo } from 'react'

export type RunLabel = { key: string; value: string }

export const formatLabel = ({ key, value }: RunLabel) =>
  value ? `${key}: ${value}` : key

/** Parses a `key=value` query-param entry; label keys cannot contain `=`. */
export const parseLabel = (entry: string): RunLabel | null => {
  const separator = entry.indexOf('=')
  if (separator <= 0) return null
  return { key: entry.slice(0, separator), value: entry.slice(separator + 1) }
}

/**
 * Removes `label` if selected, otherwise adds it in place of any label with the same
 * key: a run has one value per key, so two values of one key would match nothing.
 */
export const toggleLabelSelection = (
  selected: RunLabel[],
  label: RunLabel,
): RunLabel[] => {
  const rest = selected.filter((l) => l.key !== label.key)
  const wasSelected = selected.some(
    (l) => l.key === label.key && l.value === label.value,
  )
  return wasSelected ? rest : [...rest, label]
}

/**
 * The run service matches field `labels.<key>` against the run's labels; several such
 * filters are AND-ed.
 */
export const toLabelFilters = (labels: RunLabel[]): Filter[] =>
  labels.map(({ key, value }) =>
    getFilter({
      function: Filter_Function.EQUAL,
      field: `labels.${key}`,
      values: [value],
    }),
  )

const labelsParser = parseAsNativeArrayOf(parseAsString).withDefault([])

/** URL-backed (`?label=key=value`, repeatable) selection of run labels. */
export const useLabelFilter = () => {
  const [entries, setEntries] = useQueryState('label', labelsParser)

  const selectedLabels = useMemo(
    () => entries.map(parseLabel).filter((l): l is RunLabel => l !== null),
    [entries],
  )

  const toggleLabel = useCallback(
    (label: RunLabel) => {
      const next = toggleLabelSelection(selectedLabels, label)
      setEntries(next.length ? next.map((l) => `${l.key}=${l.value}`) : null)
    },
    [selectedLabels, setEntries],
  )

  const clearFilter = useCallback(() => setEntries(null), [setEntries])

  return { selectedLabels, toggleLabel, clearFilter }
}
