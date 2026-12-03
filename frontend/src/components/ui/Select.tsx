'use client';

import { useId, type ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { useSelect, type SelectOption } from '@/hooks/useSelect';
import { copy } from '@/lib/copy/id';

export type { SelectOption };

interface SelectProps {
  options: ReadonlyArray<SelectOption>;
  value: string | null;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Label aksesibilitas; pakai salah satu bila tidak ada <label> yang bisa dirujuk. */
  ariaLabel?: string;
  /** Id elemen <label> yang sudah ada. */
  ariaLabelledBy?: string;
  disabled?: boolean;
  invalid?: boolean;
  /** Radius pemicu: 'item' seperti input teks, 'pill' untuk baris chip. */
  shape?: 'item' | 'pill';
  /** Ikon di kiri nilai, mis. ikon saring/urutkan. */
  leadingIcon?: ReactNode;
  /** Tampilan nilai terpilih di pemicu; default memakai label opsi. */
  renderValue?: (option: SelectOption) => ReactNode;
  className?: string;
}

const shapeClass = {
  item: 'rounded-item',
  pill: 'rounded-pill',
} as const;

/**
 * Dropdown pilihan sesuai pola WAI-ARIA select-only combobox.
 *
 * Daftar memakai position: fixed dan tetap menjadi anak DOM komponen (tanpa portal
 * ke body) supaya tidak terpotong oleh kontainer scroll dan tetap berada di
 * top-layer saat dipakai di dalam <dialog>.
 */
export function Select({
  options,
  value,
  onChange,
  placeholder = copy.ui.select.placeholder,
  ariaLabel,
  ariaLabelledBy,
  disabled = false,
  invalid = false,
  shape = 'item',
  leadingIcon,
  renderValue,
  className,
}: SelectProps) {
  const baseId = useId();
  const listId = `${baseId}-listbox`;
  const {
    open,
    activeIndex,
    activeOptionId,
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
  } = useSelect({ options, value, onChange, disabled, baseId });

  const isEmpty = options.length === 0;

  return (
    <div ref={rootRef} className={`relative ${className ?? 'w-full'}`}>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={activeOptionId}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-invalid={invalid || undefined}
        disabled={disabled || isEmpty}
        onClick={toggle}
        onKeyDown={onTriggerKeyDown}
        className={`glass-2 flex h-control w-full items-center gap-2 px-4 text-left text-base text-ink disabled:opacity-75 ${
          shapeClass[shape]
        } ${invalid ? 'border-status-danger-line' : ''}`}
      >
        {leadingIcon}
        <span className={`min-w-0 flex-1 truncate ${selectedOption ? '' : 'text-ink-muted/70'}`}>
          {selectedOption
            ? (renderValue?.(selectedOption) ?? selectedOption.label)
            : placeholder}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`h-5 w-5 shrink-0 text-ink-muted transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && position ? (
        <div
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          tabIndex={-1}
          style={{
            position: 'fixed',
            left: position.left,
            top: position.top,
            bottom: position.bottom,
            width: position.width,
            maxHeight: position.maxHeight,
          }}
          className="glass-1 z-50 overflow-y-auto overscroll-contain rounded-item p-1 shadow-2"
        >
          {options.map((option, index) => {
            const isSelected = option.value === value;
            const isActive = index === activeIndex;
            return (
              <div
                key={option.value}
                ref={registerOption(index)}
                id={optionId(index)}
                role="option"
                aria-selected={isSelected}
                aria-disabled={option.disabled || undefined}
                onMouseEnter={() => {
                  if (!option.disabled) setActiveIndex(index);
                }}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectIndex(index)}
                className={`flex min-h-touch cursor-pointer items-center gap-2 rounded-item px-3 text-base ${
                  option.disabled
                    ? 'cursor-not-allowed text-ink-muted/70'
                    : isActive
                      ? 'bg-brand-100 text-ink'
                      : 'text-ink'
                } ${isSelected ? 'font-semibold' : ''}`}
              >
                <span className="min-w-0 flex-1 break-words">{option.label}</span>
                {isSelected ? (
                  <Check aria-hidden="true" className="h-5 w-5 shrink-0 text-brand-700" />
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
