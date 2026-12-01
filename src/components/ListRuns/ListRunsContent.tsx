/**
 * © Copyright Union Systems Inc 2026. All rights reserved.
 */

import { ClearAllFiltersButton } from '@/components/ClearAllFiltersButton'
import { useDateRangeParams } from '@/components/DatePicker'
import { PausedOnlyFilter } from '@/components/PausedOnlyFilter'
import { ProjectIdentifierSchema } from '@/gen/flyteidl2/common/identifier_pb'
import { Filter, Filter_Function } from '@/gen/flyteidl2/common/list_pb'
import { ActionPhase } from '@/gen/flyteidl2/common/phase_pb'
import { toLabelFilters, useLabelFilter } from '@/hooks/filters/useLabelFilter'
import { useOwnerFilter } from '@/hooks/filters/useOwnerFilter'
import { useOrg } from '@/hooks/useOrg'
import { useQueryFilters } from '@/hooks/useQueryFilters'
import { useSearchTerm } from '@/hooks/useQueryParamState'
import { getFilter } from '@/lib/filterUtils'
import { create } from '@bufbuild/protobuf'
import { ColumnDef } from '@tanstack/react-table'
import clsx from 'clsx'
import { subDays } from 'date-fns'
import { useParams } from 'next/navigation'
import { useCallback, useEffect, useMemo, type ReactNode } from 'react'
import { StatusFilter } from '../StatusFilter'
import { LabelFilterPills } from './filters/LabelFilterPills'
import { ListRunsTableView } from './ListRunsTableView'
import { PausedRunsBanner } from './PausedRunsBanner'
import { RunsTableRow } from './table/types'
import { useListRunsPausedFilter } from './useListRunsPausedFilter'

type ProjectDomainParams = {
  domain?: string
  project?: string
}

export interface ListRunsContentProps {
  /** Optional array of additional Filter objects to apply to the run list */
  additionalFilters?: Filter[]
  /** Array of column definitions for the classic list view (required) */
  // 'any' because of complex type
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  listTableColumns: ColumnDef<RunsTableRow, any>[]
  /** Optional CSS class name to apply to the container */
  className?: string
  /** Optional message to display when there are no runs to show */
  noRowsMessage?: string
  /** When true, the last table row has no bottom border */
  hideLastRowBorder?: boolean
  /**
   * Show the "runs waiting for signal" prompt/confirmation banner above the
   * list. The "Paused only" filter pill is always available regardless; only
   * the banner nudge is gated, since it's meant for the top-level runs list
   * (not the task/trigger details run tabs, which are already scoped).
   */
  showPausedBanner?: boolean
  /**
   * Optional element rendered directly above the filter chips. Pass a
   * fully-configured <DatePickerPopover> (or any node) — the caller controls
   * all its own props. Rendered inside the filter bar div so the parent's
   * [&>*:first-child] selectors always target a single consistent element.
   */
  datePickerPopover?: ReactNode
}

/**
 * Component that renders a list of runs with filtering.
 *
 * @param props - The component props
 * @returns JSX element containing the runs list with filters
 */
export const ListRunsContent = ({
  additionalFilters = [],
  listTableColumns,
  className,
  noRowsMessage = 'Get started by triggering a run with flyte from the CLI',
  hideLastRowBorder = false,
  showPausedBanner = false,
  datePickerPopover,
}: ListRunsContentProps) => {
  // Read route params and build projectId
  const params = useParams<ProjectDomainParams>()
  const organization = useOrg()

  // Read query params for filters
  const { filters: statusFilters, clearFilter: clearStatusFilter } =
    useQueryFilters()
  const { searchTerm, setSearchTerm } = useSearchTerm()
  const { selectedOwners, clearFilter: clearOwnerFilter } =
    useOwnerFilter('owner')
  const {
    selectedLabels,
    toggleLabel,
    clearFilter: clearLabelFilter,
  } = useLabelFilter()
  const { dateRange, setDateRange, toParam } = useDateRangeParams()

  const pausedFilter = useListRunsPausedFilter()
  const pausedFilterApplied = pausedFilter.isApplied

  // Sync the DatePicker to "Last 7 days" when no existing date params provided
  useEffect(() => {
    if (!dateRange) {
      const now = new Date()
      setDateRange({ from: subDays(now, 7), to: now }, 'Last 7 days')
    }
  }, [dateRange, setDateRange])

  const projectId = useMemo(
    () =>
      params.domain && params.project && organization
        ? create(ProjectIdentifierSchema, {
            domain: params.domain,
            name: params.project,
            organization,
          })
        : undefined,
    [params.domain, params.project, organization],
  )

  // Build filters from query params
  const queryParamFilters = useMemo(() => {
    const list: Filter[] = []

    // Search term filter. "search" is a synthetic field the run service resolves
    // to `run_name OR task_name`; it is not an actions column, so the request
    // needs a backend that accepts it (flyte runs service with SplitSearchFilters).
    if (searchTerm) {
      list.push(
        getFilter({
          function: Filter_Function.CONTAINS_CASE_INSENSITIVE,
          field: 'search',
          values: [searchTerm],
        }),
      )
    }

    // Status filter
    if (statusFilters.status && statusFilters.status.length > 0) {
      const statusValues = statusFilters.status.map((s) =>
        ActionPhase[s as keyof typeof ActionPhase].toString(),
      )
      list.push(
        getFilter({
          function:
            statusValues.length > 1
              ? Filter_Function.VALUE_IN
              : Filter_Function.EQUAL,
          field: 'phase',
          values: statusValues,
        }),
      )
    }

    // Owner filter
    if (selectedOwners.length > 0) {
      list.push(
        getFilter({
          function: Filter_Function.VALUE_IN,
          field: 'created_by',
          values: selectedOwners,
        }),
      )
    }

    // Label filters, selected by clicking label chips in the table
    list.push(...toLabelFilters(selectedLabels))

    // Date range filters (created_at >= from AND created_at <= to)
    if (dateRange?.from) {
      list.push(
        getFilter({
          function: Filter_Function.GREATER_THAN_OR_EQUAL,
          field: 'created_at',
          values: [dateRange.from.toISOString()],
        }),
      )
    }
    // Only add "to" filter if it's NOT "now" - when toParam is "now", we want
    // live updates to show new runs, so we shouldn't cap the created_at filter
    if (dateRange?.to && toParam !== 'now') {
      list.push(
        getFilter({
          function: Filter_Function.LESS_THAN_OR_EQUAL,
          field: 'created_at',
          values: [dateRange.to.toISOString()],
        }),
      )
    }

    return list
  }, [
    searchTerm,
    statusFilters.status,
    selectedOwners,
    selectedLabels,
    dateRange?.from,
    dateRange?.to,
    toParam,
  ])

  // Check if any filters are active
  const hasActiveFilters = useMemo(() => {
    return (
      (statusFilters.status && statusFilters.status.length > 0) ||
      !!searchTerm ||
      selectedOwners.length > 0 ||
      selectedLabels.length > 0 ||
      pausedFilterApplied
    )
  }, [
    statusFilters.status,
    searchTerm,
    selectedOwners.length,
    selectedLabels.length,
    pausedFilterApplied,
  ])

  // Clear all filters
  const clearAllFilters = useCallback(() => {
    clearStatusFilter()
    setSearchTerm(null)
    clearOwnerFilter()
    clearLabelFilter()
    pausedFilter.clear()
  }, [
    clearStatusFilter,
    setSearchTerm,
    clearOwnerFilter,
    clearLabelFilter,
    pausedFilter,
  ])

  // Merge query param filters with additional filters
  const allFilters = useMemo(
    () => [...queryParamFilters, ...additionalFilters],
    [queryParamFilters, additionalFilters],
  )

  // Create a key that changes when filters, projectId, or view type change to force remount
  // This ensures the component unmounts/remounts when dependencies change
  // Using a hash of the dependencies prevents unnecessary remounts when references change but values don't
  const viewKey = useMemo(() => {
    const projectKey = projectId
      ? `${projectId.organization}-${projectId.domain}-${projectId.name}`
      : 'no-project'
    // Stringify filters to create a stable key that only changes when filter values change
    const filtersKey = JSON.stringify(
      allFilters.map((f) => ({
        function: f.function,
        field: f.field,
        values: f.values,
      })),
    )
    return `table-${projectKey}-${filtersKey}-${pausedFilterApplied ? 'paused' : 'all'}`
  }, [projectId, allFilters, pausedFilterApplied])

  return (
    <>
      <div
        className={clsx('flex h-full min-h-0 flex-grow flex-col', className)}
      >
        <div className="flex items-center justify-between gap-2 px-10 pb-6">
          <div className="flex flex-col gap-1">
            {datePickerPopover}
            <div className="flex flex-wrap items-center gap-2">
              <StatusFilter />

              <PausedOnlyFilter
                isActive={pausedFilterApplied}
                onToggle={pausedFilter.toggle}
              />

              <LabelFilterPills
                labels={selectedLabels}
                onRemove={toggleLabel}
              />

              {/* Clear all filters button */}
              {hasActiveFilters && (
                <ClearAllFiltersButton onClick={clearAllFilters} />
              )}
            </div>
          </div>
        </div>

        {showPausedBanner && (
          <PausedRunsBanner
            projectId={projectId}
            isApplied={pausedFilterApplied}
            onApply={pausedFilter.apply}
            onClear={pausedFilter.clear}
          />
        )}

        <ListRunsTableView
          key={viewKey}
          projectId={projectId}
          filters={allFilters}
          columns={listTableColumns}
          noRowsMessage={noRowsMessage}
          enabled={true}
          hideLastRowBorder={hideLastRowBorder}
          pausedActionsOnly={pausedFilterApplied}
        />
      </div>
    </>
  )
}
