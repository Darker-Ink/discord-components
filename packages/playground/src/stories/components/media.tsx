import { useMemo } from 'react';
import {
  Graphic,
  LottieAnimation,
  RiveAnimation,
  RiveAssetStatus,
  useRiveAsset,
  type GraphicAspectRatio,
  type GraphicProps,
  type LottieRenderer,
  type RiveAlignment,
  type RiveFit,
} from '@discord-mana/components';
import {
  FileAttachment,
  GifTag,
  Image,
  ImageReadyState,
  LazyImage,
  MediaContextProvider,
  MediaLayoutType,
  MediaMosaicHoverButtons,
  MediaPlayer,
  MediaPlayerTypes,
  ObscuredContent,
  ObscuredContentTypes,
  ObscureReason,
  type MediaPlayerType,
  type ObscuredContentType,
} from '@discord-mana/messages';
import type { CSSProperties, ReactNode } from 'react';
import { DynamicGraphicComponent } from '../../dynamicGraphics';
import { FitWidth } from './fitWidth';
import type { StoryGroup } from '../../types';
import { noop, valueOptions } from './shared';

const ASSETS = `${window.location.origin}/messages`;
const PHOTO = { src: `${ASSETS}/attachments/photo-1.jpg`, width: 1600, height: 900 };
const GIF = { src: `${ASSETS}/attachments/animated.gif`, width: 320, height: 240 };
const VIDEO = `${ASSETS}/attachments/video-1.webm`;
const VIDEO_POSTER = `${ASSETS}/attachments/video-1-poster.jpg`;
const AUDIO = `${ASSETS}/audio.mp3`;
const MIME_TYPE = ['text', 'plain'];

const GRAPHIC_IMAGE = '/mana/expressive-modal-graphic.svg';
// The client's box-wumpus.riv (the playground serves a copy, see main.tsx).
const RIVE_ASSET =
  'https://cdn.discordapp.com/assets/content/a9d4129fe10ee310d96f95d04fbf382b9c26914a30780ebb307e908a826248f2.riv';
const VIDEO_ASSET =
  'https://cdn.discordapp.com/assets/content/06fafa729efafb6235e0ee9df9482566fa9e74b96a792a9265dca70113c71ab7.webm';

const loadLottie = () => import('../mana/assets/expressive-modal-lottie.json').then((module) => module.default);

// The media primitives read their strings and settings from the media context, like in a message.
const WithMediaContext = ({ children }: { children: ReactNode }) => (
  <MediaContextProvider isWindowFocused={false}>{children}</MediaContextProvider>
);

interface RiveStoryProps {
  artboard: string;
  fit: RiveFit;
  alignment: RiveAlignment;
  autoplay: boolean;
  withReducedMotion: 'halt' | 'short-loop' | 'play';
}

const BoxWumpusRive = (props: Partial<RiveStoryProps> & { className?: string; style?: CSSProperties }) => {
  const { status, buffer } = useRiveAsset(RIVE_ASSET);
  if (status === RiveAssetStatus.Loading) return null;
  return <RiveAnimation buffer={buffer} artboard="box-wumpus" {...props} />;
};

BoxWumpusRive.displayName = 'BoxWumpusRive';

const RiveStory = (props: RiveStoryProps) => (
  <div style={{ width: 320, height: 320 }}>
    <BoxWumpusRive {...props} style={{ width: '100%', height: '100%' }} />
  </div>
);

RiveStory.displayName = 'RiveStory';

interface GraphicStoryProps {
  type: GraphicProps['type'];
  aspectRatio: GraphicAspectRatio;
}

const GraphicStory = ({ type, aspectRatio }: GraphicStoryProps) => {
  const graphic = useMemo((): GraphicProps => {
    switch (type) {
      case 'lottie':
        return { type, lottie: loadLottie, aspectRatio };
      case 'rive':
        return { type, rive: BoxWumpusRive, aspectRatio };
      case 'video':
        return { type, src: VIDEO_ASSET, fallbackImageSrc: GRAPHIC_IMAGE, loop: true, loopAt: 2.5, aspectRatio };
      case 'dynamic':
        return { type, component: DynamicGraphicComponent.DEMO, props: { text: 'Dynamic Content' }, aspectRatio };
      default:
        return { type: 'image', src: GRAPHIC_IMAGE, aspectRatio };
    }
  }, [type, aspectRatio]);
  return (
    <div style={{ width: '100%', maxWidth: 400 }}>
      <Graphic {...graphic} />
    </div>
  );
};

GraphicStory.displayName = 'GraphicStory';

interface LottieStoryProps {
  loop: boolean;
  autoplay: boolean;
  shouldAnimate: boolean;
  renderer: LottieRenderer;
}

const LottieStory = (props: LottieStoryProps) => (
  <div style={{ width: 320 }}>
    <LottieAnimation key={props.renderer} {...props} importData={loadLottie} />
  </div>
);

LottieStory.displayName = 'LottieStory';

interface ImageStoryProps {
  readyState: ImageReadyState;
  maxWidth: number;
  maxHeight: number;
  mediaLayoutType: MediaLayoutType;
  gifTag: boolean;
  alt: string;
}

const ImageStory = ({ gifTag, maxWidth, ...props }: ImageStoryProps) => (
  <WithMediaContext>
    <FitWidth max={maxWidth}>
      {(width) => (
        <Image {...PHOTO} {...props} maxWidth={width} accessory={gifTag ? <GifTag /> : undefined} onClick={noop} />
      )}
    </FitWidth>
  </WithMediaContext>
);

ImageStory.displayName = 'ImageStory';

interface LazyImageStoryProps {
  animated: boolean;
  autoPlay: boolean;
  responsive: boolean;
  maxWidth: number;
  maxHeight: number;
}

const LazyImageStory = ({ animated, autoPlay, maxWidth, ...props }: LazyImageStoryProps) => (
  <WithMediaContext>
    <FitWidth max={maxWidth}>
      {(width) => (
        <LazyImage
          {...(animated ? GIF : PHOTO)}
          {...props}
          maxWidth={width}
          animated={animated}
          autoPlay={animated && autoPlay}
          shouldAnimate
          alt=""
          onZoom={noop}
        />
      )}
    </FitWidth>
  </WithMediaContext>
);

LazyImageStory.displayName = 'LazyImageStory';

interface ObscuredContentStoryProps {
  type: ObscuredContentType;
  reason: ObscureReason;
  obscured: boolean;
}

const ObscuredContentStory = ({ type, reason, ...props }: ObscuredContentStoryProps) => (
  <WithMediaContext>
    {type === ObscuredContentTypes.TEXT ? (
      <span style={{ color: 'var(--text-default)' }}>
        The ending is{' '}
        <ObscuredContent key={String(props.obscured)} type={type} reason={ObscureReason.SPOILER} {...props}>
          {() => 'Wumpus was the friends we made along the way'}
        </ObscuredContent>
        .
      </span>
    ) : (
      <FitWidth max={400}>
        {(width) => (
          <ObscuredContent
            key={String(props.obscured)}
            type={type}
            reason={reason}
            {...props}
            isSingleMosaicItem
            containerStyles={{ maxWidth: width, width: '100%', height: '100%', justifySelf: 'auto' }}
          >
            {(hidden) => (
              // Mosaic items blur themselves while hidden; the overlay only adds the label.
              <Image
                {...PHOTO}
                maxWidth={width}
                maxHeight={300}
                style={{ filter: hidden ? 'blur(var(--custom-message-attachment-spoiler-blur-radius))' : undefined }}
              />
            )}
          </ObscuredContent>
        )}
      </FitWidth>
    )}
  </WithMediaContext>
);

ObscuredContentStory.displayName = 'ObscuredContentStory';

interface MediaPlayerStoryProps {
  type: MediaPlayerType;
  autoMute: boolean;
  playable: boolean;
  forceExternal: boolean;
  fileName: string;
  fileSize: string;
}

const MediaPlayerStory = ({ type, forceExternal, fileName, fileSize, ...props }: MediaPlayerStoryProps) => (
  <WithMediaContext>
    <FitWidth max={400}>
      {(width) =>
        type === MediaPlayerTypes.AUDIO ? (
          <MediaPlayer
            key={type}
            {...props}
            type={type}
            src={AUDIO}
            width={width}
            height={66}
            mimeType={['audio', 'mpeg']}
            fileName={fileName}
            fileSize={fileSize}
          />
        ) : (
          <MediaPlayer
            key={type}
            {...props}
            type={type}
            forceExternal={forceExternal}
            src={VIDEO}
            poster={VIDEO_POSTER}
            width={width}
            height={Math.round((width * 9) / 16)}
            mimeType={['video', 'webm']}
          />
        )
      }
    </FitWidth>
  </WithMediaContext>
);

MediaPlayerStory.displayName = 'MediaPlayerStory';

interface FileAttachmentStoryProps {
  fileName: string;
  fileSize: number;
  hoverActions: boolean;
}

const FileAttachmentStory = ({ fileName, fileSize, hoverActions }: FileAttachmentStoryProps) => {
  const url = `${ASSETS}/attachments/${fileName}`;
  return (
    <WithMediaContext>
      <FileAttachment
        url={url}
        fileName={fileName}
        fileSize={fileSize}
        renderAdjacentContent={
          hoverActions
            ? () => (
                <MediaMosaicHoverButtons
                  mimeType={MIME_TYPE}
                  downloadURL={url}
                  showDownload
                  isVisualMediaType={false}
                />
              )
            : undefined
        }
      />
    </WithMediaContext>
  );
};

FileAttachmentStory.displayName = 'FileAttachmentStory';

const sizeControls = {
  maxWidth: { label: 'Max Width', type: 'number' as const, defaultValue: 400 },
  maxHeight: { label: 'Max Height', type: 'number' as const, defaultValue: 300 },
};

const media: StoryGroup = {
  title: 'Media',
  stories: [
    {
      name: 'Graphic',
      id: 'graphic',
      component: GraphicStory,
      controls: {
        type: {
          label: 'Type',
          type: 'select',
          defaultValue: 'image',
          options: valueOptions(['image', 'lottie', 'rive', 'video', 'dynamic']),
        },
        aspectRatio: {
          label: 'Aspect Ratio',
          type: 'select',
          defaultValue: '16/9',
          options: valueOptions(['21/9', '16/9', '6/4', '2/1', '1/1']),
        },
      },
    },
    {
      name: 'LottieAnimation',
      id: 'lottie-animation',
      component: LottieStory,
      controls: {
        loop: { label: 'Loop', type: 'boolean', defaultValue: true },
        autoplay: { label: 'Autoplay', type: 'boolean', defaultValue: true },
        shouldAnimate: { label: 'Should Animate', type: 'boolean', defaultValue: true },
        renderer: { label: 'Renderer', type: 'select', defaultValue: 'svg', options: valueOptions(['svg', 'canvas']) },
      },
    },
    {
      name: 'RiveAnimation',
      id: 'rive-animation',
      component: RiveStory,
      controls: {
        fit: {
          label: 'Fit',
          type: 'select',
          defaultValue: 'contain',
          options: valueOptions(['cover', 'contain', 'fill', 'fitWidth', 'fitHeight', 'none', 'scaleDown', 'layout']),
        },
        alignment: {
          label: 'Alignment',
          type: 'select',
          defaultValue: 'center',
          options: valueOptions([
            'center',
            'topLeft',
            'topCenter',
            'topRight',
            'centerLeft',
            'centerRight',
            'bottomLeft',
            'bottomCenter',
            'bottomRight',
          ]),
        },
        autoplay: { label: 'Autoplay', type: 'boolean', defaultValue: true },
        withReducedMotion: {
          label: 'With Reduced Motion',
          type: 'select',
          defaultValue: 'halt',
          options: valueOptions(['halt', 'short-loop', 'play']),
        },
      },
    },
    {
      name: 'Image',
      id: 'image',
      component: ImageStory,
      controls: {
        readyState: {
          label: 'Ready State',
          type: 'select',
          defaultValue: ImageReadyState.READY,
          options: valueOptions(Object.values(ImageReadyState)),
        },
        ...sizeControls,
        mediaLayoutType: {
          label: 'Layout',
          type: 'select',
          defaultValue: MediaLayoutType.STATIC,
          options: valueOptions(Object.values(MediaLayoutType)),
          hint: 'Responsive images shrink with the window below their max width.',
        },
        gifTag: { label: 'GIF Tag', type: 'boolean', defaultValue: false },
        alt: { label: 'Alt Text', type: 'text', defaultValue: 'A photo' },
      },
    },
    {
      name: 'LazyImage',
      id: 'lazy-image',
      component: LazyImageStory,
      controls: {
        animated: { label: 'Animated (GIF)', type: 'boolean', defaultValue: false },
        autoPlay: {
          label: 'Auto Play',
          type: 'boolean',
          defaultValue: false,
          isVisible: (props) => props.animated === true,
        },
        responsive: {
          label: 'Responsive',
          type: 'boolean',
          defaultValue: false,
          hint: 'Shrinks with the window below its max width.',
        },
        ...sizeControls,
      },
    },
    {
      name: 'ObscuredContent',
      id: 'obscured-content',
      component: ObscuredContentStory,
      controls: {
        type: {
          label: 'Type',
          type: 'select',
          defaultValue: ObscuredContentTypes.ATTACHMENT,
          options: valueOptions(Object.values(ObscuredContentTypes)),
        },
        // Hidden text is always a spoiler.
        reason: {
          label: 'Reason',
          type: 'select',
          defaultValue: ObscureReason.SPOILER,
          options: [
            { label: 'Spoiler', value: ObscureReason.SPOILER },
            { label: 'Explicit content', value: ObscureReason.EXPLICIT_CONTENT },
            { label: 'Possibly explicit content', value: ObscureReason.POTENTIAL_EXPLICIT_CONTENT },
            { label: 'Gore', value: ObscureReason.GORE_CONTENT },
            { label: 'Self-harm', value: ObscureReason.SELF_HARM_CONTENT },
          ],
          isVisible: (props) => props.type !== ObscuredContentTypes.TEXT,
        },
        obscured: { label: 'Obscured', type: 'boolean', defaultValue: true },
      },
    },
    {
      name: 'MediaPlayer',
      id: 'media-player',
      component: MediaPlayerStory,
      controls: {
        type: {
          label: 'Type',
          type: 'select',
          defaultValue: MediaPlayerTypes.VIDEO,
          options: valueOptions(Object.values(MediaPlayerTypes)),
        },
        autoMute: { label: 'Auto Mute', type: 'boolean', defaultValue: false },
        playable: { label: 'Playable', type: 'boolean', defaultValue: true },
        // Only videos open externally; only audio players show the file's name and size.
        forceExternal: {
          label: 'Force External',
          type: 'boolean',
          defaultValue: false,
          isVisible: (props) => props.type === MediaPlayerTypes.VIDEO,
        },
        fileName: {
          label: 'File Name',
          type: 'text',
          defaultValue: 'audio.mp3',
          isVisible: (props) => props.type === MediaPlayerTypes.AUDIO,
        },
        fileSize: {
          label: 'File Size',
          type: 'text',
          defaultValue: '16 KB',
          isVisible: (props) => props.type === MediaPlayerTypes.AUDIO,
        },
      },
    },
    {
      name: 'FileAttachment',
      id: 'file-attachment',
      component: FileAttachmentStory,
      controls: {
        fileName: { label: 'File Name', type: 'text', defaultValue: 'release-notes.txt' },
        fileSize: { label: 'File Size (bytes)', type: 'number', defaultValue: 24576 },
        hoverActions: { label: 'Hover Actions', type: 'boolean', defaultValue: true },
      },
    },
  ],
};

export default media;
