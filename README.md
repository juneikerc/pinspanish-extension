# PinSpanish Chrome Extension

Extensión de Chrome basada en React, Vite y Manifest V3.

## Desarrollo

```bash
npm install
npm run dev
```

El servidor de Vite sirve el popup como una aplicación web para facilitar el desarrollo visual.

## Probar en Chrome

```bash
npm run build
```

Después abre `chrome://extensions`, activa **Modo de desarrollador**, pulsa **Cargar descomprimida** y selecciona la carpeta `dist`.

Cada vez que generes una nueva versión, pulsa el botón de recarga de la extensión en Chrome.
