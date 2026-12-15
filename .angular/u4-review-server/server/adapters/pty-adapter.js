'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
exports.createNodePty = createNodePty;
const node_child_process_1 = require("node:child_process");
function createNodePty() {
    let driver;
    let error = '';
    try {
        driver = require('node-pty');
    }
    catch (failure) {
        error = failure instanceof Error ? failure.message : String(failure);
    }
    const windows = process.platform === 'win32';
    return {
        available: !!driver,
        error,
        open({ cwd, cols, rows }) {
            if (!driver)
                throw new Error('node-pty no está disponible');
            const shell = windows ? process.env.ComSpec || 'cmd.exe' : process.env.SHELL || '/bin/bash';
            return driver.spawn(shell, windows ? [] : ['-l'], {
                name: 'xterm-256color',
                cwd,
                cols,
                rows,
                useConpty: windows,
                env: {
                    ...process.env,
                    TERM: 'xterm-256color',
                    COLORTERM: 'truecolor',
                    LANG: process.env.LANG || 'en_US.UTF-8',
                },
            });
        },
        close(session) {
            if (!windows || !session.pid) {
                session.kill();
                return Promise.resolve();
            }
            return new Promise((resolve, reject) => {
                (0, node_child_process_1.execFile)('taskkill', ['/pid', String(session.pid), '/T', '/F'], (failure) => {
                    if (!failure)
                        return resolve();
                    try {
                        session.kill();
                        resolve();
                    }
                    catch (killFailure) {
                        reject(killFailure instanceof Error ? killFailure : new Error(String(killFailure)));
                    }
                });
            });
        },
    };
}
