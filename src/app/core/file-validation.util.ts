export function isAllowedFileType(file: File, allowedTypes: string[]): boolean {
  return allowedTypes.includes(file.type);
}

export function exceedsMaxSize(file: File, maxSizeBytes: number): boolean {
  return file.size > maxSizeBytes;
}
