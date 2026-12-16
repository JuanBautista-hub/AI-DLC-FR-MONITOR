'use strict';

import { execFile } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { edits } from '../services/session-edits';
const { config } = require('../infra/config');
import type { PtyPort } from './ports';

export function pluginConfig(raw: string | undefined, plugin: string): string | null {
  try {
    const settings = JSON.parse(raw || '{}');
    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) return null;
    const plugins = settings.plugin === undefined ? [] : settings.plugin;
    if (!Array.isArray(plugins)) return null;
    let found = false;
    settings.plugin = plugins.filter((entry) => {
      if ((Array.isArray(entry) ? entry[0] : entry) !== plugin) return true;
      if (found) return false;
      found = true;
      return true;
    });
    if (!found) settings.plugin.push(plugin);
    return JSON.stringify(settings);
  } catch {
    return null;
  }
}

export function createNodePty(): PtyPort {
  let driver: typeof import('node-pty') | undefined;
  let error = '';
  try {
    driver = require('node-pty');
  } catch (failure) {
    error = failure instanceof Error ? failure.message : String(failure);
  }
  const windows = process.platform === 'win32';
  return {
    available: !!driver,
    error,
    open({ cwd, cols, rows }) {
      if (!driver) throw new Error('node-pty no está disponible');
      const shell = windows ? process.env.ComSpec || 'cmd.exe' : process.env.SHELL || '/bin/bash';
      const plugin = pathToFileURL(join(config.appDir, 'scripts', 'terminal-edits.mjs')).href;
      const merged = pluginConfig(process.env.OPENCODE_CONFIG_CONTENT, plugin);
      return driver.spawn(shell, windows ? [] : ['-l'], {
        name: 'xterm-256color',
        cwd,
        cols,
        rows,
        useConpty: windows,
        env: {
          ...process.env,
          ...(merged ? { OPENCODE_CONFIG_CONTENT: merged } : {}),
          VIEWER_EDIT_SESSION: edits.start(config.projectRoot),
          VIEWER_EDIT_PORT: String(config.port),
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
      return new Promise<void>((resolve, reject) => {
        execFile('taskkill', ['/pid', String(session.pid), '/T', '/F'], (failure) => {
          if (!failure) return resolve();
          try {
            session.kill();
            resolve();
          } catch (killFailure) {
            reject(killFailure instanceof Error ? killFailure : new Error(String(killFailure)));
          }
        });
      });
    },
  };
}
