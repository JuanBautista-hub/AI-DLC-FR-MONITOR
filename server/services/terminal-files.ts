'use strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { intentFileLocation } from './intent-location';

function fail(status: number, message: string): never {
  throw Object.assign(new Error(message), { status });
}
const deny = () => fail(403, 'Acceso denegado: archivo o ruta restringidos.');
const conflict = () => fail(409, 'El archivo cambió en disco.');
const mediaTypes = new Map(
  Object.entries({
    '.pdf': 'application/pdf',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.avif': 'image/avif',
    '.bmp': 'image/bmp',
    '.ico': 'image/x-icon',
    '.svg': 'image/svg+xml',
  }),
);
const maxPreviewBytes = 16 * 1024 * 1024;
const excluded =
  /^(?:\.|node_modules$|audit$|memory\.md$|aidlc-state\.md$|credentials\.json$|secrets\.|id_rsa|.*\.(?:pem|key)$|(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$))/i;

export function terminalFiles(project: string, limit: number) {
  const root = fs.realpathSync.native(project);
  function resolve(relative: string, allowNew = false) {
    if (typeof relative !== 'string' || !relative || relative.length > 4096) return deny();
    const parts = relative.split(/[\\/]/);
    for (const part of parts) {
      if (
        !part ||
        excluded.test(part) ||
        /[:\0]|[. ]$/.test(part) ||
        (process.platform === 'win32' && part.includes('~'))
      )
        return deny();
    }
    let file = root;
    for (const [index, part] of parts.entries()) {
      file = path.join(file, part);
      const stat = fs.lstatSync(file, { throwIfNoEntry: false });
      if (!stat) {
        if (allowNew && index === parts.length - 1) return file;
        return fail(404, 'No se encontró el archivo.');
      }
      if (
        stat.isSymbolicLink() ||
        (index < parts.length - 1 ? !stat.isDirectory() : !stat.isFile() || stat.nlink !== 1)
      )
        return deny();
    }
    return file;
  }
  function read(relative: string) {
    const file = resolve(relative);
    const fd = fs.openSync(file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
    try {
      const st = fs.fstatSync(fd);
      if (!st.isFile() || st.size > limit || st.nlink !== 1 || path.relative(file, fs.realpathSync.native(file)))
        return deny();
      const bytes = fs.readFileSync(fd);
      const content = bytes.toString('utf8');
      if (bytes.length > limit || bytes.includes(0) || !Buffer.from(content).equals(bytes)) return deny();
      const version = createHash('sha256').update(`${root}:${st.ino}:${st.mtimeMs}:`).update(bytes).digest('hex');
      const location = intentFileLocation(relative, root);
      return location ? { path: relative, content, version, location } : { path: relative, content, version };
    } finally {
      fs.closeSync(fd);
    }
  }
  function preview(relative: string) {
    const file = resolve(relative);
    const mime = mediaTypes.get(path.extname(file).toLowerCase());
    if (!mime) return fail(415, 'Este formato no admite vista previa binaria.');
    const fd = fs.openSync(file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
    try {
      const stat = fs.fstatSync(fd);
      if (!stat.isFile() || stat.nlink !== 1 || path.relative(file, fs.realpathSync.native(file))) return deny();
      if (stat.size > maxPreviewBytes) return fail(413, 'La vista previa admite archivos de hasta 16 MiB.');
      const buffer = Buffer.alloc(stat.size + 1);
      let count = 0;
      while (count < buffer.length) {
        const bytesRead = fs.readSync(fd, buffer, count, buffer.length - count, null);
        if (!bytesRead) break;
        count += bytesRead;
      }
      if (count !== stat.size) return conflict();
      const bytes = buffer.subarray(0, count);
      if (mime === 'application/pdf' && !bytes.subarray(0, 5).equals(Buffer.from('%PDF-')))
        return fail(415, 'El archivo no contiene un PDF válido.');
      return { bytes, mime };
    } finally {
      fs.closeSync(fd);
    }
  }
  function write(source: string, content: string, version: string | null, copy?: string) {
    if (typeof content !== 'string' || content.includes('\0') || Buffer.byteLength(content) > limit)
      return fail(400, 'Contenido inválido o demasiado grande.');
    // Una copia puede recuperar un borrador aunque haya desaparecido su carpeta.
    let original: string;
    try {
      original = resolve(source);
      read(source);
    } catch (error) {
      if (copy === undefined || error.status !== 404) throw error;
      original = path.resolve(root, source.replaceAll('\\', '/'));
    }
    const target = copy === undefined ? source : copy;
    const file = resolve(target, copy !== undefined);
    if (copy !== undefined && file.toLowerCase() === original.toLowerCase()) return deny();
    const current = fs.lstatSync(file, { throwIfNoEntry: false });
    if (current && read(target).version !== version) return conflict();
    if (!current && (copy === undefined || version !== null)) return conflict();
    const tmp = path.join(path.dirname(file), `.${randomUUID()}.viewer-tmp`);
    const fd = fs.openSync(tmp, 'wx', current ? current.mode & 0o777 : 0o600);
    try {
      try {
        fs.writeFileSync(fd, content);
      } finally {
        fs.closeSync(fd);
      }
      if (resolve(target, !current) !== file) return deny();
      if (current) {
        if (read(target).version !== version) return conflict();
        fs.renameSync(tmp, file);
      } else {
        // La creación exclusiva evita reemplazar un destino aparecido durante la copia.
        try {
          fs.linkSync(tmp, file);
        } catch (e) {
          if (e.code === 'EEXIST') return conflict();
          throw e;
        }
      }
    } finally {
      fs.rmSync(tmp, { force: true });
    }
    return read(target);
  }
  return { read, write, preview, modified: (name: string) => fs.lstatSync(resolve(name)).mtimeMs };
}
