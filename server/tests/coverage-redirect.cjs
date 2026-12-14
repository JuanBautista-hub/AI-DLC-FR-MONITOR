'use strict';
// Redirige los imports de las pruebas desde la salida compilada (`dist/server`)
// hacia las fuentes TypeScript (`server/`), para medir cobertura de la fuente.
const Module = require('node:module');
const path = require('node:path');

const srcRoot = path.join(__dirname, '..'); // server/
const distPrefix = '../../dist/server/';
const original = Module._resolveFilename;

Module._resolveFilename = function (id, parent, ...rest) {
  if (typeof id === 'string' && id.startsWith(distPrefix)) {
    id = path.join(srcRoot, id.slice(distPrefix.length));
  }
  return original.call(this, id, parent, ...rest);
};
