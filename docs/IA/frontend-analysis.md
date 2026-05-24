# Frontend Analysis — LTI Talent Tracking System

**Fecha:** 2026-05-24  
**Analizado por:** GitHub Copilot (agente principal)

---

## 1. Descripción General

El frontend es una **Single Page Application (SPA)** del sistema LTI (LTI Talent Tracking), un ATS (Applicant Tracking System) para reclutadores. Permite agregar candidatos, ver posiciones disponibles y navegarlas desde un dashboard de reclutador.

---

## 2. Stack Tecnológico

| Tecnología | Versión | Propósito |
|------------|---------|-----------|
| React | 18.3.1 | Librería de UI principal |
| TypeScript | 4.9.5 | Tipado estático (parcialmente adoptado) |
| React Router DOM | 6.23.1 | Navegación SPA |
| Bootstrap | 5.3.3 | Framework CSS para estilos y grillas |
| React-Bootstrap | 2.10.2 | Componentes Bootstrap para React |
| React-Bootstrap-Icons | 1.11.4 | Iconos |
| React-Datepicker | 6.9.0 | Selector de fechas |
| Axios | (en candidateService.js) | Cliente HTTP (no declarado en package.json) |
| Create React App | 5.0.1 | Toolchain (webpack, babel, etc.) |
| Jest + Testing Library | - | Framework de tests (configurado pero sin tests activos) |

> ⚠️ **Nota:** `axios` se usa en `candidateService.js` pero no está declarado en `package.json`. La mayoría de llamadas HTTP en componentes usan `fetch` nativo. Mezcla de `.js` y `.tsx` en el mismo proyecto.

---

## 3. Estructura de Carpetas

```
frontend/
├── public/                  # Archivos estáticos (HTML raíz, favicon, etc.)
├── src/
│   ├── App.js               # Router principal (BrowserRouter + Routes) — ACTIVO
│   ├── App.tsx              # Template CRA por defecto — no utilizado en producción
│   ├── index.tsx            # Punto de entrada (ReactDOM.createRoot → App)
│   ├── App.css / index.css  # Estilos globales
│   ├── assets/
│   │   └── lti-logo.png     # Logo de la aplicación
│   ├── components/
│   │   ├── AddCandidateForm.js   # Formulario completo de candidato (educación, experiencia, CV)
│   │   ├── FileUploader.js       # Componente de upload de archivos
│   │   ├── Positions.tsx         # Listado de posiciones (datos mock, sin API real)
│   │   └── RecruiterDashboard.js # Dashboard principal con accesos rápidos
│   └── services/
│       └── candidateService.js   # Llamadas HTTP para subir CV y crear candidato
├── package.json
└── tsconfig.json
```

**Inconsistencia detectada:** `App.js` contiene el router real (importa todos los componentes), mientras `App.tsx` es el template por defecto de CRA. `index.tsx` importa `./App` que TypeScript resolvería como `App.tsx` pero en el build de CRA se usa `App.js`. Esto podría causar confusión.

---

## 4. Rutas Definidas

| Path | Componente | Descripción |
|------|------------|-------------|
| `/` | `RecruiterDashboard` | Dashboard principal |
| `/add-candidate` | `AddCandidateForm` | Formulario de creación de candidato |
| `/positions` | `Positions` | Listado de posiciones (mock) |
| `/positions/:id` | **NO EXISTE AÚN** | Vista Kanban de candidatos ← **requerimiento** |

---

## 5. Patrones de Diseño y Buenas Prácticas

### ✅ Aplicados:
- **Componentes funcionales con hooks** (`useState`, no se observan hooks personalizados aún)
- **Separación de capas:** componentes visuales vs. servicios HTTP (`services/`)
- **Bootstrap + React-Bootstrap:** consistencia visual de UI
- **React Router v6:** navegación declarativa con `Routes` y `Route`

### ⚠️ Áreas de mejora:
- **Mezcla de JS y TSX:** algunos componentes son `.js` sin tipado (AddCandidateForm, FileUploader, RecruiterDashboard, candidateService). Solo `Positions.tsx` tiene TypeScript.
- **Datos mock en `Positions.tsx`:** no conecta con la API real del backend.
- **URLs hardcoded:** `http://localhost:3010` hardcodeado en componentes y servicios (debería usar variable de entorno `REACT_APP_API_URL`).
- **Sin gestión de estado global:** no hay Context API ni Redux. Aceptable para el tamaño actual del proyecto.
- **Sin custom hooks:** la lógica de negocio podría extraerse a hooks reutilizables.

---

## 6. Tests

### Estado actual:
- **`package.json`** tiene declarado `"test": "jest --config jest.config.js"`.
- **NO hay archivos `.test.js` ni `.test.tsx`** en el directorio `frontend/src/`.
- **`@testing-library/react`** y **`@testing-library/jest-dom`** están instalados pero sin uso activo.
- No hay archivo `jest.config.js` visible en el frontend (puede faltar).

### Metodología recomendada para nuevos tests:
- **TDD/BDD** con `@testing-library/react` + `jest`
- Máximo 5 tests unitarios por componente, cubriendo casos borde
- Ejemplo de casos borde para Kanban: posición sin candidatos, candidato sin puntuación (score=0), columna sin candidatos, error de API al mover candidato

---

## 7. Metodologías Importantes

- **SPA (Single Page Application):** toda la navegación ocurre en el cliente
- **Component-Driven Development:** UI construida como árbol de componentes React
- **Separación de responsabilidades:** UI ↔ servicios HTTP
- **Bootstrap para responsive design:** grilla de 12 columnas, clases responsivas

---

## 8. Consideraciones para Nuevos Desarrollos

1. **Nuevo componente a crear:** `PositionKanban.tsx` (TypeScript) en `frontend/src/components/`
2. **Nuevo servicio a crear:** `positionService.ts` en `frontend/src/services/`
3. **Nueva ruta a agregar** en `App.js`: `/positions/:id` → `<PositionKanban />`
4. **Biblioteca recomendada para drag & drop:** HTML5 Drag & Drop API nativa (sin dependencias extra) o `react-beautiful-dnd` / `@dnd-kit/core` si se quiere mayor robustez
5. **NO modificar** los archivos existentes a menos que sea estrictamente necesario (ej. agregar ruta en App.js)
6. **Seguir el patrón existente:** componentes funcionales + hooks + Bootstrap/React-Bootstrap
7. **URL de API:** usar `process.env.REACT_APP_API_URL || 'http://localhost:3010'` para evitar hardcoding
