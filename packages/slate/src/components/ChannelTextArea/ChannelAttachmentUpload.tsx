import {
  Children,
  cloneElement,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import clsx from 'clsx';
import {
  AccessibilityPreferencesContext,
  Clickable,
  FocusRing,
  Text,
  Tooltip,
  useListItem,
} from '@discord-mana/components';
import { TrashIcon } from '@discord-mana/icons';
import { FILE_ICONS } from '@discord-mana/icons/artwork';
import {
  ObscuredContent,
  ObscuredContentRevealContext,
  ObscuredContentTypes,
  openMediaViewer,
} from '@discord-mana/messages';
import type { CommandOptionUpload } from '../../core/uploads';
import styles from './ChannelAttachmentUpload.module.css';
import itemStyles from './UploadItem.module.css';
import actionBarStyles from './UploadActionBar.module.css';
import actionButtonStyles from './UploadActionButton.module.css';

// A file waiting to be sent above the chat input: its preview (the image or video itself, or the icon of its file
// type), its name and a bar of actions over its corner.

export const UploadItemSizes = { SMALL: 0, MEDIUM: 1, XXSMALL: 2, XSMALL: 3 } as const;
export type UploadItemSize = (typeof UploadItemSizes)[keyof typeof UploadItemSizes];

const stopPropagation = (event: MouseEvent) => event.stopPropagation();

export interface UploadItemProps {
  /** The upload's id (for a command option, the option's name). */
  id: string;
  className?: string;
  children?: ReactNode;
  /** The buttons over the item's corner. */
  actions?: ReactNode;
  /** `D` and Backspace in keyboard mode. */
  onRemove?: () => void;
  /** Ctrl+Backspace in keyboard mode. */
  onClearAll?: () => void;
  /** `E` in keyboard mode. */
  onEdit?: (event: KeyboardEvent<HTMLLIElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLLIElement>) => void;
  size?: UploadItemSize;
  ref?: Ref<HTMLLIElement>;
}

/** One item of the attachment area: a list item the arrow keys move between. */
export const UploadItem = ({
  id,
  className,
  children,
  actions,
  onRemove,
  onClearAll,
  onEdit,
  onKeyDown,
  size = UploadItemSizes.MEDIUM,
  ref,
}: UploadItemProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { keyboardModeEnabled } = useContext(AccessibilityPreferencesContext);
  const { onFocus, ...listItemProps } = useListItem(id);
  const handleFocus = useCallback(
    (event: FocusEvent<HTMLLIElement>) => {
      if (event.target === event.currentTarget || event.currentTarget.contains(document.activeElement)) onFocus();
    },
    [onFocus],
  );
  const small = size === UploadItemSizes.SMALL;
  return (
    <FocusRing>
      <li
        {...listItemProps}
        onFocus={handleFocus}
        onClick={(event) => {
          // A click from the keyboard (Enter on the item) presses its first button.
          if (event.detail === 0 && containerRef.current != null)
            containerRef.current.querySelector<HTMLElement>('[role="button"], button')?.click();
        }}
        onKeyDown={(event) => {
          if (!keyboardModeEnabled) return;
          switch (event.key) {
            case 'd':
            case 'D':
              event.preventDefault();
              onRemove?.();
              return;
            case 'e':
            case 'E':
              if (onEdit != null) {
                event.preventDefault();
                onEdit(event);
              }
              return;
            case 'Backspace':
              event.preventDefault();
              if (event.ctrlKey) onClearAll?.();
              else onRemove?.();
              return;
          }
          onKeyDown?.(event);
        }}
        className={clsx(itemStyles.upload, className)}
        ref={ref}
      >
        <div className={itemStyles.uploadContainer} ref={containerRef}>
          {children}
          {actions != null ? (
            <div className={itemStyles.actionBarContainer}>
              <div
                className={clsx(itemStyles.actionBar, { [itemStyles.smallActionBar]: small })}
                onContextMenu={stopPropagation}
                aria-label="Upload Attachment Utilities"
              >
                <div className={clsx({ [itemStyles.miniPopover]: small }, actionBarStyles.wrapper)}>{actions}</div>
              </div>
            </div>
          ) : null}
        </div>
      </li>
    </FocusRing>
  );
};

UploadItem.displayName = 'UploadItem';

export interface UploadActionButtonProps {
  tooltip: string;
  onClick: (event: MouseEvent<HTMLElement>) => void;
  dangerous?: boolean;
  className?: string;
  'aria-label'?: string;
  children: ReactNode;
}

/** A button of the upload's action bar: an icon with its label in a tooltip. */
export const UploadActionButton = ({
  tooltip,
  onClick,
  dangerous = false,
  className,
  'aria-label': ariaLabel,
  children,
}: UploadActionButtonProps) => (
  <Tooltip text={tooltip}>
    <Clickable
      onClick={(event) => {
        event.stopPropagation();
        onClick(event);
      }}
      className={clsx(className, { [actionBarStyles.button]: true, [actionBarStyles.dangerous]: dangerous })}
      aria-label={ariaLabel ?? tooltip}
    >
      {Children.map(children, (child) =>
        isValidElement(child)
          ? cloneElement(child as ReactElement<{ className?: string }>, {
              className: clsx(
                (child as ReactElement<{ className?: string }>).props.className,
                actionButtonStyles.actionBarIcon,
              ),
            })
          : child,
      )}
    </Clickable>
  </Tooltip>
);

UploadActionButton.displayName = 'UploadActionButton';

const PREVIEW_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
  'video/quicktime',
  'video/mp4',
];

const sizeClasses = (size: UploadItemSize) => ({
  [styles.sizeXSmall]: size === UploadItemSizes.XSMALL,
  [styles.sizeXXSmall]: size === UploadItemSizes.XXSMALL,
});

const SpoilerWrapper = ({
  alt,
  spoiler,
  size,
  renderContent,
}: {
  alt: string | null;
  spoiler: boolean;
  size: UploadItemSize;
  renderContent: (hidden: boolean) => ReactNode;
}) => {
  const [revealed, setRevealed] = useState(false);
  return (
    <ObscuredContentRevealContext.Provider value={!spoiler}>
      <ObscuredContent
        type={ObscuredContentTypes.ATTACHMENT}
        onReveal={() => setRevealed(true)}
        className={clsx(styles.spoilerContainer, sizeClasses(size))}
      >
        {(hidden) => (
          <div className={styles.spoilerWrapper}>
            {renderContent(hidden)}
            <div className={styles.tags}>
              {alt != null && alt !== '' ? <span className={styles.altTag}>Alt</span> : null}
              {revealed && spoiler ? <span className={styles.altTag}>Spoiler</span> : null}
            </div>
          </div>
        )}
      </ObscuredContent>
    </ObscuredContentRevealContext.Provider>
  );
};

SpoilerWrapper.displayName = 'SpoilerWrapper';

const useObjectURL = (file: File | null | undefined, enabled = true) => {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (file == null || !enabled) return;
    const objectUrl = URL.createObjectURL(file);
    // The URL is revoked when the file changes or the preview goes away, so it's made here rather than in render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUrl(objectUrl);
    return () => {
      setUrl(undefined);
      URL.revokeObjectURL(objectUrl);
    };
  }, [file, enabled]);
  return url;
};

const ImagePreview = ({
  file,
  alt,
  spoiler,
  size,
}: {
  file: File;
  alt: string | null;
  spoiler: boolean;
  size: UploadItemSize;
}) => {
  const url = useObjectURL(file, PREVIEW_IMAGE_TYPES.includes(file.type));
  const small = size === UploadItemSizes.SMALL;
  const filename = file.name != null ? file.name : 'uploaded image';
  return (
    <div className={clsx(styles.mediaContainer, { [styles.imageSmall]: small })}>
      <Clickable
        onClick={() => {
          if (url != null) openMediaViewer({ items: [{ type: 'IMAGE', url }], shouldHideMediaOptions: true });
        }}
        className={styles.clickableMedia}
        aria-label={
          alt != null && alt !== ''
            ? `Open expanded image view for ${filename} with description ${alt}`
            : `Open expanded image view for ${filename}`
        }
        tabIndex={-1}
      >
        <SpoilerWrapper
          size={size}
          alt={alt}
          spoiler={spoiler}
          renderContent={(hidden) =>
            url == null ? (
              <></>
            ) : (
              <img
                src={url}
                className={clsx(styles.media, {
                  [styles.spoiler]: hidden,
                  [styles.imageSmall]: small,
                  ...sizeClasses(size),
                })}
                aria-hidden
                alt={alt ?? ''}
              />
            )
          }
        />
      </Clickable>
    </div>
  );
};

ImagePreview.displayName = 'ImagePreview';

const VideoPreview = ({
  file,
  alt,
  spoiler,
  size,
  onVideoLoadError,
}: {
  file: File;
  alt: string | null;
  spoiler: boolean;
  size: UploadItemSize;
  onVideoLoadError: () => void;
}) => {
  const url = useObjectURL(file);
  return (
    <div className={styles.mediaContainer}>
      <SpoilerWrapper
        size={size}
        alt={alt}
        spoiler={spoiler}
        renderContent={(hidden) => (
          <video
            src={url}
            className={clsx(styles.media, { [styles.spoiler]: hidden, ...sizeClasses(size) })}
            onError={onVideoLoadError}
            preload="metadata"
            aria-hidden
          />
        )}
      />
    </div>
  );
};

VideoPreview.displayName = 'VideoPreview';

/** The upload's preview: the image or video, or its file type's icon. */
export const UploadPreview = ({
  upload,
  size = UploadItemSizes.MEDIUM,
}: {
  upload: CommandOptionUpload;
  size?: UploadItemSize;
}) => {
  const [videoFailed, setVideoFailed] = useState(false);
  if (upload.isImage)
    return <ImagePreview file={upload.file} alt={upload.description} spoiler={upload.spoiler} size={size} />;
  if (!videoFailed && upload.isVideo)
    return (
      <VideoPreview
        file={upload.file}
        alt={upload.description}
        spoiler={upload.spoiler}
        size={size}
        onVideoLoadError={() => setVideoFailed(true)}
      />
    );
  return (
    <div
      className={clsx(styles.icon, styles[upload.classification], {
        [styles.imageSmall]: size === UploadItemSizes.SMALL,
        ...sizeClasses(size),
      })}
      style={
        {
          '--custom-upload-file-icon': `url("${FILE_ICONS[upload.classification] ?? FILE_ICONS.unknown}")`,
        } as CSSProperties
      }
    >
      <div className={styles.tags}>{upload.spoiler ? <span className={styles.altTag}>Spoiler</span> : null}</div>
    </div>
  );
};

UploadPreview.displayName = 'UploadPreview';

export interface ChannelAttachmentUploadProps {
  upload: CommandOptionUpload;
  /** Shown under the preview in place of the file's name. */
  label?: ReactNode;
  size?: UploadItemSize;
  hideFileName?: boolean;
  onRemove: () => void;
  onClearAll?: () => void;
}

/** A file waiting to be sent: its preview and name, with a button that removes it. */
export const ChannelAttachmentUpload = ({
  upload,
  label,
  size = UploadItemSizes.MEDIUM,
  hideFileName = false,
  onRemove,
  onClearAll,
}: ChannelAttachmentUploadProps) => {
  const small = size === UploadItemSizes.SMALL;
  return (
    <UploadItem
      actions={
        <UploadActionButton
          className={clsx({ [styles.action]: small })}
          tooltip="Remove Attachment"
          onClick={onRemove}
          dangerous
        >
          <TrashIcon size="md" color="currentColor" className={clsx({ [styles.actionBarIcon]: small })} />
        </UploadActionButton>
      }
      id={upload.id}
      onRemove={onRemove}
      onClearAll={onClearAll}
      size={size}
      className={clsx({ [styles.attachmentItemSmall]: small })}
    >
      <UploadPreview upload={upload} size={size} />
      {!hideFileName ? (
        <div className={styles.filenameContainer} aria-hidden>
          <Text className={styles.filename} variant="body-sm/normal">
            {label ?? upload.filename}
          </Text>
        </div>
      ) : null}
    </UploadItem>
  );
};

ChannelAttachmentUpload.displayName = 'ChannelAttachmentUpload';
