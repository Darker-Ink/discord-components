// A file picked for a command's attachment option, as the client's upload record keeps it: its name, what kind of
// file it is (for the preview) and whether it's a spoiler.

export type FileClassification =
  | 'photoshop'
  | 'webcode'
  | 'image'
  | 'video'
  | 'acrobat'
  | 'ae'
  | 'sketch'
  | 'ai'
  | 'archive'
  | 'code'
  | 'document'
  | 'spreadsheet'
  | 'audio'
  | 'unknown';

const RULES: { reType?: RegExp; reName?: RegExp; klass: FileClassification }[] = [
  { reType: /^image\/vnd.adobe.photoshop/, klass: 'photoshop' },
  { reType: /^image\/svg\+xml/, klass: 'webcode' },
  { reType: /^image\//, klass: 'image' },
  { reType: /^video\//, klass: 'video' },
  { reName: /\.pdf$/, klass: 'acrobat' },
  { reName: /\.ae/, klass: 'ae' },
  { reName: /\.sketch$/, klass: 'sketch' },
  { reName: /\.ai$/, klass: 'ai' },
  { reName: /\.(?:rar|zip|7z|tar|tar\.gz)$/, klass: 'archive' },
  {
    reName:
      /\.(?:c\+\+|cpp|cc|c|h|hpp|mm|m|json|js|ts|rb|rake|py|asm|fs|pyc|dtd|cgi|bat|rss|java|graphml|idb|lua|o|gml|prl|sls|conf|cmake|make|sln|vbe|cxx|wbf|vbs|r|wml|php|bash|applescript|fcgi|yaml|ex|exs|sh|ml|actionscript)$/,
    klass: 'code',
  },
  { reName: /\.(?:txt|rtf|doc|docx|md|pages|ppt|pptx|pptm|key|log)$/, klass: 'document' },
  { reName: /\.(?:xls|xlsx|numbers|csv)$/, klass: 'spreadsheet' },
  { reName: /\.(?:html|xhtml|htm|xml|xsd|css|styl)$/, klass: 'webcode' },
  { reName: /\.(?:mp3|ogg|opus|wav|aiff|flac)$/, klass: 'audio' },
];

/** What kind of file this is, by its MIME type or else its extension (the client's file classification). */
export const classifyFile = (name: string | null | undefined, type: string | null | undefined): FileClassification => {
  const lower = name?.toLowerCase() ?? '';
  const rule = RULES.find((entry) =>
    entry.reType != null && type != null
      ? entry.reType.test(type)
      : entry.reName != null && lower !== '' && entry.reName.test(lower),
  );
  return rule?.klass ?? 'unknown';
};

export interface CommandOptionUpload {
  /** The option's name. */
  id: string;
  file: File;
  filename: string;
  classification: FileClassification;
  isImage: boolean;
  isVideo: boolean;
  spoiler: boolean;
  description: string | null;
}

export const createCommandOptionUpload = (optionName: string, file: File): CommandOptionUpload => {
  const classification = classifyFile(file.name, file.type);
  return {
    id: optionName,
    file,
    filename: file.name,
    classification,
    isImage: classification === 'image',
    isVideo: classification === 'video',
    spoiler: false,
    description: null,
  };
};

const IMAGE_EXTENSIONS = ['png', 'gif', 'jpg', 'jpeg', 'jfif', 'webp', 'avif'];
const VIDEO_EXTENSIONS = ['mp4', 'mov', 'qt', 'webm'];
const AUDIO_EXTENSIONS = ['mp3', 'm4a', 'wav', 'ogg', 'opus', 'flac'];

/** The extensions an attachment option takes (none means any file). */
export const getAllowedExtensions = (fileTypes: string[] | undefined) => {
  if (fileTypes == null || fileTypes.length === 0) return [];
  const extensions = fileTypes.filter((type) => type.startsWith('.')).map((type) => type.slice(1));
  if (fileTypes.includes('image')) extensions.push(...IMAGE_EXTENSIONS);
  if (fileTypes.includes('video')) extensions.push(...VIDEO_EXTENSIONS);
  if (fileTypes.includes('audio')) extensions.push(...AUDIO_EXTENSIONS);
  return extensions;
};

/** The file types as a phrase: "image or video", "image, .pdf, or .txt". */
export const formatFileTypes = (fileTypes: string[] | undefined, locale = 'en-US') => {
  if (fileTypes == null || fileTypes.length === 0) return null;
  const parts: string[] = [];
  if (fileTypes.includes('image')) parts.push('image');
  if (fileTypes.includes('video')) parts.push('video');
  if (fileTypes.includes('audio')) parts.push('audio');
  parts.push(...fileTypes.filter((type) => type.startsWith('.')).sort());
  return parts.length === 0 ? null : new Intl.ListFormat(locale, { type: 'disjunction' }).format(parts);
};

/** Whether every name ends in one of the extensions (always, when there are none). */
export const matchesExtensions = (extensions: string[], filenames: string[]) =>
  extensions.length === 0 ||
  filenames.every((name) => extensions.some((extension) => name.toLowerCase().endsWith(`.${extension}`)));
