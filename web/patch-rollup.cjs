const fs = require('fs');
const path = require('path');

// Only run on Windows where Smart App Control / SAC might block native .node binaries
if (process.platform === 'win32') {
  const p = path.join(__dirname, 'node_modules', 'rollup', 'dist', 'native.js');
  if (fs.existsSync(p)) {
    try {
      let c = fs.readFileSync(p, 'utf8');
      if (!c.includes('@rollup/wasm-node')) {
        c = c.replace(
          'const nativeModule = requireWithFriendlyError',
          'let nativeModule;\ntry {\n  nativeModule = requireWithFriendlyError'
        );
        c = c.replace(
          /localName\s*:\s*`@rollup\/rollup-\$\{packageBase\}`\s*\);/,
          'localName : `@rollup/rollup-${packageBase}`\n  );\n} catch(e) {\n  nativeModule = require("@rollup/wasm-node/dist/native.js");\n}'
        );
        fs.writeFileSync(p, c, 'utf8');
        console.log('[patch-rollup] Windows WASM fallback patch applied.');
      }
    } catch (err) {
      console.warn('[patch-rollup] Notice:', err.message);
    }
  }
}
