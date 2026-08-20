const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Web 端 expo-sqlite 依赖 wa-sqlite 的 .wasm 文件，Metro 需将其作为资源打包
config.resolver.assetExts.push('wasm');

module.exports = config;
