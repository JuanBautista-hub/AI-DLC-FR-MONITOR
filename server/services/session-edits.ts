import { randomUUID } from 'node:crypto';

export function sessionEdits(context = () => '') {
  let project = '';
  let token = '';
  const histories = new Map<string, Map<string, number>>();
  function current() {
    const id = context();
    if (!histories.has(id)) histories.set(id, new Map());
    return histories.get(id)!;
  }
  return {
    start(root: string) {
      if (root !== project) histories.clear();
      project = root;
      token = randomUUID();
      return token;
    },
    accepts(root: string, key: unknown) {
      return !!token && root === project && key === token;
    },
    record(path: string, time = Date.now()) {
      const files = current();
      files.delete(path);
      files.set(path, time);
    },
    refresh(modified: (name: string) => number | null) {
      const files = current();
      for (const name of files.keys()) {
        const time = modified(name);
        if (time === null) files.delete(name);
        else files.set(name, time);
      }
    },
    list(root: string) {
      return root === project
        ? Array.from(current(), ([path, editedAt]) => ({ path, editedAt }))
            .reverse()
            .sort((a, b) => b.editedAt - a.editedAt)
        : [];
    },
    reset() {
      histories.clear();
      token = '';
    },
  };
}
export function editContext() {
  const { spaceDir, activeIntentName } = require('./aidlc');
  return JSON.stringify([spaceDir().space, activeIntentName()]);
}
export const edits = sessionEdits(editContext);
