const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8097').replace(/\/+$/, '');

export function buildFileUrl(fileId?: string | null): string | null {
  if (!fileId) {
    return null;
  }

  return `${apiBaseUrl}/api/files/${fileId}`;
}
