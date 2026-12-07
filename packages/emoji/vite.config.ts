import { defineLibraryConfig } from '../../build/vite-library.ts';

// The sprite sheets stay files of emoji-sprites that the app's bundler emits, instead of data URLs in the JS.
export default defineLibraryConfig(import.meta.dirname, { keepDependencyUrls: true });
