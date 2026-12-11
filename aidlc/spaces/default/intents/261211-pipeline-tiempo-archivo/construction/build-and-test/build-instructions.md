# Instrucciones de build

## Prerrequisitos

- Ejecutar desde la raíz del repositorio.
- Node/npm y dependencias locales existentes (`node_modules`). No se requieren servicios externos ni variables de entorno adicionales.
- El build Angular sirve `/app/` con fallback SPA; el servidor local usa `127.0.0.1:5600`.

## Build de producción

```bash
npm run build
```

El comando compila el CSS legado y la aplicación Angular a `dist/app/browser/`.

## Validación de la entrada Angular en el servidor local

Con `npm run start` en ejecución, comprobar que el fallback de la ruta pipeline devuelve la entrada Angular con su selector de bootstrap:

```powershell
(Invoke-WebRequest -Uri "http://127.0.0.1:5600/app/pipeline" -UseBasicParsing).Content.Contains('<app-shell>')
```

El resultado esperado es `True`. El build sirve la entrada corregida; si el navegador mantiene una instancia cargada anteriormente, recargar `/app/pipeline`.

## Advertencias conocidas del build

En este entorno el build puede advertir que no encuentra `C:\vendor\fontawesome\css\all.min.css` y `C:\tailwind.css`; esas rutas corresponden a estilos CSS del visor y no impiden generar `dist/app/browser/`.
