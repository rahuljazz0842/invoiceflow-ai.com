const { getDefaultConfig } = require('expo/metro-config');
const fs = require('node:fs');
const config = getDefaultConfig(__dirname);
const packages = fs.realpathSync(__dirname + '/node_modules');
config.watchFolders = [packages];
config.resolver.nodeModulesPaths = [packages];
module.exports = config;
