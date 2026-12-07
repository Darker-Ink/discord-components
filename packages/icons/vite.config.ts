import { defineLibraryConfig } from '../../build/vite-library.ts';

export default defineLibraryConfig(import.meta.dirname, {
  entries: { 'artwork/index': 'artwork/index.ts', 'lottie/index': 'lottie/index.ts' },
  keepAssetUrls: true,
});
