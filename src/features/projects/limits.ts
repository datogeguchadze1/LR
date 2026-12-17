/** Project limits. The database enforces the same numbers (see migrations 0005). */
export const MAX_PROJECTS = 20;
export const MAX_PROJECT_BYTES = 50 * 1024 * 1024;
export const MAX_FILES = 1000;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_ZIP_BYTES = 25 * 1024 * 1024;
/** Uncompressed / compressed ratio above which an archive is treated as a ZIP bomb. */
export const MAX_COMPRESSION_RATIO = 100;
