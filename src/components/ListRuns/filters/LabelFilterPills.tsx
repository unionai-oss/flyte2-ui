/**
 * © Copyright Union Systems Inc 2026. All rights reserved.
 */

import { formatLabel, type RunLabel } from '@/hooks/filters/useLabelFilter'
import { XMarkIcon } from '@heroicons/react/24/outline'

interface LabelFilterPillsProps {
  labels: RunLabel[]
  onRemove: (label: RunLabel) => void
}

/** An active filter pill per selected run label; its ✕ removes the label. */
export const LabelFilterPills = ({ labels, onRemove }: LabelFilterPillsProps) =>
  labels.map((label) => (
    <span
      key={label.key}
      className="inline-flex h-6 max-w-[320px] items-center rounded-lg border-[1.5px] border-(--system-gray-3) pl-2 text-xs font-medium text-(--system-white)"
    >
      <span className="truncate">{formatLabel(label)}</span>
      <button
        type="button"
        aria-label={`Clear label filter ${formatLabel(label)}`}
        onClick={() => onRemove(label)}
        className="flex shrink-0 cursor-pointer px-1.5"
      >
        <XMarkIcon width={14} aria-hidden="true" />
      </button>
    </span>
  ))
