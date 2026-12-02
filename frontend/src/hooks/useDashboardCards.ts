'use client';

import { useCallback, useEffect, useState } from 'react';
import { getDiseaseGuides, getFieldCondition } from '@/services/dashboard';
import type { DiseaseGuide, FieldCondition } from '@/types/inspection';

export const DISEASE_GUIDE_LIMIT = 3;

export type CardLoadState = 'loading' | 'ready' | 'error';

export interface CardResource<T> {
  state: CardLoadState;
  data: T | null;
  retry: () => void;
}

/**
 * Kartu pelengkap Beranda memuat datanya sendiri, jadi satu kegagalan hanya
 * mengubah kartu itu dan tidak menjatuhkan seluruh halaman.
 */
function useCardResource<T>(load: () => Promise<T>): CardResource<T> {
  const [data, setData] = useState<T | null>(null);
  const [state, setState] = useState<CardLoadState>('loading');
  const [retryKey, setRetryKey] = useState(0);
  const retry = useCallback(() => setRetryKey((key) => key + 1), []);

  useEffect(() => {
    let active = true;
    setState('loading');

    load()
      .then((value) => {
        if (!active) return;
        setData(value);
        setState('ready');
      })
      .catch(() => {
        if (!active) return;
        setState('error');
      });

    return () => {
      active = false;
    };
  }, [load, retryKey]);

  return { state, data, retry };
}

function loadFieldCondition(): Promise<FieldCondition> {
  return getFieldCondition();
}

function loadDiseaseGuides(): Promise<DiseaseGuide[]> {
  return getDiseaseGuides(DISEASE_GUIDE_LIMIT);
}

export function useFieldCondition(): CardResource<FieldCondition> {
  return useCardResource(loadFieldCondition);
}

export function useDiseaseGuides(): CardResource<DiseaseGuide[]> {
  return useCardResource(loadDiseaseGuides);
}
