// Learn more https://docs.expo.io/guides/customizing-metro
/**
 * @type {import('expo/metro-config')}
 */
const { getDefaultConfig } = require('expo/metro-config')
const path = require('path')

const projectRoot = __dirname
const workspaceRoot = path.resolve(__dirname, '../..')

const config = getDefaultConfig(projectRoot)

config.watchFolders = [workspaceRoot]
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
]


// enable package exports - required for tamagui v2 subpath imports
config.resolver.unstable_enablePackageExports = true

// Prefer native/CommonJS entrypoints for React Native packages. Including
// "import" here can make Babel runtime helpers resolve to ESM files, which
// breaks CommonJS packages such as posthog-react-native at runtime.
config.resolver.unstable_conditionNames = ['require', 'react-native']

config.transformer = { ...config.transformer, unstable_allowRequireContext: true }
config.transformer.minifierPath = require.resolve('metro-minify-terser')

module.exports = config
