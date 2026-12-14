// Scaffolds the boilerplate files of one NestJS service (package.json, tsconfig, nest-cli).
// Usage: node scripts/new-service.mjs <dir> <package-name> "<description>" [extra deps as name@ver,...]
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const [dir, name, description, extra = ''] = process.argv.slice(2);
mkdirSync(join(dir, 'src'), { recursive: true });
const deps = {
  '@nestjs/common': '^12.6.3', '@nestjs/core': '^12.6.3', '@nestjs/microservices': '^12.6.3',
  '@nestjs/platform-express': '^12.6.3', '@skillbridge/contracts': '1.0.0', '@skillbridge/service-kit': '1.0.0',
  'ioredis': '^5.4.0', 'mongodb': '^7.0.0', 'reflect-metadata': '^0.2.2', 'rxjs': '^7.8.2',
};
for (const d of extra.split(',').filter(Boolean)) { const i = d.lastIndexOf('@'); deps[d.slice(0, i)] = d.slice(i + 1); }
const pkg = {
  name, version: '1.0.0', private: true, description, type: 'module',
  scripts: {
    build: 'nest build', dev: 'nest start --watch --preserveWatchOutput', start: 'node dist/main.js',
    typecheck: 'tsc -p tsconfig.json --noEmit',
  },
  engines: { node: '>=22.12' },
  dependencies: Object.fromEntries(Object.entries(deps).sort()),
  devDependencies: { '@nestjs/cli': '^12.0.15', '@types/express': '^5.0.0', '@types/node': '^24.0.0', typescript: '~6.0.2' },
};
writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
const depth = dir.split('/').filter(Boolean).length;
writeFileSync(join(dir, 'tsconfig.json'), JSON.stringify({
  extends: '../'.repeat(depth) + 'tsconfig.base.json',
  compilerOptions: { outDir: 'dist', rootDir: 'src', declaration: false }, include: ['src'],
}, null, 2) + '\n');
writeFileSync(join(dir, 'nest-cli.json'), JSON.stringify({
  $schema: 'https://json.schemastore.org/nest-cli', collection: '@nestjs/schematics', sourceRoot: 'src',
  compilerOptions: { deleteOutDir: true },
}, null, 2) + '\n');
console.log('scaffolded', dir);
