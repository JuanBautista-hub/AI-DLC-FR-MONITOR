'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
exports.ArtifactHistoryHandler = exports.ArtifactProblem = void 0;
exports.canonicalArtifact = canonicalArtifact;
exports.runGit = runGit;
const node_child_process_1 = require("node:child_process");
const promises_1 = require("node:fs/promises");
const path = require("node:path");
const HASH = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i;
const SMALL = { stdout: 1024, stderr: 1024 };
const STDERR_LIMIT = 64 * 1024;
const HISTORY_LIMIT = 4 * 1024 * 1024;
const GIT_TIMEOUT = 10_000;
class ArtifactProblem extends Error {
    status;
    constructor(status, detail) {
        super(detail);
        this.status = status;
    }
}
exports.ArtifactProblem = ArtifactProblem;
const invalidPath = () => new ArtifactProblem(400, 'La ruta debe identificar un archivo Markdown bajo aidlc/.');
const missingArtifact = () => new ArtifactProblem(404, 'El artefacto no está disponible.');
const missingRevision = () => new ArtifactProblem(404, 'La revisión no está disponible para este artefacto.');
function isAbsent(error) {
    const code = error.code;
    return code === 'ENOENT' || code === 'ENOTDIR';
}
function inside(root, full) {
    const relative = path.relative(root, full);
    return relative !== '' && relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}
const ARTIFACT_PREFIX = 'aidlc/';
const gitRelative = (root, full) => path.relative(root, full).split(path.sep).join('/');
async function canonicalArtifact(projectRoot, aidlcRoot, input) {
    if (!input)
        throw invalidPath();
    const supplied = input.replace(/\\/g, '/');
    const validPath = (value) => /\.md$/i.test(value) && !/[:\u0000-\u001f\u007f]/u.test(value);
    if (!supplied.startsWith(ARTIFACT_PREFIX) || !validPath(supplied) || supplied.split('/').includes('..')) {
        throw invalidPath();
    }
    const configuredRoot = path.resolve(aidlcRoot);
    const full = path.join(configuredRoot, supplied.slice(ARTIFACT_PREFIX.length));
    if (!inside(projectRoot, configuredRoot) || !inside(configuredRoot, full))
        throw invalidPath();
    try {
        const project = await (0, promises_1.realpath)(projectRoot);
        const root = await (0, promises_1.realpath)(configuredRoot);
        // La raíz configurada debe seguir siendo la misma carpeta dentro del proyecto canónico.
        const expectedRoot = path.resolve(project, path.relative(projectRoot, configuredRoot));
        if (!inside(project, root) || path.relative(expectedRoot, root))
            throw invalidPath();
        const canonical = await (0, promises_1.realpath)(full);
        if (!inside(root, canonical) || !(await (0, promises_1.stat)(canonical)).isFile())
            throw invalidPath();
        const gitPath = gitRelative(project, canonical);
        const publicPath = ARTIFACT_PREFIX + gitRelative(root, canonical);
        if (!validPath(gitPath) || !validPath(publicPath))
            throw invalidPath();
        return { gitPath, publicPath };
    }
    catch (error) {
        if (isAbsent(error))
            throw missingArtifact();
        throw error;
    }
}
function runGit(cwd, args, limits, launch = node_child_process_1.spawn) {
    return new Promise((resolve, reject) => {
        const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)));
        const child = launch('git', ['--no-replace-objects', '--literal-pathspecs', ...args], {
            cwd,
            shell: false,
            windowsHide: true,
            stdio: ['ignore', 'pipe', 'pipe'],
            env: {
                ...env,
                GIT_CEILING_DIRECTORIES: path.dirname(path.resolve(cwd)),
                GIT_TERMINAL_PROMPT: '0',
                GIT_NO_LAZY_FETCH: '1',
                GIT_OPTIONAL_LOCKS: '0',
            },
        });
        const output = [];
        let bytes = 0;
        let errorBytes = 0;
        let done = false;
        const timer = setTimeout(() => fail('Git excedió el tiempo de ejecución', true), GIT_TIMEOUT);
        function fail(reason, kill = false) {
            if (done)
                return;
            done = true;
            clearTimeout(timer);
            output.length = 0;
            if (kill)
                child.kill();
            reject(new Error(reason));
        }
        child.stdout?.on('data', (chunk) => {
            if (done)
                return;
            bytes += chunk.length;
            if (bytes > limits.stdout)
                fail('Git excedió el límite de stdout', true);
            else
                output.push(chunk);
        });
        child.stderr?.on('data', (chunk) => {
            errorBytes += chunk.length;
            if (errorBytes > limits.stderr)
                fail('Git excedió el límite de stderr', true);
        });
        child.stdout?.on('error', () => fail('Fallo de lectura de stdout de Git', true));
        child.stderr?.on('error', () => fail('Fallo de lectura de stderr de Git', true));
        child.on('error', () => fail('No se pudo ejecutar Git'));
        child.on('close', (code) => {
            if (done)
                return;
            if (code === null)
                return fail('Git terminó sin código de salida');
            done = true;
            clearTimeout(timer);
            resolve({ code, stdout: code === 0 ? Buffer.concat(output, bytes) : Buffer.alloc(0) });
        });
    });
}
const UNIT_STAGES = new Set([
    'functional-design',
    'fr-requirements',
    'nfr-requirements',
    'fr-design',
    'nfr-design',
    'infrastructure-design',
    'code-generation',
]);
function metadata(artifact, branch) {
    const parts = artifact.split('/');
    const dirs = parts.slice(0, -1);
    const intentIndex = dirs[1] === 'spaces' && dirs[3] === 'intents' ? 4 : dirs[1] === 'intents' ? 2 : -1;
    const intent = intentIndex < 0 ? '' : (dirs[intentIndex] ?? '');
    const phase = intent ? dirs[intentIndex + 1] : undefined;
    const stages = intent ? dirs.slice(intentIndex + 2) : [];
    const unit = phase === 'construction' &&
        stages.length > 1 &&
        (/^u\d/.test(stages[0]) || (!UNIT_STAGES.has(stages[0]) && UNIT_STAGES.has(stages[1])))
        ? stages[0]
        : null;
    return { path: artifact, intent, stage: stages[unit ? 1 : 0] ?? phase ?? '', unit, branch };
}
function regularVersions(output, gitPath, branch) {
    const fields = output.toString('utf8').split('\0');
    if (fields.pop() !== '')
        throw new Error('Formato de historial Git no válido');
    const versions = [];
    for (let i = 0; i < fields.length;) {
        const [id, date, message] = fields.slice(i, i + 3);
        const timestamp = Date.parse(date);
        if (!HASH.test(id) || !Number.isFinite(timestamp) || message === undefined) {
            throw new Error('Metadatos de Git no válidos');
        }
        i += 3;
        let regular = false;
        // --raw -z emite pares (cabecera con modo anterior/nuevo, ruta literal).
        while (/^\n?:/.test(fields[i] ?? '')) {
            const change = /^\n?:\d{6} (\d{6}) [0-9a-f]+ [0-9a-f]+ [AMT]$/.exec(fields[i]);
            if (!change || i + 1 >= fields.length)
                throw new Error('Cambio de Git no válido');
            if (fields[i + 1] === gitPath && /^100(?:644|755)$/.test(change[1]))
                regular = true;
            i += 2;
        }
        if (regular) {
            versions.push({ id, revision: id, commit: id, branch, message, timestamp: new Date(timestamp).toISOString() });
        }
    }
    return versions.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}
class ArtifactHistoryHandler {
    settings;
    run;
    constructor(settings, run = runGit) {
        this.settings = settings;
        this.run = run;
    }
    git(args, limits = SMALL) {
        return this.run(this.settings.projectRoot, args, limits);
    }
    async snapshot() {
        // No descubrir repositorios ancestros de un workspace que no tiene Git propio.
        try {
            await (0, promises_1.lstat)(path.join(this.settings.projectRoot, '.git'));
        }
        catch (error) {
            if (isAbsent(error))
                return { branch: null, head: null };
            throw error;
        }
        const branch = await this.git(['symbolic-ref', '--quiet', '--short', 'HEAD']);
        const head = await this.git(['rev-parse', '--verify', '--quiet', 'HEAD']);
        const hash = head.stdout.toString('utf8').trim();
        if (branch.code > 1 || head.code > 1 || (head.code === 0 && !HASH.test(hash))) {
            throw new Error('No se pudo resolver HEAD de Git');
        }
        return { branch: branch.stdout.toString('utf8').trim() || null, head: hash || null };
    }
    async versions(head, gitPath, branch) {
        const result = await this.git([
            'log',
            '--full-history',
            '--diff-merges=first-parent',
            '--raw',
            '--no-renames',
            '--no-ext-diff',
            '--no-textconv',
            '--no-show-signature',
            '--no-notes',
            '--no-color',
            '--ignore-submodules=none',
            '--diff-filter=AMT',
            '-z',
            '--format=%H%x00%cI%x00%s',
            head,
            '--',
            gitPath,
        ], { stdout: HISTORY_LIMIT, stderr: STDERR_LIMIT });
        if (result.code !== 0)
            throw new Error('No se pudo consultar el historial Git');
        return regularVersions(result.stdout, gitPath, branch);
    }
    async history(artifact) {
        const { branch, head } = await this.snapshot();
        return {
            meta: metadata(artifact.publicPath, branch),
            branch,
            versions: head ? await this.versions(head, artifact.gitPath, branch) : [],
        };
    }
    async content(gitPath, revisionParam) {
        if (!revisionParam || !HASH.test(revisionParam))
            throw new ArtifactProblem(400, 'La revisión Git no es válida.');
        const revision = revisionParam.toLowerCase();
        const { head, branch } = await this.snapshot();
        if (!head || !(await this.versions(head, gitPath, branch)).some((v) => v.revision === revision)) {
            throw missingRevision();
        }
        const object = `${revision}:${gitPath}`;
        const sizeResult = await this.git(['cat-file', '-s', object]);
        const sizeText = sizeResult.stdout.toString('ascii').trim();
        if (sizeResult.code !== 0 || !/^\d+$/.test(sizeText))
            throw new Error('No se pudo determinar el tamaño del blob');
        const size = Number(sizeText);
        if (size > this.settings.maxFile)
            throw new ArtifactProblem(400, 'La revisión supera el límite de lectura y no puede compararse.');
        const blob = await this.git(['cat-file', 'blob', object], { stdout: this.settings.maxFile, stderr: STDERR_LIMIT });
        if (blob.code !== 0 || blob.stdout.length !== size)
            throw new Error('La lectura del blob Git no está completa');
        return { revision, content: blob.stdout.toString('utf8') };
    }
}
exports.ArtifactHistoryHandler = ArtifactHistoryHandler;
