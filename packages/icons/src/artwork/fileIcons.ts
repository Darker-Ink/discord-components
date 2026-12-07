/** The client's file type icons for file attachments, by file type. */
export const FILE_ICONS: Record<string, string> = {
  acrobat: new URL('../assets/file-icons/icon-file-acrobat.svg', import.meta.url).href,
  ae: new URL('../assets/file-icons/icon-file-ae.svg', import.meta.url).href,
  ai: new URL('../assets/file-icons/icon-file-ai.svg', import.meta.url).href,
  archive: new URL('../assets/file-icons/icon-file-archive.svg', import.meta.url).href,
  audio: new URL('../assets/file-icons/icon-file-audio.svg', import.meta.url).href,
  code: new URL('../assets/file-icons/icon-file-code.svg', import.meta.url).href,
  document: new URL('../assets/file-icons/icon-file-document.svg', import.meta.url).href,
  image: new URL('../assets/file-icons/icon-file-image.svg', import.meta.url).href,
  // The client's type for Photoshop files is "photoshop", but its icon file is named "ps".
  photoshop: new URL('../assets/file-icons/icon-file-ps.svg', import.meta.url).href,
  ps: new URL('../assets/file-icons/icon-file-ps.svg', import.meta.url).href,
  sketch: new URL('../assets/file-icons/icon-file-sketch.svg', import.meta.url).href,
  spreadsheet: new URL('../assets/file-icons/icon-file-spreadsheet.svg', import.meta.url).href,
  unknown: new URL('../assets/file-icons/icon-file-unknown.svg', import.meta.url).href,
  video: new URL('../assets/file-icons/icon-file-video.svg', import.meta.url).href,
  webcode: new URL('../assets/file-icons/icon-file-webcode.svg', import.meta.url).href,
};
