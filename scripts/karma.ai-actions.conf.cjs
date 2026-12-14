// Perfil local de U6: conserva los umbrales y el runner global.
module.exports = (config) => {
  require('../karma.conf.cjs')(config);
  config.set({
    basePath: '..',
    customLaunchers: {
      ChromeHeadless1024: {
        base: 'ChromeHeadless',
        flags: ['--window-size=1024,768', '--hide-scrollbars'],
      },
    },
    browsers: ['ChromeHeadless1024'],
    client: { jasmine: { timeoutInterval: 15000 }, clearContext: false },
  });
};
