# Prompt Composer Extension

Extensión de navegador (Manifest V3) para **componer y ejecutar plantillas de prompt** en cualquier campo de texto: inputs, textareas y elementos editables (`contenteditable`). Escribe `$$nombreFuncion(argumentos)` y la extensión te ayuda a componerlo, valida los parámetros y, con un atajo, expande todo el prompt final.


https://github.com/user-attachments/assets/7dc6b355-c972-4427-806b-3fb3b7d7487f


## Atajos de teclado

| Atajo | Acción |
| --- | --- |
| `$$` | Abre la caja de sugerencias con las funciones disponibles |
| `Ctrl`/`⌘` + `Espacio` | Vuelve a abrir las sugerencias en el campo activo |
| `Alt` + `P` | **Ejecuta la plantilla**: expande todas las llamadas `$$fn(...)` del campo activo |
| `Alt` + `O` | **Usa el texto seleccionado como argumento**: lo envuelve en comillas listo para `$$fn('…')` |
| Clic en el icono de la toolbar | Abre el **popup**: lista las funciones (favoritas y más usadas primero) con búsqueda; `Enter` o clic inserta `$$fn()` en el campo activo |
| Clic derecho en un campo | **Menú contextual**: insertar una función del top o *quote selection* (`Alt+O`) |

Dentro de la caja de sugerencias:

| Tecla | Acción |
| --- | --- |
| `↑` / `↓` | Navegar entre sugerencias |
| `Page Up` / `Page Down` / `Home` / `End` | Navegar rápidamente |
| `Enter` / `Tab` / `→` | Insertar la función seleccionada con paréntesis vacíos |
| `Esc` | Cerrar las cajas |

## Composición de prompts

1. **Autocompletado de funciones**
   * Escribe `$$` seguido del nombre de una función (ej: `$$withRole`).
   * Usa `↑`/`↓` para navegar y `Enter` para insertar (ej: `$$withRole()`).

2. **Ayuda de parámetros**
   * Con el cursor dentro de los paréntesis (ej: `$$withRole(`) aparece una caja con los parámetros esperados, sus tipos, cuáles son opcionales y sus valores por defecto.

3. **Conversión de texto en argumento (`Alt+O`)**
   * Selecciona texto dentro del campo y pulsa `Alt+O`: la selección se reemplaza por una cadena entre comillas con los escapes correctos.
   * Ejemplo: con `$$withTask(` y la selección `escribir un ensayo`, queda `$$withTask('escribir un ensayo')`.
   * Si el campo no tiene selección, se usa el texto seleccionado en la página.
   * Funciona en `input`, `textarea` y elementos `contenteditable`, y dispara eventos `input` para que las apps controladas (React, Vue, etc.) se enteren del cambio.

## Ejecución de plantillas

* Compón tu prompt (ej: `$$withRole('un experto') $$withTask('escribir un ensayo')`) y pulsa `Alt+P`.
* Todas las plantillas `$$nombreFuncion(parametros)` del campo activo se reemplazan por el texto que generan las funciones.
* Los argumentos admiten comillas simples o dobles, números, booleanos, arrays (`['a', 'b']`) y objetos, además de comillas escapadas (`'it\'s'`).

## Funciones integradas

| Función | Parámetros | Descripción |
| --- | --- | --- |
| `withRole` | `role` | Define el rol o persona del modelo |
| `withTask` | `taskDescription` | Define la tarea principal |
| `withTopic` | `topic` | Define el tema central |
| `withTone` | `tone` | Especifica el tono de la respuesta |
| `withLength` | `length` | Especifica la longitud de la respuesta |
| `withConstraint` | `constraint` | Añade una restricción o regla |
| `withOutputFormat` | `format` | Especifica el formato de salida |
| `asSummarization` | `[format]` | Instrucción para resumir el texto |
| `asTranslation` | `language` | Instrucción para traducir el texto |
| `asCorrection` | — | Instrucción para corregir gramática y estilo |
| `generateList` | `items[]`, `[format]` | Genera una lista a partir de los elementos |
| `rephrase` | `text`, `[style]` | Reformula un texto en un estilo dado |
| `getDate` / `getTime` | — | Fecha y hora actuales |

## Funciones personalizadas

En la **página de opciones** puedes crear tus propias funciones:

* **Nombre**: se usará como `$$miFuncion`.
* **Parámetros**: `nombre:tipo` separados por comas (ej: `name:string, tone:string`).
* **Cuerpo**: plantilla con marcadores `{nombre}` que se sustituyen por los argumentos pasados.

## Tutorial interactivo

En la página de opciones pulsa **Tutorial** para abrir una guía paso a paso basada en `Driver.js`. El recorrido explica cómo cambiar el idioma, crear funciones, buscarlas, marcarlas como favoritas y importar/exportar la biblioteca.

Incluye un campo de práctica donde puedes insertar `$$withRole(...)` o `$$withTask(...)` y ejecutar el ejemplo para ver el resultado expandido sin modificar el campo real del sitio.

## Desarrollo

```bash
npm install        # dependencias (esbuild + typescript)
npm run build      # genera listo para cargar en dist/
npm run watch      # reconstruye los bundles al guardar
npm run typecheck  # comprobación de tipos (tsc --noEmit)
npm run test:e2e   # smoke test end-to-end en Chromium real
```

Para probarla:

1. `npm run build`
2. Abre `chrome://extensions`, activa **Modo desarrollador**.
3. **Cargar descomprimida** → selecciona la carpeta `dist/`.

El build usa [esbuild](https://esbuild.github.io/): empaqueta `src/` a `dist/content.js`, `dist/background.js` y `dist/options.js`, y copia `manifest.json`, `options.html`, `options.css` y `_locales/` (el build completo tarda menos de 100 ms).

### Tests

`npm run test:e2e` levanta Chromium con la extensión cargada desde `dist/` (modo headless, con *fallback* headed), sirve `test/fixture.html` por HTTP y verifica el flujo completo: popup de toolbar (listado y búsqueda), inserción vía mensaje `insert-function`, menús contextuales, sugerencias, inserción en inputs controlados tipo React (simulado con el *value tracker* real de React), `Alt+P`, `Alt+O`, contenido `contenteditable` y ausencia de errores de consola. Requiere `playwright-core` (con Chromium descargado) y `npm run build` previo.

### Estructura

```
├── build.mjs            # build con esbuild (build / watch)
├── manifest.json        # Manifest V3 (permisos, comandos, action/popup, content scripts)
├── popup.html/.css      # popup de toolbar (búsqueda + inserción con un clic)
├── src/
│   ├── content.ts       # entrada del content script (mensajes + chequeo de contexto)
│   ├── content/         # UI de sugerencias/parámetros, inserción y ejecución
│   ├── background.ts    # comandos (Alt+P, Alt+O), relay del popup y menús contextuales
│   ├── background/      # utilidades de pestaña (mensajes, inyección)
│   ├── popup.ts         # lógica del popup de toolbar
│   ├── template-engine.ts  # fachada: metadatos, parser y funciones personalizadas
│   ├── template/        # builtins, parser de argumentos, funciones custom
│   ├── options.ts       # entrada de la página de opciones
│   ├── options/         # controlador, editor y lista de funciones
│   ├── shared/          # i18n, storage, helpers de DOM
│   └── composer/        # fragmentos de prompt integrados (blocks/)
├── options.html/.css    # interfaz de la página de opciones
├── test/                # fixture + smoke test end-to-end (npm run test:e2e)
└── _locales/            # i18n (en, es)
```
