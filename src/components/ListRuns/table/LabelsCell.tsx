/**
 * © Copyright Union Systems Inc 2026. All rights reserved.
 */

import {
  formatLabel,
  type RunLabel,
  useLabelFilter,
} from '@/hooks/filters/useLabelFilter'
import clsx from 'clsx'

const MAX_VISIBLE_LABELS = 3

const chipClass =
  'inline-flex items-center rounded-md px-1.5 text-xs/5 font-medium'
const idleChipClass =
  'bg-zinc-600/10 text-zinc-700 dark:bg-white/5 dark:text-zinc-300'

export const LabelsCell = ({ labels }: { labels: RunLabel[] }) => {
  const { selectedLabels, toggleLabel } = useLabelFilter()
  const hidden = labels.slice(MAX_VISIBLE_LABELS)

  return (
    <div className="flex max-h-full min-w-0 flex-wrap items-center gap-1 overflow-hidden">
      {labels.slice(0, MAX_VISIBLE_LABELS).map((label) => {
        const text = formatLabel(label)
        const isSelected = selectedLabels.some(
          (l) => l.key === label.key && l.value === label.value,
        )
        return (
          <button
            key={label.key}
            type="button"
            title={text}
            aria-pressed={isSelected}
            onClick={(e) => {
              // The row is a link to the run; a chip click filters instead.
              e.preventDefault()
              e.stopPropagation()
              toggleLabel(label)
            }}
            className={clsx(
              chipClass,
              'max-w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-500',
              isSelected
                ? 'bg-blue-500/20 text-blue-700 hover:bg-blue-500/30 dark:text-blue-300'
                : clsx(
                    idleChipClass,
                    'hover:bg-zinc-600/20 dark:hover:bg-white/10',
                  ),
            )}
          >
            <span className="truncate">{text}</span>
          </button>
        )
      })}
      {hidden.length > 0 && (
        <span
          title={hidden.map(formatLabel).join('\n')}
          className={clsx(chipClass, idleChipClass, 'shrink-0')}
        >
          +{hidden.length}
        </span>
      )}
    </div>
  )
}
