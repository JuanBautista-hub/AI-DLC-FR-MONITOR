const TYPES = new Map<string, string>([
  ['md', 'Markdown'],
  ['mdx', 'MDX'],
  ['txt', 'Texto'],
  ['ts', 'TypeScript'],
  ['tsx', 'TSX'],
  ['js', 'JavaScript'],
  ['mjs', 'JavaScript'],
  ['cjs', 'JavaScript'],
  ['jsx', 'JSX'],
  ['json', 'JSON'],
  ['jsonc', 'JSONC'],
  ['css', 'CSS'],
  ['scss', 'SCSS'],
  ['less', 'Less'],
  ['html', 'HTML'],
  ['htm', 'HTML'],
  ['xml', 'XML'],
  ['yml', 'YAML'],
  ['yaml', 'YAML'],
  ['csv', 'CSV'],
  ['tsv', 'TSV'],
  ['toml', 'TOML'],
  ['ini', 'INI'],
  ['sql', 'SQL'],
  ['py', 'Python'],
  ['sh', 'Shell'],
  ['ps1', 'PowerShell'],
  ['svg', 'SVG'],
  ['pdf', 'PDF'],
  ['png', 'PNG'],
  ['jpg', 'JPEG'],
  ['jpeg', 'JPEG'],
  ['gif', 'GIF'],
  ['webp', 'WebP'],
  ['avif', 'AVIF'],
  ['bmp', 'BMP'],
  ['ico', 'ICO'],
  ['markdown', 'Markdown'],
  ['java', 'Java'],
  ['cs', 'C#'],
  ['go', 'Go'],
  ['rs', 'Rust'],
  ['rb', 'Ruby'],
  ['php', 'PHP'],
  ['c', 'C'],
  ['h', 'C'],
  ['cpp', 'C++'],
  ['cc', 'C++'],
  ['hpp', 'C++'],
  ['swift', 'Swift'],
  ['kt', 'Kotlin'],
  ['kts', 'Kotlin'],
  ['vue', 'Vue'],
  ['svelte', 'Svelte'],
  ['bash', 'Shell'],
]);

const PROFILES = new Map<string, 'json' | 'slash' | 'hash' | 'markup' | 'sql'>([
  ['JSON', 'json'],
  ['JSONC', 'slash'],
  ...(
    [
      'TypeScript',
      'TSX',
      'JavaScript',
      'JSX',
      'CSS',
      'SCSS',
      'Less',
      'Java',
      'C#',
      'C',
      'C++',
      'Go',
      'Rust',
      'PHP',
      'Kotlin',
      'Swift',
    ] as const
  ).map((name) => [name, 'slash'] as const),
  ...(['Python', 'Shell', 'PowerShell', 'Ruby', 'YAML', 'TOML', 'Dockerfile', 'Makefile'] as const).map(
    (name) => [name, 'hash'] as const,
  ),
  ...(['HTML', 'XML', 'SVG', 'Vue', 'Svelte'] as const).map((name) => [name, 'markup'] as const),
  ['SQL', 'sql'],
]);

export function sourceProfile(path: string) {
  return PROFILES.get(fileTypeLabel(path));
}

const IMAGE_TYPES = new Set(['PNG', 'JPEG', 'GIF', 'WebP', 'AVIF', 'BMP', 'ICO', 'SVG']);

export function mediaKind(path: string): 'pdf' | 'image' | 'html' | null {
  const type = fileTypeLabel(path);
  return type === 'PDF' ? 'pdf' : type === 'HTML' ? 'html' : IMAGE_TYPES.has(type) ? 'image' : null;
}

/** Etiqueta inferida por nombre o extensión, sin leer el contenido del archivo. */
export function fileTypeLabel(path: string): string {
  const name = (path.split(/[\\/]/).at(-1) || '').toLowerCase();
  if (name === 'dockerfile' || name.startsWith('dockerfile.')) return 'Dockerfile';
  if (name === 'makefile') return 'Makefile';
  const extension = /\.([a-z0-9]{1,12})$/.exec(name)?.[1];
  if (!extension || name === `.${extension}`) return 'Sin extensión';
  return TYPES.get(extension) ?? extension.toUpperCase();
}
