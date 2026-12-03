'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  HISTORY_PAGE_SIZE,
  historyDefaults,
  parseHistorySort,
  parseHistoryStatus,
  parseHistoryShown,
  type HistoryFilterValue,
  type HistorySortValue,
} from '@/config/history';
import { copy, fillCopy } from '@/lib/copy/id';
import { formatNumber } from '@/lib/format';
import { requestErrorKind, type RequestErrorKind } from '@/lib/request-error';
import { listHistory, pageHistory } from '@/services/history';
import { HistoryControls } from '@/components/riwayat/HistoryControls';
import { HistoryList } from '@/components/riwayat/HistoryList';
import { HistorySkeleton } from '@/components/riwayat/HistorySkeleton';
import {
  HistoryEmpty,
  HistoryError,
  HistoryNoResults,
  HistoryNotFound,
  HistoryUnauthorized,
} from '@/components/riwayat/HistoryNotice';
import type { HistoryItem } from '@/types/inspection';

export function HistoryView() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const status = parseHistoryStatus(searchParams.get('status'));
  const sort = parseHistorySort(searchParams.get('urut'));
  const shown = parseHistoryShown(searchParams.get('tampil'));

  const [items, setItems] = useState<HistoryItem[] | null>(null);
  const [errorKind, setErrorKind] = useState<RequestErrorKind | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const appendFromRef = useRef<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setItems(null);
    setFocusId(null);
    appendFromRef.current = null;
    setErrorKind(null);

    listHistory(controller.signal)
      .then((next) => {
        if (!active) return;
        setItems(next);
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) return;
        appendFromRef.current = null;
        setErrorKind(requestErrorKind(error));
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey]);

  const page = useMemo(
    () =>
      items === null
        ? null
        : pageHistory(items, { status, sort, limit: shown, offset: 0 }),
    [items, status, sort, shown],
  );

  useEffect(() => {
    if (page === null || appendFromRef.current === null) return;
    setFocusId(page.items[appendFromRef.current]?.id ?? null);
    appendFromRef.current = null;
  }, [page]);

  const updateParams = useCallback(
    (changes: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(changes)) {
        if (value === null) params.delete(key);
        else params.set(key, value);
      }
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const onStatusChange = useCallback(
    (next: HistoryFilterValue) => {
      updateParams({ status: next === historyDefaults.status ? null : next, tampil: null });
    },
    [updateParams],
  );

  const onSortChange = useCallback(
    (next: HistorySortValue) => {
      updateParams({ urut: next === historyDefaults.sort ? null : next, tampil: null });
    },
    [updateParams],
  );

  const onShowMore = useCallback(() => {
    appendFromRef.current = page?.items.length ?? null;
    updateParams({ tampil: String(shown + HISTORY_PAGE_SIZE) });
  }, [page, shown, updateParams]);

  if (errorKind === 'unauthorized') return <HistoryUnauthorized />;
  if (errorKind === 'notFound') return <HistoryNotFound />;
  if (errorKind !== null) return <HistoryError onRetry={() => setReloadKey((key) => key + 1)} />;
  if (page === null) return <HistorySkeleton />;
  if (page.total === 0 && status === historyDefaults.status) return <HistoryEmpty />;

  const hasMore = page.items.length < page.total;
  const shownLabel = fillCopy(copy.riwayat.shown, {
    shown: formatNumber(page.items.length),
    total: formatNumber(page.total),
  });

  return (
    <div className="space-y-5">
      <HistoryControls
        status={status}
        sort={sort}
        counts={page.counts}
        onStatusChange={onStatusChange}
        onSortChange={onSortChange}
      />

      {page.items.length === 0 ? (
        <HistoryNoResults onReset={() => onStatusChange(historyDefaults.status)} />
      ) : (
        <>
          <HistoryList
            items={page.items}
            sort={sort}
            focusId={focusId}
          />

          <div className="flex flex-col items-center gap-2">
            {hasMore ? (
              <button
                type="button"
                onClick={onShowMore}
                className="btn-secondary h-control w-full max-w-xs px-6 text-base"
              >
                {copy.riwayat.more}
              </button>
            ) : null}
            <p aria-live="polite" className="text-sm text-ink-muted">
              {shownLabel}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
