/** Resuelve un enlace relativo sin permitir rutas fuera del proyecto. */
export function resolveMarkdownReference(
  documentPath: string,
  target: string,
  options: { projectRoot?: string; documentRoot?: string; documentOnly?: boolean } = {},
): { path: string; anchor: string } | null {
  const hash = target.indexOf('#');
  const rawPath = hash < 0 ? target : target.slice(0, hash);
  try {
    const anchor = hash < 0 ? '' : decodeURIComponent(target.slice(hash + 1));
    if (!rawPath) return anchor ? { path: documentPath, anchor } : null;
    if (rawPath.includes('?')) return null;
    let relative = decodeURIComponent(rawPath).replace(/\\/g, '/');
    const root = options.projectRoot?.replace(/\\/g, '/').replace(/\/+$/, '');
    if (/^[a-z]:\//i.test(relative)) {
      if (!root || !relative.toLowerCase().startsWith(root.toLowerCase() + '/')) return null;
      relative = '/' + relative.slice(root.length + 1);
    }
    if (relative.startsWith('//') || /[:\p{Cc}]/u.test(relative)) return null;
    if (/^\/?aidlc\//i.test(relative)) {
      relative =
        '/' +
        (options.documentOnly ? '' : `${options.documentRoot || 'aidlc'}/`) +
        relative.replace(/^\/?aidlc\//i, '');
    } else if (/^spaces\//i.test(relative)) {
      relative = '/' + (options.documentOnly ? '' : `${options.documentRoot || 'aidlc'}/`) + relative;
    }
    const segments = relative.startsWith('/') ? [] : documentPath.replace(/\\/g, '/').split('/').slice(0, -1);
    for (const segment of relative.split('/')) {
      if (!segment || segment === '.') continue;
      if (segment === '..') {
        if (!segments.length) return null;
        segments.pop();
      } else segments.push(segment);
    }
    return segments.length ? { path: segments.join('/'), anchor } : null;
  } catch {
    return null;
  }
}

export function markdownReferenceFromClick(event: MouseEvent): string | null {
  const href = event.target instanceof Element ? event.target.closest('a')?.getAttribute('href') : null;
  if (!href?.startsWith('#archivo:')) return null;
  event.preventDefault();
  try {
    return decodeURIComponent(href.slice('#archivo:'.length));
  } catch {
    return null;
  }
}
