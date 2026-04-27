const path = require("path");

const { getDefaultConfig } = require("expo/metro-config");

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, "../..");

const config = getDefaultConfig(projectRoot);

// Allow Metro to watch and resolve from the workspace root (pnpm monorepo).
config.watchFolders.push(workspaceRoot);
config.resolver.nodeModulesPaths.push(path.resolve(workspaceRoot, "node_modules"));

config.resolver.unstable_enablePackageExports = false;

module.exports = config;
