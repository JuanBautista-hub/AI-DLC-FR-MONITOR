'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
exports.createFileService = createFileService;
// Resuelve, autoriza y reemplaza dentro de la misma operación para que la raíz
// de autorización no pueda cambiar entre la comprobación y la escritura.
function createFileService(fs, isEditable, maxBytes) {
    function authorize(path) {
        const file = fs.resolve(path);
        if (!file)
            return null;
        return isEditable(file) ? file : null;
    }
    return {
        editablePath: authorize,
        save(path, input) {
            const file = authorize(path);
            if (!file)
                return { status: 403, body: { error: 'este archivo no es editable' } };
            if (typeof input?.content !== 'string' || Buffer.byteLength(input.content) > maxBytes())
                return { status: 400, body: { error: 'contenido inválido' } };
            const current = fs.stat(file);
            if (!current)
                return { status: 404, body: { error: 'el archivo no existe' } };
            if (!current.isFile())
                return { status: 400, body: { error: 'no es un archivo' } };
            if (input.baseMtime !== current.mtimeMs)
                return { status: 409, body: { error: 'el archivo cambió en disco; recárgalo antes de guardar' } };
            return { status: 200, body: { ok: true, mtimeMs: fs.replace(file, input.content) } };
        },
    };
}
