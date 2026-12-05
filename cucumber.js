'use strict';
// Configuración del runner BDD (Cucumber.js + Gherkin).
// Los step definitions son TypeScript y se cargan con el hook de tsx.
module.exports = {
  default: {
    require: ['features/steps/**/*.ts'],
    requireModule: ['tsx/cjs'],
    format: ['progress'],
    publish: false,
  },
};
