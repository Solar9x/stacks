const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);
if (!config.resolver.sourceExts.includes('mjs')) config.resolver.sourceExts.push('mjs');

// The package exports only custom conditions. Point Metro at the production build.
const chartFile = path.join(__dirname, 'node_modules', 'lightweight-charts', 'dist', 'lightweight-charts.production.mjs');
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'lightweight-charts') return { type: 'sourceFile', filePath: chartFile };
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
