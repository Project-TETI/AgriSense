'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  HISTORY_APPEND_SKELETON_ROWS,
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
import { listHistory, parseHistoryDemo } from '@/services/history';
import { HistoryControls } from '@/components/riwayat/HistoryControls';
import { HistoryList } from '@/components/riwayat/HistoryList';
import { HistorySkeleton } from '@/components/riwayat/HistorySkeleton';
import { HistoryEmpty, HistoryError, HistoryNoResults } from '@/components/riwayat/HistoryNotice';
import type { HistoryPage } from '@/types/inspection';

type Phase = 'loading' | 'appending' | 'ready' | 'error';

export function HistoryView() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const status = parseHistoryStatus(searchParams.get('status'));
  const sort = parseHistorySort(searchParams.get('urut'));
  const shown = parseHistoryShown(searchParams.get('tampil'));
  const demo = parseHistoryDemo(searchParams.get('demo'));

  const [page, setPage] = useState<HistoryPage | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [focusId, setFocusId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  /** Dipakai untuk membedakan muat awal dari penambahan baris, tanpa ikut memicu efek. */
  const pageRef = useRef<HistoryPage | null>(null);
  const listKeyRef = useRef<string | null>(null);
  const appendFromRef = useRef<number | null>(null);

  useEffect(() => {
    const listKey = `${status}|${sort}|${demo ?? ''}|${reloadKey}`;
    const isAppend = listKeyRef.current === listKey && pageRef.current !== null;
    listKeyRef.current = listKey;

    if (!isAppend) {
      pageRef.current = null;
      setPage(null);
      setFocusId(null);
      appendFromRef.current = null;
    }
    setPhase(isAppend ? 'appending' : 'loading');

    let active = true;
    listHistory({ status, sort, limit: shown, offset: 0, demo })
      .then((next) => {
        if (!active) return;
        pageRef.current = next;
        setPage(next);
        setPhase('ready');
        const from = appendFromRef.current;
        appendFromRef.current = null;
        setFocusId(from === null ? null : (next.items[from]?.id ?? null));
      })
      .catch(() => {
        if (!active) return;
        appendFromRef.current = null;
        setPhase('error');
      });

    return () => {
      active = false;
    };
  }, [status, sort, shown, demo, reloadKey]);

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
    appendFromRef.current = pageRef.current?.items.length ?? null;
    updateParams({ tampil: String(shown + HISTORY_PAGE_SIZE) });
  }, [shown, updateParams]);

  if (phase === 'error') return <HistoryError onRetry={() => setReloadKey((key) => key + 1)} />;
  if (page === null) return <HistorySkeleton />;
  if (page.total === 0 && status === historyDefaults.status) return <HistoryEmpty />;

  const isAppending = phase === 'appending';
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
            pendingRows={isAppending ? HISTORY_APPEND_SKELETON_ROWS : 0}
          />

          <div className="flex flex-col items-center gap-2">
            {hasMore ? (
              <button
                type="button"
                onClick={onShowMore}
                disabled={isAppending}
                className="btn-secondary h-control w-full max-w-xs px-6 text-base disabled:opacity-60"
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
