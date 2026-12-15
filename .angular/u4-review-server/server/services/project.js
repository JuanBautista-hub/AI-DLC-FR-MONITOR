'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
exports.applyProjectRoot = exports.browseData = exports.listRoots = exports.getProjectInfo = void 0;
exports.createProjectService = createProjectService;
// Proyecto de código: escaneo de arquitectura/tecnologías y selección de la carpeta raíz.
const { config } = require('../infra/config');
const { readText, isDir, listDir, expandPath, path } = require('../lib/fs-utils');
const { spaceDir } = require('./aidlc');
const watcher = require('./watcher');
const db = require('../infra/db');
function createProjectService(deps) {
    const { config, settings: db, spaceDir } = deps;
    const { readText, isDir, listDir, expandPath } = deps.filesystem;
    function readPkg(dir) {
        try {
            return JSON.parse(readText(path.join(dir, 'package.json')) || 'null');
        }
        catch {
            return null;
        }
    }
    function countTs(dir) {
        let src = 0, spec = 0;
        for (const e of listDir(dir)) {
            if (e.name.startsWith('.'))
                continue;
            const p = path.join(dir, e.name);
            if (e.isDirectory()) {
                const r = countTs(p);
                src += r.src;
                spec += r.spec;
            }
            else if (/\.spec\.tsx?$|\.test\.tsx?$/.test(e.name))
                spec++;
            else if (/\.tsx?$/.test(e.name))
                src++;
        }
        return { src, spec };
    }
    function packageInfo(label, dir) {
        const pkg = readPkg(dir);
        if (!pkg)
            return null;
        const toList = (o) => Object.entries(o || {})
            .map(([name, version]) => ({ name, version }))
            .sort((a, b) => a.name.localeCompare(b.name));
        return {
            label,
            name: pkg.name,
            version: pkg.version,
            engines: pkg.engines || {},
            scripts: Object.keys(pkg.scripts || {}),
            dependencies: toList(pkg.dependencies),
            devDependencies: toList(pkg.devDependencies),
        };
    }
    function getProjectInfo() {
        const projectRoot = config.projectRoot;
        const packages = [
            packageInfo('Backend', projectRoot),
            packageInfo('Frontend', path.join(projectRoot, 'frontend')),
        ].filter(Boolean);
        const srcDir = path.join(projectRoot, 'src');
        const modules = listDir(srcDir)
            .filter((e) => e.isDirectory() && !e.name.startsWith('.') && e.name !== 'migrations')
            .map((e) => {
            const dir = path.join(srcDir, e.name);
            return { name: e.name, layers: config.layers.filter((l) => isDir(path.join(dir, l))), ...countTs(dir) };
        });
        const migrations = listDir(path.join(srcDir, 'migrations')).filter((e) => e.isFile()).length;
        const compose = readText(path.join(projectRoot, 'docker-compose.yml')) || '';
        const images = [...compose.matchAll(/^\s*image:\s*(\S+)/gm)].map((m) => m[1]);
        const nvmrc = (readText(path.join(projectRoot, '.nvmrc')) || '').trim();
        const docs = [];
        const { space, dir: spacePath } = spaceDir();
        const codekb = path.join(spacePath, 'codekb');
        for (const proj of listDir(codekb)) {
            if (!proj.isDirectory())
                continue;
            for (const f of listDir(path.join(codekb, proj.name))) {
                if (f.isFile() && f.name.endsWith('.md'))
                    docs.push({ project: proj.name, name: f.name, path: `spaces/${space}/codekb/${proj.name}/${f.name}` });
            }
        }
        return { root: projectRoot, packages, modules, migrations, images, nvmrc, docs, layers: config.layers };
    }
    function listRoots() {
        if (process.platform === 'win32') {
            const roots = [];
            for (let c = 65; c <= 90; c++) {
                const d = String.fromCharCode(c) + ':\\';
                if (isDir(d))
                    roots.push({ name: d, path: d });
            }
            return roots;
        }
        return [{ name: '/', path: '/' }];
    }
    function fail(message, status) {
        const e = Object.assign(new Error(message), { status });
        throw e;
    }
    // Lista subcarpetas de una ruta absoluta para el explorador de carpetas de la UI.
    function browseData(pathParam) {
        const full = expandPath(pathParam || '');
        if (!isDir(full))
            fail('la carpeta no existe', 404);
        const dirs = listDir(full)
            .filter((e) => e.isDirectory() && !e.name.startsWith('.') && e.name !== 'node_modules')
            .map((e) => ({ name: e.name, path: path.join(full, e.name) }))
            .sort((a, b) => a.name.localeCompare(b.name));
        const parent = path.dirname(full);
        const atRoot = parent === full || full === path.parse(full).root;
        return {
            path: full,
            parent: atRoot ? null : parent,
            roots: listRoots(),
            dirs,
            hasAidlc: isDir(path.join(full, 'aidlc')),
            isAidlc: isDir(path.join(full, 'spaces')),
            project: config.projectRoot,
        };
    }
    // Cambia la raíz AI-DLC y el proyecto en caliente (la carpeta debe contener aidlc/ o ser la propia aidlc).
    function applyProjectRoot(pickedPath) {
        if (typeof pickedPath !== 'string' || !pickedPath.trim())
            fail('ruta requerida', 400);
        const picked = path.resolve(pickedPath.trim());
        if (!isDir(picked))
            fail('la carpeta no existe', 400);
        let root, project;
        if (isDir(path.join(picked, 'aidlc'))) {
            project = picked;
            root = path.join(picked, 'aidlc');
        }
        else if (isDir(path.join(picked, 'spaces'))) {
            root = picked;
            project = path.dirname(picked);
        }
        else
            fail('la carpeta seleccionada no contiene aidlc/', 400);
        config.root = root;
        config.projectRoot = project;
        try {
            db.setJSON('project.state', { projectRoot: config.projectRoot, root: config.root });
        }
        catch {
            /* si no se puede guardar, se sigue usando en memoria */
        }
        deps.restartWatcher();
        return { ok: true, project: config.projectRoot, root: config.root, space: spaceDir().space };
    }
    return { getProjectInfo, listRoots, browseData, applyProjectRoot };
}
const projectService = createProjectService({
    config,
    filesystem: { readText, isDir, listDir, expandPath },
    settings: db,
    spaceDir,
    restartWatcher: () => watcher.restart(),
});
module.exports = Object.assign({ createProjectService }, projectService);
exports.getProjectInfo = projectService.getProjectInfo, exports.listRoots = projectService.listRoots, exports.browseData = projectService.browseData, exports.applyProjectRoot = projectService.applyProjectRoot;
