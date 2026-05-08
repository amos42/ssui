import * as esbuild from 'esbuild';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const grammarFileSrc = path.join(__dirname, 'src', 'ssui.peg');
const grammarContent = fs.readFileSync(grammarFileSrc, 'utf8');

const ssuiTsSrc = path.join(__dirname, 'src', 'ssui.ts');
let ssuiTsContent = fs.readFileSync(ssuiTsSrc, 'utf8');
ssuiTsContent = ssuiTsContent.replace(
  '`PEG_GRAMMAR_PLACEHOLDER`',
  JSON.stringify(grammarContent)
);
const tempSsuiTsFile = path.join(__dirname, 'src', 'ssui-temp.ts');
fs.writeFileSync(tempSsuiTsFile, ssuiTsContent);

const pegLoader = {
  name: 'peg-loader',
  setup(build) {
    build.onResolve({ filter: /\.peg$/ }, (args) => {
      return {
        path: path.join(__dirname, 'src', args.path.replace('./', '')),
        namespace: 'peg'
      };
    });

    build.onLoad({ filter: /\.peg$/, namespace: 'peg' }, async (args) => {
      const contents = fs.readFileSync(args.path, 'utf8');
      const source = `export const grammarSource = ${JSON.stringify(contents)};`;
      return { contents: source, loader: 'js' };
    });
  }
};

await esbuild.build({
  entryPoints: ['src/ssui-temp.ts'],
  bundle: true,
  outfile: 'out/ssui.js',
  format: 'cjs',
  platform: 'node',
  target: 'node18',
});

await esbuild.build({
  entryPoints: ['src/ssui-temp.ts'],
  bundle: true,
  outfile: 'dist/ssui.mjs',
  format: 'iife',
  globalName: 'ssui',
  platform: 'browser',
});

await esbuild.build({
  entryPoints: ['src/extension.ts'],
  bundle: true,
  outfile: 'out/extension.js',
  format: 'cjs',
  platform: 'node',
  target: 'node18',
  external: ['vscode'],
});

if (fs.existsSync(tempSsuiTsFile)) {
  fs.unlinkSync(tempSsuiTsFile);
}

console.log('Built out/ssui.js, out/extension.js and dist/ssui.mjs');