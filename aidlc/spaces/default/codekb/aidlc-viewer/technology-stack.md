# Tecnologías

Versiones declaradas en `package.json`, no versiones instaladas:

| Tecnología | Rango | Función |
|---|---|---|
| Node | >=18 | servidor |
| Angular | ^20.3.0 | interfaz |
| TypeScript | ~5.9.3 | aplicación y servidor |
| Express | ^5.3.0 | HTTP |
| node-pty | ^1.1.0 | terminal |
| xterm | ^5.5.0 | terminal navegador |
| RxJS | ^7.8.2 | flujos |
| Cucumber | ^13.3.0 | BDD |
| Tailwind | ^4.3.5 | estilos |
| ESLint / Prettier | ^10.16.0 / ^3.10.2 | calidad |

SQLite nativo si está disponible, con respaldo JSON (`server/infra/db.ts`); CI usa Node 22.
