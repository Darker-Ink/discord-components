import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
  type RefObject,
} from 'react';
import clsx from 'clsx';
import {
  AccessibilityPreferencesContext,
  Clickable,
  ListNavigatorContainer,
  ListNavigatorProvider,
  ListOrientation,
  Modal,
  Text,
  openModal,
  scrollbarStyles,
  useListNavigator,
} from '@discord-mana/components';
import { CHAT_INPUT_UPLOAD_FILE } from '@discord-mana/icons/artwork';
import { ApplicationCommandOptionType, type ApplicationCommandOption } from '../../core/applicationCommands';
import type { ApplicationCommandStore } from '../../core/applicationCommandStore';
import { formatFileTypes, getAllowedExtensions, matchesExtensions } from '../../core/uploads';
import { ChannelAttachmentUpload, UploadItem } from './ChannelAttachmentUpload';
import styles from './ChannelAttachmentArea.module.css';
import optionStyles from './CommandOptionUpload.module.css';

// The row above the chat input that holds the files to send. While a command is picked it holds a tile per
// attachment option in the command's line: a drop zone that opens the file picker, then the picked file.

const NO_OPTIONS: ApplicationCommandOption[] = [];
const resolved = () => Promise.resolve();

const showInvalidFileTypeAlert = (types: string | null) =>
  openModal(({ onClose, transitionState }) => (
    <Modal
      transitionState={transitionState}
      onClose={onClose}
      size="sm"
      title="Invalid file type"
      subtitle={`File must be ${types}.`}
      actions={[{ text: 'Okay', variant: 'primary', onClick: () => void onClose() }]}
    />
  ));

/** The browser's file input, invisible over its container; clicking it opens the file picker. */
const FileInput = ({
  inputRef,
  onChange,
  extensions,
  className,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  extensions: string[];
  className: string;
}) => (
  <input
    style={{
      position: 'absolute',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      opacity: 0,
      cursor: 'pointer',
      fontSize: 0,
    }}
    className={className}
    type="file"
    tabIndex={-1}
    onMouseDown={(event) => {
      event.currentTarget.value = '';
    }}
    onChange={onChange}
    multiple={false}
    accept={extensions.map((extension) => `.${extension}`).join(',')}
    aria-hidden
    ref={inputRef}
  />
);

FileInput.displayName = 'FileInput';

/** An attachment option's tile: drop a file on it or click it to pick one; once picked, the file's preview. */
const CommandOptionUpload = ({
  store,
  option,
}: {
  store: ApplicationCommandStore;
  option: ApplicationCommandOption;
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRef = useRef<HTMLLIElement>(null);
  const [dragging, setDragging] = useState(false);
  const upload = store.getUpload(option.name);
  const fileTypes = option.type === ApplicationCommandOptionType.ATTACHMENT ? option.fileTypes : undefined;
  const extensions = useMemo(() => getAllowedExtensions(fileTypes), [fileTypes]);
  const typesText = useMemo(() => formatFileTypes(fileTypes), [fileTypes]);
  const setFile = useCallback(
    (file: File) => {
      if (extensions.length > 0 && !matchesExtensions(extensions, [file.name])) {
        showInvalidFileTypeAlert(typesText);
        return;
      }
      store.setUpload(option.name, file);
    },
    [extensions, option.name, store, typesText],
  );

  useEffect(() => {
    const item = itemRef.current;
    if (upload != null || item == null) return;
    const onDragOver = () => setDragging(true);
    const onDragLeave = () => setDragging(false);
    const onDrop = (event: DragEvent) => {
      setDragging(false);
      const file = event.dataTransfer?.files[0];
      if (file != null) setFile(file);
    };
    item.addEventListener('dragover', onDragOver, false);
    item.addEventListener('dragleave', onDragLeave, false);
    item.addEventListener('drop', onDrop, false);
    return () => {
      item.removeEventListener('dragover', onDragOver, false);
      item.removeEventListener('dragleave', onDragLeave, false);
      item.removeEventListener('drop', onDrop, false);
    };
  }, [upload, setFile]);

  if (upload != null)
    return (
      <ChannelAttachmentUpload
        upload={upload}
        onRemove={() => store.removeUpload(option.name)}
        onClearAll={() => store.clearUploads()}
        label={
          <>
            <Text tag="span" variant="body-md/normal">
              {option.displayName}:{' '}
            </Text>
            <Text tag="span" variant="body-md/normal" color="text-brand">
              {upload.filename}
            </Text>
          </>
        }
      />
    );
  return (
    <UploadItem
      id={option.name}
      onRemove={() => store.removeUpload(option.name)}
      onClearAll={() => store.clearUploads()}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          inputRef.current?.click();
        }
      }}
      className={clsx(optionStyles.emptyOption, { [optionStyles.emptyOptionActive]: dragging })}
      ref={itemRef}
    >
      <span className={clsx(optionStyles.optionName, { [optionStyles.optionNameActive]: dragging })}>
        {option.displayName}
      </span>
      <Clickable className={optionStyles.clickContainer} onClick={() => inputRef.current?.click()}>
        <div className={optionStyles.commandOptionContainer}>
          <img src={CHAT_INPUT_UPLOAD_FILE} className={optionStyles.optionIcon} alt="" />
          <Text className={optionStyles.optionHelp} variant="body-sm/normal">
            {typesText != null
              ? `Drag and drop or click to upload ${typesText} file`
              : 'Drag and drop or click to upload file'}
          </Text>
          <FileInput
            inputRef={inputRef}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              if (file != null) {
                setFile(file);
                event.currentTarget.value = '';
              }
            }}
            extensions={extensions}
            className={optionStyles.fileInput}
          />
        </div>
      </Clickable>
    </UploadItem>
  );
};

CommandOptionUpload.displayName = 'CommandOptionUpload';

export interface ChannelAttachmentAreaProps {
  store: ApplicationCommandStore;
}

/** The files to send above the input: for the picked command, a tile per attachment option it has a pill for. */
export const ChannelAttachmentArea = ({ store }: ChannelAttachmentAreaProps) => {
  useSyncExternalStore(store.subscribe, store.getVersion);
  const { keyboardModeEnabled } = useContext(AccessibilityPreferencesContext);
  const navigator = useListNavigator({
    id: 'attachments',
    isEnabled: keyboardModeEnabled,
    orientation: ListOrientation.HORIZONTAL,
    scrollToStart: resolved,
    scrollToEnd: resolved,
  });
  const command = store.getActiveCommand();
  const optionStates = store.getOptionStates();
  const commandOptions = command?.options ?? NO_OPTIONS;
  const uploadOptions = useMemo(
    () =>
      commandOptions.filter(
        (option) => option.type === ApplicationCommandOptionType.ATTACHMENT && optionStates[option.name]?.hasValue,
      ),
    [commandOptions, optionStates],
  );

  // An option taken out of the command's line drops its file.
  const previousOptionsRef = useRef<ApplicationCommandOption[]>([]);
  useEffect(() => {
    if (command == null) return;
    for (const option of previousOptionsRef.current)
      if (!uploadOptions.some((entry) => entry.name === option.name)) store.removeUpload(option.name);
    previousOptionsRef.current = uploadOptions;
  }, [command, store, uploadOptions]);

  if (command == null || uploadOptions.length === 0) return null;
  return (
    <ListNavigatorProvider navigator={navigator}>
      <ListNavigatorContainer>
        {({ ref, ...props }) => (
          <ul
            ref={ref as RefObject<HTMLUListElement | null>}
            {...props}
            className={clsx(styles.channelAttachmentArea, scrollbarStyles.scrollbarGhost)}
          >
            {uploadOptions.map((option) => (
              <CommandOptionUpload key={option.name} store={store} option={option} />
            ))}
          </ul>
        )}
      </ListNavigatorContainer>
    </ListNavigatorProvider>
  );
};

ChannelAttachmentArea.displayName = 'ChannelAttachmentArea';
