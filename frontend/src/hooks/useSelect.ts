'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useOnClickOutside } from './useOnClickOutside';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

/** Penempatan daftar: di bawah pemicu, atau dibalik ke atas bila ruang kurang. */
export type SelectPlacement = 'bottom' | 'top';

export interface SelectListboxPosition {
  left: number;
  width: number;
  maxHeight: number;
  /** Diisi saat placement 'bottom'. */
  top?: number;
  /** Diisi saat placement 'top' supaya daftar tumbuh ke atas tanpa perlu tahu tingginya. */
  bottom?: number;
  placement: SelectPlacement;
}

/**
 * Konstanta tata letak daftar (piksel layout, bukan token desain): jarak aman ke
 * tepi layar, celah ke pemicu, tinggi maksimum, dan ruang minimum sebelum dibalik.
 */
const VIEWPORT_GUTTER = 8;
const TRIGGER_GAP = 4;
const MAX_LIST_HEIGHT = 320;
const MIN_LIST_HEIGHT = 144;
/** Jeda sebelum buffer ketik-untuk-lompat direset. */
const TYPEAHEAD_RESET_MS = 500;

function measure(trigger: HTMLElement): SelectListboxPosition {
  const rect = trigger.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  const spaceBelow = viewportHeight - rect.bottom - TRIGGER_GAP - VIEWPORT_GUTTER;
  const spaceAbove = rect.top - TRIGGER_GAP - VIEWPORT_GUTTER;
  const placement: SelectPlacement =
    spaceBelow < MIN_LIST_HEIGHT && spaceAbove > spaceBelow ? 'top' : 'bottom';

  const available = placement === 'bottom' ? spaceBelow : spaceAbove;
  const maxHeight = Math.max(Math.min(available, MAX_LIST_HEIGHT), MIN_LIST_HEIGHT);

  const maxWidth = Math.max(viewportWidth - VIEWPORT_GUTTER * 2, 0);
  const width = Math.min(rect.width, maxWidth);
  const left = Math.min(Math.max(rect.left, VIEWPORT_GUTTER), Math.max(viewportWidth - width - VIEWPORT_GUTTER, VIEWPORT_GUTTER));

  return placement === 'bottom'
    ? { left, width, maxHeight, top: rect.bottom + TRIGGER_GAP, placement }
    : { left, width, maxHeight, bottom: viewportHeight - rect.top + TRIGGER_GAP, placement };
}

interface UseSelectParams {
  options: ReadonlyArray<SelectOption>;
  value: string | null;
  onChange: (value: string) => void;
  disabled?: boolean;
  /** Awalan id untuk opsi, dipakai aria-activedescendant. */
  baseId: string;
}

export interface UseSelectResult {
  open: boolean;
  activeIndex: number;
  activeOptionId: string | undefined;
  selectedOption: SelectOption | undefined;
  position: SelectListboxPosition | null;
  rootRef: React.RefObject<HTMLDivElement>;
  triggerRef: React.RefObject<HTMLButtonElement>;
  listRef: React.RefObject<HTMLDivElement>;
  optionId: (index: number) => string;
  registerOption: (index: number) => (node: HTMLDivElement | null) => void;
  toggle: () => void;
  selectIndex: (index: number) => void;
  onTriggerKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => void;
  setActiveIndex: (index: number) => void;
}

/** Keadaan dan perilaku dropdown pilihan: buka/tutup, indeks aktif, keyboard, klik luar, ketik-untuk-lompat. */
export function useSelect({
  options,
  value,
  onChange,
  disabled = false,
  baseId,
}: UseSelectParams): UseSelectResult {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [position, setPosition] = useState<SelectListboxPosition | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const optionNodes = useRef(new Map<number, HTMLDivElement>());
  const typeahead = useRef({ buffer: '', at: 0 });

  const selectedIndex = useMemo(
    () => options.findIndex((option) => option.value === value),
    [options, value],
  );
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  const optionId = useCallback((index: number) => `${baseId}-option-${index}`, [baseId]);

  const registerOption = useCallback(
    (index: number) => (node: HTMLDivElement | null) => {
      if (node) optionNodes.current.set(index, node);
      else optionNodes.current.delete(index);
    },
    [],
  );

  const firstEnabledIndex = useCallback(
    (from: number, step: number) => {
      for (let index = from; index >= 0 && index < options.length; index += step) {
        if (!options[index]?.disabled) return index;
      }
      return -1;
    },
    [options],
  );

  const close = useCallback(() => {
    setOpen(false);
    setActiveIndex(-1);
    setPosition(null);
  }, []);

  const openList = useCallback(
    (preferredIndex?: number) => {
      if (disabled || options.length === 0) return;
      const trigger = triggerRef.current;
      if (trigger) setPosition(measure(trigger));
      const start =
        preferredIndex !== undefined && !options[preferredIndex]?.disabled
          ? preferredIndex
          : selectedIndex >= 0 && !options[selectedIndex]?.disabled
            ? selectedIndex
            : firstEnabledIndex(0, 1);
      setActiveIndex(start);
      setOpen(true);
    },
    [disabled, firstEnabledIndex, options, selectedIndex],
  );

  const toggle = useCallback(() => {
    if (open) close();
    else openList();
  }, [close, open, openList]);

  const selectIndex = useCallback(
    (index: number) => {
      const option = options[index];
      if (!option || option.disabled) return;
      if (option.value !== value) onChange(option.value);
      close();
      triggerRef.current?.focus();
    },
    [close, onChange, options, value],
  );

  const moveActive = useCallback(
    (step: number) => {
      const from = activeIndex < 0 ? (step > 0 ? 0 : options.length - 1) : activeIndex + step;
      const next = firstEnabledIndex(Math.min(Math.max(from, 0), options.length - 1), step);
      if (next >= 0) setActiveIndex(next);
    },
    [activeIndex, firstEnabledIndex, options.length],
  );

  const jumpToTyped = useCallback(
    (char: string, isOpen: boolean) => {
      const now = Date.now();
      const buffer =
        now - typeahead.current.at > TYPEAHEAD_RESET_MS ? char : typeahead.current.buffer + char;
      typeahead.current = { buffer, at: now };

      const needle = buffer.toLowerCase();
      const match = options.findIndex(
        (option) => !option.disabled && option.label.toLowerCase().startsWith(needle),
      );
      if (match < 0) return;
      if (isOpen) setActiveIndex(match);
      else openList(match);
    },
    [openList, options],
  );

  const onTriggerKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (disabled) return;

      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault();
          if (open) moveActive(1);
          else openList();
          return;
        case 'ArrowUp':
          event.preventDefault();
          if (open) moveActive(-1);
          else openList();
          return;
        case 'Home':
          if (!open) return;
          event.preventDefault();
          setActiveIndex(firstEnabledIndex(0, 1));
          return;
        case 'End':
          if (!open) return;
          event.preventDefault();
          setActiveIndex(firstEnabledIndex(options.length - 1, -1));
          return;
        case 'Enter':
        case ' ':
          event.preventDefault();
          if (open) selectIndex(activeIndex);
          else openList();
          return;
        case 'Escape':
          if (!open) return;
          event.preventDefault();
          event.stopPropagation();
          close();
          triggerRef.current?.focus();
          return;
        case 'Tab':
          if (open) close();
          return;
        default:
          if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
            event.preventDefault();
            jumpToTyped(event.key, open);
          }
      }
    },
    [
      activeIndex,
      close,
      disabled,
      firstEnabledIndex,
      jumpToTyped,
      moveActive,
      open,
      openList,
      options.length,
      selectIndex,
    ],
  );

  useOnClickOutside(rootRef, close, open);

  /** Tutup bila pemicu keluar dari layar/dialog ditutup; ukur ulang saat layar bergeser. */
  useEffect(() => {
    if (!open) return;

    function remeasure() {
      const trigger = triggerRef.current;
      if (trigger) setPosition(measure(trigger));
    }

    window.addEventListener('resize', remeasure);
    window.addEventListener('scroll', remeasure, true);
    return () => {
      window.removeEventListener('resize', remeasure);
      window.removeEventListener('scroll', remeasure, true);
    };
  }, [open]);

  /** Jaga opsi aktif tetap terlihat di dalam satu kontainer scroll. */
  useEffect(() => {
    if (!open || activeIndex < 0) return;
    optionNodes.current.get(activeIndex)?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  /** Daftar yang menyusut (mis. opsi dimuat ulang) tidak boleh menyisakan indeks aktif di luar batas. */
  useEffect(() => {
    if (open && activeIndex >= options.length) setActiveIndex(firstEnabledIndex(0, 1));
  }, [activeIndex, firstEnabledIndex, open, options.length]);

  return {
    open,
    activeIndex,
    activeOptionId: open && activeIndex >= 0 ? optionId(activeIndex) : undefined,
    selectedOption,
    position,
    rootRef,
    triggerRef,
    listRef,
    optionId,
    registerOption,
    toggle,
    selectIndex,
    onTriggerKeyDown,
    setActiveIndex,
  };
}
