import path from "path";
import fs from "fs";

export const UPLOADS_DIR = path.join(process.cwd(), "uploads");
export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
export const ALLOWED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png"];

export function ensureUploadsDir(entity: string, id: string): string {
  const dir = path.join(UPLOADS_DIR, entity, id);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

export function sanitizePath(relativePath: string): string | null {
  const normalized = path.normalize(relativePath).replace(/^(\.\.(\/|\\|$))+/, "");
  if (normalized.startsWith("..") || path.isAbsolute(normalized)) return null;
  return normalized;
}

export function resolveUploadPath(relativePath: string): string | null {
  const sanitized = sanitizePath(relativePath);
  if (!sanitized) return null;
  const fullPath = path.resolve(UPLOADS_DIR, sanitized);
  const uploadsResolved = path.resolve(UPLOADS_DIR);
  if (
    !fullPath.startsWith(uploadsResolved + path.sep) ||
    fullPath === uploadsResolved
  )
    return null;
  return fullPath;
}

export function isAllowedExtension(filename: string): boolean {
  const ext = path.extname(filename).toLowerCase();
  return ALLOWED_EXTENSIONS.includes(ext);
}
