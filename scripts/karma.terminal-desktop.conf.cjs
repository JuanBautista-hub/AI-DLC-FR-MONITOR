// Perfil local para comprobar desplazamiento y geometría en viewport de escritorio (FR9).
module.exports = (config) => {
  require('../karma.conf.cjs')(config);
  config.set({
    basePath: '..',
    customLaunchers: {
      ChromeHeadlessDesktop: {
        base: 'ChromeHeadless',
        flags: ['--window-size=1440,900'],
      },
    },
    browsers: ['ChromeHeadlessDesktop'],
    client: { jasmine: { timeoutInterval: 15000 }, clearContext: false },
  });
};
