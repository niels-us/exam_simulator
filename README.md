# CloudPrep AWS

Aplicación web 100 % estática para practicar el simulacro de certificación AWS Certified Cloud Practitioner (CLF-C01). Está pensada para publicarse en GitHub Pages sin backend y conserva el diseño oscuro original de Stitch (`dark-surface`, `dark-primary`, tipografías Outfit / DM Sans / Fira Code y tokens de Tailwind).

## Funcionalidad

- Panel con la certificación CLF-C01, su simulacro, estados (`Pendiente`, `En curso`, nota) y media de resultados.
- 65 preguntas cargadas desde `data/preguntas.json`.
- Interfaz y contenido disponibles en **inglés, español e italiano** mediante el selector de idioma (inglés por defecto).
- Dos modos de corrección:
  - **Estudio**: feedback y explicación al instante, sin límite de tiempo.
  - **Examen**: cuenta atrás de 90 minutos, sin feedback hasta finalizar y envío automático al llegar a cero.
- Soporte de preguntas de opción única y multirrespuesta.
- Progreso, respuestas, tiempo restante e historial guardados en `localStorage`.
- Resultados con nota, tiempo, desglose por dominio, repaso de fallos y enlaces de referencia.
- Rutas por hash compatibles con GitHub Pages:
  - `#/`
  - `#/examen/CLF-C01/simulacro_1`
  - `#/resultados/CLF-C01/simulacro_1`

## Ejecutar en local

El navegador no permite cargar `data/preguntas.json` con `fetch` desde `file://`, así que hace falta un servidor estático:

```bash
python3 -m http.server 8080
```

Abre <http://localhost:8080>.

También puedes usar `npm start` si tienes Node.js.

## Estructura

```
.
├─ index.html
├─ data/preguntas.json
├─ assets/
│  ├─ css/app.css          # Tailwind compilado (se sube al repositorio)
│  └─ js/
│     ├─ app.js            # arranque, router por hash e idioma
│     ├─ data.js           # carga, validación y localización del JSON
│     ├─ i18n.js           # diccionarios EN/ES/IT y preferencia de idioma
│     ├─ storage.js        # sesiones e historial en localStorage
│     ├─ exam.js           # corrección, dominios y finalización
│     ├─ ui.js             # helpers, modales y toasts
│     └─ views/            # panel, examen y resultados
├─ src/input.css
├─ tailwind.config.js
├─ package.json
├─ .nojekyll
└─ design-reference/       # HTML originales de Stitch (no se usan en la app)
```

## Añadir o editar preguntas

Edita `data/preguntas.json`. Cada texto visible se guarda por idioma (`en`, `es`, `it`). La estructura es:

```json
{
  "CLF-C01": {
    "simulacro_1": {
      "titulo": {
        "en": "Practice Exam 1 · CLF-C01",
        "es": "Simulacro 1 · CLF-C01",
        "it": "Simulacro 1 · CLF-C01"
      },
      "descripcion": {
        "en": "Texto opcional que aparece en el panel.",
        "es": "Texto opcional que aparece en el panel.",
        "it": "Testo opzionale mostrato nel pannello."
      },
      "duracion_min": 90,
      "aprobado_pct": 70,
      "preguntas": [
        {
          "id": "q01",
          "tipo": "single",
          "enunciado": {
            "en": "Under the shared responsibility model...",
            "es": "Según el modelo de responsabilidad compartida...",
            "it": "Secondo il modello di responsabilità condivisa..."
          },
          "opciones": {
            "A": { "en": "Option A", "es": "Opción A", "it": "Opzione A" },
            "B": { "en": "Option B", "es": "Opción B", "it": "Opzione B" },
            "C": { "en": "Option C", "es": "Opción C", "it": "Opzione C" },
            "D": { "en": "Option D", "es": "Opción D", "it": "Opzione D" }
          },
          "respuesta_correcta": ["C"],
          "explicacion": {
            "en": "Explanation of the answer.",
            "es": "Explicación de la respuesta.",
            "it": "Spiegazione della risposta."
          },
          "referencia_url": "https://docs.aws.amazon.com/",
          "dominio": {
            "en": "Security and compliance",
            "es": "Seguridad y cumplimiento",
            "it": "Sicurezza e conformità"
          }
        }
      ]
    }
  }
}
```

- `tipo`: `single` (una correcta) o `multi` (varias correctas; el badge indica cuántas elegir).
- `respuesta_correcta` es siempre un array, incluso en preguntas de opción única.
- Todos los campos de texto (`titulo`, `descripcion`, `enunciado`, `opciones`, `explicacion` y `dominio`) deben existir en `en`, `es` e `it`.
- `dominio` se usa para el desglose de resultados.
- `aprobado_pct` es opcional; si no se indica, se usa 70.
- Los nombres de servicios AWS se mantienen en inglés en los tres idiomas.
- Los colores, duraciones y contadores del panel se calculan desde el JSON.

La app valida el JSON al cargar y muestra un error legible si falta un campo, hay IDs duplicados o una respuesta no existe entre las opciones.

## Progreso guardado

Claves de `localStorage` con versión:

- `cloudprep:v2:session:{CERT}:{simulacro}`
- `cloudprep:v2:history`
- `cloudprep:lang` (idioma elegido: `en`, `es` o `it`)

El panel incluye **Borrar progreso guardado** para eliminar todo el historial de este navegador.

## Estilos

`assets/css/app.css` está compilado a partir de `src/input.css` con la configuración de `tailwind.config.js`, que replica exactamente los tokens del diseño original. Si cambias clases de Tailwind en el HTML o JavaScript, vuelve a compilar:

```bash
npm install
npm run build:css
```

Para desarrollo con recarga de estilos:

```bash
npm run watch:css
```

Las fuentes (Google Fonts) y los iconos (Material Symbols) se cargan por CDN, igual que en el diseño original.

## Publicar en GitHub Pages

1. Crea un repositorio y sube el contenido de esta carpeta a la rama `main`.
2. En GitHub: **Settings → Pages → Build and deployment**.
3. Elige **Deploy from a branch**, rama `main` y carpeta `/ (root)`.
4. Guarda. La app quedará disponible en `https://TU_USUARIO.github.io/TU_REPO/`.

El archivo `.nojekyll` evita que Jekyll procese los archivos estáticos. Las rutas son relativas y el router usa `#`, por lo que no hacen falta reglas de reescritura ni configuración extra.

También se incluye un workflow opcional en `.github/workflows/deploy.yml` que publica automáticamente en cada push a `main`. Para usarlo, en **Settings → Pages → Source** selecciona **GitHub Actions**.
