# Configuración de CI

## Estado actual

No se añade un proveedor ni un workflow de CI en esta etapa porque el modelo de despliegue afirmado es exclusivamente local. La ejecución actual se realiza con `npm start` en `127.0.0.1:5600`.

## Ejecución futura recomendada

Cuando el equipo habilite CI, cada pull request hacia `main` debe ejecutar, en este orden:

1. `npm ci`.
2. `npm run lint` con ESLint.
3. `npm run format:check` con Prettier.
4. `npx cucumber-js`.
5. `npx ng test --watch=false --include='src/app/**/*.spec.ts' --code-coverage`.
6. `npm run build`.

El job debe conservar el informe de cobertura y fallar cuando las líneas estén por debajo de 80%. No se deben publicar paquetes, imágenes ni artefactos de despliegue hasta que exista una decisión explícita sobre el entorno remoto.

## Requisitos de entorno

- Node.js y npm según `package.json` y `package-lock.json`.
- Chrome Headless para Karma.
- Ninguna credencial, clave API o secreto embebido en el repositorio.

## Trazabilidad

Las obligaciones FR3.1–FR3.4, NFR1 y NFR3 quedan asignadas a la futura habilitación de CI. La etapa actual no las declara ejecutadas porque no existe un runner CI configurado.
