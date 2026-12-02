import React, { useState, useEffect, useRef } from 'react';
import { Check, X } from 'lucide-react';

type TextTag = 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div';

interface EditableTextProps {
  id?: string;
  value: string;
  onSave: (nextValue: string) => void;
  isEditMode: boolean;
  multiline?: boolean;
  as?: TextTag;
  className?: string;
  inputClassName?: string;
  placeholder?: string;
  ariaLabel?: string;
  allowEmpty?: boolean;
}

export const EditableText: React.FC<EditableTextProps> = ({
  id,
  value,
  onSave,
  isEditMode,
  multiline = false,
  as: Tag = 'span',
  className = '',
  inputClassName = '',
  placeholder = 'Click to edit text',
  ariaLabel,
  allowEmpty = false,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (!isEditMode && isEditing) {
      setIsEditing(false);
      setDraft(value);
    }
  }, [isEditMode, isEditing, value]);

  useEffect(() => {
    if (!isEditing) return;
    const el = multiline ? textareaRef.current : inputRef.current;
    if (el) {
      el.focus();
      const len = el.value.length;
      try {
        el.setSelectionRange(len, len);
      } catch {
        // ignore selection range errors on unsupported types
      }
    }
  }, [isEditing, multiline]);

  if (!isEditMode) {
    return (
      <Tag id={id} className={className}>
        {value}
      </Tag>
    );
  }

  const handleStartEdit = (e: React.MouseEvent | React.KeyboardEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDraft(value);
    setIsEditing(true);
  };

  const handleCommit = (e?: React.SyntheticEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const next = draft.trim();
    if (!allowEmpty && !next) {
      setDraft(value);
      setIsEditing(false);
      return;
    }
    onSave(next);
    setIsEditing(false);
  };

  const handleCancel = (e?: React.SyntheticEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setDraft(value);
    setIsEditing(false);
  };

  if (isEditing) {
    const isInlineBlock = Tag === 'span';
    const Wrapper: 'span' | 'div' = isInlineBlock ? 'span' : 'div';
    const computedRows = Math.min(8, Math.max(2, Math.ceil((draft.length || 40) / 52)));

    return (
      <Wrapper
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        className={`${
          isInlineBlock ? 'inline-flex flex-wrap items-center gap-1.5 align-middle' : 'block w-full space-y-1.5'
        } font-sans`}
      >
        {multiline ? (
          <textarea
            ref={textareaRef}
            rows={computedRows}
            value={draft}
            aria-label={ariaLabel || placeholder}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Escape') {
                handleCancel(e);
              } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                handleCommit(e);
              }
            }}
            placeholder={placeholder}
            className={`w-full px-2.5 py-1.5 bg-white border border-stone-900 text-stone-900 text-sm leading-relaxed focus:outline-hidden shadow-xs resize-y ${inputClassName}`}
          />
        ) : (
          <input
            ref={inputRef}
            type="text"
            value={draft}
            aria-label={ariaLabel || placeholder}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Escape') {
                handleCancel(e);
              } else if (e.key === 'Enter') {
                handleCommit(e);
              }
            }}
            placeholder={placeholder}
            className={`${
              isInlineBlock ? 'min-w-[160px] max-w-full' : 'w-full'
            } px-2.5 py-1 bg-white border border-stone-900 text-stone-900 text-sm focus:outline-hidden shadow-xs ${inputClassName}`}
          />
        )}

        <span className="inline-flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleCommit}
            data-inline-save="true"
            className="inline-flex items-center gap-1 px-2.5 py-1 bg-stone-900 hover:bg-stone-800 text-white text-[11px] font-medium tracking-normal normal-case cursor-pointer"
          >
            <Check className="w-3 h-3" />
            <span>Save</span>
          </button>
          <button
            type="button"
            onClick={handleCancel}
            data-inline-cancel="true"
            className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-stone-300 hover:border-stone-900 text-stone-700 text-[11px] font-medium tracking-normal normal-case cursor-pointer"
          >
            <X className="w-3 h-3" />
            <span>Cancel</span>
          </button>
        </span>
      </Wrapper>
    );
  }

  return (
    <Tag
      id={id}
      onClick={handleStartEdit}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          handleStartEdit(e);
        }
      }}
      role="button"
      tabIndex={0}
      title="Click to edit text"
      data-editable="true"
      className={`${className} cursor-text outline-1 outline-dashed outline-stone-300/80 hover:outline-amber-600 hover:bg-amber-50/60 transition-colors`}
    >
      {value || placeholder}
    </Tag>
  );
};
