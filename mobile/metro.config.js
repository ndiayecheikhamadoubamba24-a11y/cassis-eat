const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);
// Le paquet de types partagés vit hors du dossier mobile
config.watchFolders = [path.resolve(__dirname, '../shared')];
config.resolver.extraNodeModules = { '@cassis/shared': path.resolve(__dirname, '../shared/src') };
module.exports = config;
