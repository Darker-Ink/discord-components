import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { componentButtonStyles } from '@discord-mana/messages';
import { useBuilderNode, type ButtonNode } from '../core';
import { useHistoryKeys } from './BuilderTextField';
import { useBuilderContext } from './useBuilderContext';
import { useBuilderUIStore } from './uiStore';
import styles from './ButtonLabelEditor.module.css';

const COPIED_STYLES = [
  'fontFamily',
  'fontSize',
  'fontWeight',
  'fontStyle',
  'letterSpacing',
  'lineHeight',
  'color',
  'textTransform',
  'fontFeatureSettings',
] as const;

/** What an empty label shows while its button is selected. */
export const BUTTON_LABEL_PLACEHOLDER = 'Label';

export interface OverlayTextEditorProps {
  /** The node frame the text is drawn in: the editor is positioned in it, and Enter goes back to it. */
  frameId: string;
  /** The node whose `field` is edited: the frame's own node, or a part of it (a collapsible's item). */
  uid: string;
  field: string;
  value: string;
  /** Finds the rendered text, inside the frame, to lay the editor over. */
  findTarget: (frame: HTMLElement) => HTMLElement | null;
  placeholder: string;
  'aria-label': string;
  /** What an emptied field is set to (`undefined` removes it). */
  emptyValue?: string;
  /** Focus the editor when it appears (not while the keyboard is in use or another text has focus). */
  autoFocus?: boolean;
}

/**
 * Edits a rendered text in place where the text itself can't be editable (inside a `<button>`, which can't hold
 * an editable text in every browser): lays an editable copy exactly over the real text. The real one keeps
 * rendering (and resizing) from the saved value underneath, and the text you type is the one you see.
 */
export const OverlayTextEditor = ({
  frameId,
  uid,
  field,
  value,
  findTarget,
  placeholder,
  'aria-label': ariaLabel,
  emptyValue,
  autoFocus = false,
}: OverlayTextEditorProps) => {
  const ui = useBuilderUIStore();
  const { actions } = useBuilderContext();
  const ref = useRef<HTMLSpanElement>(null);
  const [box, setBox] = useState<CSSProperties | null>(null);
  const [editing, setEditing] = useState(false);
  const historyKeys = useHistoryKeys();

  const findText = useCallback(() => {
    const frame = ui.frames.get(frameId);
    return frame != null ? findTarget(frame) : null;
  }, [findTarget, frameId, ui]);

  const measure = useCallback(() => {
    const frame = ui.frames.get(frameId);
    const target = findText();
    if (frame == null || target == null) {
      setBox(null);
      return;
    }
    const frameRect = frame.getBoundingClientRect();
    const rect = target.getBoundingClientRect();
    const computed = getComputedStyle(target);
    const next: Record<string, string | number> = {
      left: rect.left - frameRect.left,
      top: rect.top - frameRect.top,
      height: rect.height,
    };
    for (const key of COPIED_STYLES) next[key] = computed[key];
    setBox((previous) =>
      previous != null && Object.entries(next).every(([key, value]) => previous[key as keyof CSSProperties] === value)
        ? previous
        : (next as CSSProperties),
    );
  }, [findText, frameId, ui]);

  useLayoutEffect(() => {
    // Measuring the text after each render is what keeps the copy aligned with it.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    measure();
  });

  useLayoutEffect(() => {
    const frame = ui.frames.get(frameId);
    if (frame == null) return;
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [measure, ui, frameId]);

  // The real text hides while its copy is being edited (or stands in for an empty one), so only one text shows.
  useLayoutEffect(() => {
    const target = findText();
    if (target == null || (!editing && value !== '')) return;
    target.style.visibility = 'hidden';
    return () => {
      target.style.visibility = '';
    };
  });

  useLayoutEffect(() => {
    const element = ref.current;
    if (element != null && !editing && element.textContent !== value) element.textContent = value;
  }, [editing, value, box]);

  // Selecting a button with the pointer (or creating one) goes straight to its label; from the keyboard, Enter
  // does (the node's own Enter handling focuses its first text).
  const focusedRef = useRef(false);
  useEffect(() => {
    const element = ref.current;
    if (!autoFocus || box == null || focusedRef.current || element == null) return;
    focusedRef.current = true;
    if (ui.modality === 'keyboard' || document.activeElement === element) return;
    if (document.activeElement instanceof HTMLElement && document.activeElement.isContentEditable) return;
    element.focus({ preventScroll: true });
    const selection = window.getSelection();
    selection?.selectAllChildren(element);
    selection?.collapseToEnd();
  }, [autoFocus, box, ui]);

  if (box == null) return null;
  return (
    <span
      ref={ref}
      className={styles.label}
      data-editing={editing || undefined}
      data-placeholder={placeholder}
      data-builder-field={field}
      data-builder-nodrag
      role="textbox"
      aria-label={ariaLabel}
      tabIndex={0}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      spellCheck
      style={box}
      onFocus={() => setEditing(true)}
      onBlur={() => {
        setEditing(false);
        actions.checkpoint();
      }}
      onInput={(event) => {
        const text = (event.currentTarget.textContent ?? '').replace(/\n/g, ' ');
        actions.update(uid, { [field]: text === '' ? emptyValue : text }, { coalesce: `${uid}:${field}` });
      }}
      onKeyDown={(event) => {
        if (historyKeys(event)) return;
        event.stopPropagation();
        if (event.key === 'Enter' || event.key === 'Escape') {
          event.preventDefault();
          event.currentTarget.blur();
          ui.frames.get(frameId)?.focus();
        }
      }}
      onPaste={(event) => {
        event.preventDefault();
        document.execCommand('insertText', false, event.clipboardData.getData('text/plain').replace(/\r?\n/g, ' '));
      }}
    />
  );
};

OverlayTextEditor.displayName = 'OverlayTextEditor';

const findButtonLabel = (frame: HTMLElement) => frame.querySelector<HTMLElement>(`.${componentButtonStyles.label}`);

/** Edits a selected button's label in place (see `OverlayTextEditor`). */
export const ButtonLabelEditor = ({ uid }: { uid: string }) => {
  const node = useBuilderNode<ButtonNode>(uid);
  if (node == null || node.style === 6) return null;
  return (
    <OverlayTextEditor
      frameId={uid}
      uid={uid}
      field="label"
      value={'label' in node ? (node.label ?? '') : ''}
      findTarget={findButtonLabel}
      placeholder={BUTTON_LABEL_PLACEHOLDER}
      aria-label="Button label"
      autoFocus
    />
  );
};

ButtonLabelEditor.displayName = 'ButtonLabelEditor';
