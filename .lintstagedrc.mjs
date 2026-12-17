import path from 'node:path';

const repoRoot = process.cwd();
const ESLINT_EXT = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs']);
const PRETTIER_EXT = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.json',
  '.md',
  '.css',
  '.scss',
  '.yml',
  '.yaml',
  '.html',
]);

// Number of path segments that make up a package dir: apps/<product>/<part>
// or packages/<name>.
const PACKAGE_DEPTH = { apps: 3, packages: 2 };

function groupByPackage(files) {
  const byPkg = new Map();
  const rootFiles = [];
  for (const abs of files) {
    const rel = path.relative(repoRoot, abs);
    const parts = rel.split(path.sep);
    const depth = PACKAGE_DEPTH[parts[0]];
    if (depth && parts.length > depth) {
      const pkgDir = parts.slice(0, depth).join('/');
      const relToPkg = parts.slice(depth).join(path.sep);
      if (!byPkg.has(pkgDir)) byPkg.set(pkgDir, []);
      byPkg.get(pkgDir).push(relToPkg);
    } else {
      rootFiles.push(rel);
    }
  }
  return { byPkg, rootFiles };
}

function quote(files) {
  return files.map((f) => `"${f}"`).join(' ');
}

export default (allStaged) => {
  const { byPkg } = groupByPackage(allStaged);
  const commands = [];

  for (const [pkgDir, files] of byPkg) {
    const eslintFiles = files.filter((f) => ESLINT_EXT.has(path.extname(f)));
    const prettierFiles = files.filter((f) =>
      PRETTIER_EXT.has(path.extname(f))
    );
    const filter = `--filter ./${pkgDir}`;

    if (eslintFiles.length > 0) {
      commands.push(
        `pnpm ${filter} exec eslint --max-warnings 0 --no-warn-ignored ${quote(eslintFiles)}`
      );
    }
    if (prettierFiles.length > 0) {
      commands.push(
        `pnpm ${filter} exec prettier --check ${quote(prettierFiles)}`
      );
    }
    if (eslintFiles.length > 0) {
      commands.push(`pnpm ${filter} run lint:types`);
    }
  }

  return commands;
};
