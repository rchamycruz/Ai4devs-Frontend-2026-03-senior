# PRD Draft — Kanban Board de Candidatos por Posición

**Fecha:** 2026-05-24  
**Generado por:** implementation-planner (via orchestator)  
**Requerimiento fuente:** `docs/IA/request.md`  
**Contexto analizado:** `docs/IA/frontend-analysis.md`, `docs/IA/backend-analysis.md`

---

## Contexto

El proyecto LTI es un ATS (Applicant Tracking System) full-stack con:
- **Frontend:** React 18 + TypeScript, Bootstrap 5, React Router v6, en `frontend/src/`
- **Backend:** Express + TypeScript + Prisma + DDD, en `backend/src/`
- **Estado actual del frontend:** Existe la página `/positions` con datos mock (sin API). No existe la vista de detalle de posición.

---

## Objetivo

Crear la página **Position Kanban** (`/positions/:id`) que muestre los candidatos de una posición como tarjetas en un tablero Kanban. Cada columna representa una fase del proceso de entrevista. Los candidatos pueden arrastrarse entre columnas para actualizar su etapa.

---

## ⚠️ Discrepancias Detectadas (Backend vs. request.md)

| request.md dice | Código real del backend | Acción |
|-----------------|------------------------|--------|
| `GET /positions/:id/interviewFlow` | `GET /position/:id/interviewflow` | Usar la URL real del backend |
| `GET /positions/:id/candidates` | `GET /position/:id/candidates` | Usar la URL real del backend |
| `PUT /candidates/:id/stage` | `PUT /candidates/:id` (con body `applicationId` + `currentInterviewStep`) | Usar la URL real del backend |

---

## Requerimientos Enumerados

### REQ-001: Crear servicio de posiciones en el frontend
- **Rama sugerida:** `feature/req-001-position-service`
- **Descripción:** Crear `frontend/src/services/positionService.ts` con funciones tipadas para consumir los 3 endpoints del Kanban.
- **Archivos a crear:** `frontend/src/services/positionService.ts`
- **Archivos a modificar:** ninguno
- **Input ejemplo:**
  ```typescript
  getInterviewFlow(1)  // positionId = 1
  getCandidatesByPosition(1)
  updateCandidateStage(candidateId: 5, applicationId: 1, interviewStepId: 3)
  ```
- **Output esperado:**
  ```typescript
  // getInterviewFlow
  { positionName: "Senior Backend Engineer", interviewFlow: { id: 1, interviewSteps: [...] } }
  // getCandidatesByPosition
  [{ fullName: "Jane Smith", currentInterviewStep: "Technical Interview", averageScore: 4, applicationId: 1 }]
  // updateCandidateStage
  { message: "Candidate stage updated successfully", data: { id: 1, currentInterviewStep: 3, ... } }
  ```
- **Criterios de aceptación:**
  - Las 3 funciones están tipadas con interfaces TypeScript
  - Manejan errores de red y respuestas no-OK
  - Usan `process.env.REACT_APP_API_URL || 'http://localhost:3010'`
- **Tests propuestos (máx 5):**
  1. `getInterviewFlow(1)` → retorna datos con `positionName` e `interviewSteps`
  2. `getCandidatesByPosition(1)` → retorna array de candidatos
  3. `updateCandidateStage` → retorna mensaje de éxito
  4. `getInterviewFlow(999)` → lanza error cuando API retorna 404
  5. Error de red → lanza error descriptivo

---

### REQ-002: Crear componente PositionKanban
- **Rama sugerida:** `feature/req-002-kanban-component`
- **Depende de:** REQ-001
- **Descripción:** Crear `frontend/src/components/PositionKanban.tsx` que muestre el tablero Kanban con columnas dinámicas, tarjetas de candidatos y botón de volver.
- **Archivos a crear:** `frontend/src/components/PositionKanban.tsx`
- **Archivos a modificar:** ninguno (la ruta se añade en REQ-003)
- **Input ejemplo:**
  ```
  URL: /positions/1
  API responde:
    - positionName: "Senior Backend Engineer"
    - interviewSteps: [Initial Screening, Technical Interview, Manager Interview]
    - candidatos: Jane Smith (Technical), Carlos García (Initial), John Doe (Manager)
  ```
- **Output esperado (renderizado):**
  ```
  ← Senior Backend Engineer
  
  [Initial Screening]    [Technical Interview]    [Manager Interview]
  ┌──────────────┐       ┌──────────────┐          ┌──────────────┐
  │ Carlos García│       │ Jane Smith   │          │ John Doe     │
  │ Score: 0 ⭐  │       │ Score: 4 ⭐  │          │ Score: 5 ⭐  │
  └──────────────┘       └──────────────┘          └──────────────┘
  ```
- **Criterios de aceptación:**
  - Se muestra el título de la posición en la parte superior
  - Hay una flecha ← a la izquierda del título para volver a `/positions`
  - Se muestran tantas columnas como fases tenga el flujo de entrevista
  - Cada tarjeta muestra nombre completo y puntuación media
  - Si la puntuación es 0, se muestra "Sin puntuación" o "0 ⭐"
  - En móvil (<768px), las columnas se apilan verticalmente (100% ancho cada una)
  - Estado de carga visible mientras se obtienen los datos
  - Estado de error visible si la API falla
- **Tests propuestos (máx 5):**
  1. Renderiza el título de la posición
  2. Muestra una columna por cada `interviewStep`
  3. Ubica cada candidato en la columna correcta según `currentInterviewStep`
  4. Muestra "Sin candidatos" cuando una columna está vacía
  5. Muestra mensaje de error cuando la API falla

---

### REQ-003: Añadir ruta `/positions/:id` en App.js
- **Rama sugerida:** `feature/req-003-add-route`
- **Depende de:** REQ-002
- **Descripción:** Modificar `frontend/src/App.js` para agregar la ruta `/positions/:id` que renderiza `PositionKanban`.
- **Archivos a modificar:** `frontend/src/App.js` (cambio mínimo: agregar 2 líneas)
- **Input ejemplo:**
  ```javascript
  // Antes: no existe ruta /positions/:id
  // Después: navegar a /positions/1 muestra PositionKanban con positionId=1
  ```
- **Output esperado:** La ruta `/positions/:id` renderiza `<PositionKanban />` correctamente.
- **Criterios de aceptación:**
  - Navegar a `/positions/1` muestra el Kanban para posición 1
  - Navegar a `/positions` sigue mostrando el listado (no roto)
  - El botón "Ver proceso" en `Positions.tsx` puede navegar a `/positions/:id` (si se conecta)
- **Tests propuestos:** No aplica para cambios de routing (se valida con test de integración E2E)

---

### REQ-004: Implementar drag & drop para mover candidatos entre columnas
- **Rama sugerida:** `feature/req-004-drag-drop`
- **Depende de:** REQ-002, REQ-001
- **Descripción:** Implementar la funcionalidad de arrastrar tarjetas de candidatos entre columnas del Kanban, llamando a `PUT /candidates/:id` cuando se suelta en una nueva columna.
- **Estrategia:** Usar HTML5 Drag & Drop API nativa (sin dependencias extra) para mantener el bundle ligero.
- **Archivos a modificar:** `frontend/src/components/PositionKanban.tsx` (añadir lógica de drag & drop)
- **Input ejemplo:**
  ```
  Usuario arrastra tarjeta de "Carlos García" (applicationId: 2) 
  desde columna "Initial Screening" (stepId: 1) 
  hacia columna "Technical Interview" (stepId: 2)
  ```
- **Output esperado:**
  ```
  1. La tarjeta se mueve visualmente a la nueva columna
  2. Se llama: PUT /candidates/[candidateId] 
     Body: { "applicationId": "2", "currentInterviewStep": "2" }
  3. Response: { "message": "Candidate stage updated successfully" }
  4. Si error: la tarjeta vuelve a la posición original + mensaje de error
  ```
- **Criterios de aceptación:**
  - Drag & drop funciona en escritorio
  - Al soltar en la misma columna no se hace llamada a la API
  - Al soltar en columna diferente se llama a `PUT /candidates/:candidateId`
  - Si la API retorna error, se revierte el movimiento y se muestra mensaje
  - Feedback visual durante el drag (opacidad reducida en tarjeta arrastrada)
- **Tests propuestos (máx 5):**
  1. `updateCandidateStage` se llama con los parámetros correctos al soltar en nueva columna
  2. No se llama `updateCandidateStage` al soltar en la misma columna
  3. El estado se revierte si la API retorna error
  4. Se muestra feedback visual (clase CSS) durante el drag
  5. El estado local se actualiza optimistamente antes de recibir la respuesta

---

## Dependencias entre Requerimientos

```
REQ-001 (positionService.ts)
    ↓
REQ-002 (PositionKanban.tsx)
    ↓
REQ-003 (agregar ruta en App.js)
    ↓
REQ-004 (drag & drop)
```

Cada REQ se puede hacer en una rama separada y mergearse en orden.

---

## Consideraciones Técnicas

1. **Sin nuevas dependencias:** usar HTML5 Drag & Drop nativo en lugar de react-beautiful-dnd o @dnd-kit (evitar cambios en package.json).
2. **TypeScript:** todos los nuevos archivos deben ser `.ts` o `.tsx` con tipos explícitos.
3. **Bootstrap responsive:** usar `Row` y `Col` de react-bootstrap con `xs={12}` para móvil (columnas en vertical).
4. **Ruta de API:** `/position/:id/...` (singular, no `/positions/`).
5. **candidateId vs applicationId:** el endpoint `PUT /candidates/:id` usa el `id` del candidato en la URL, y el `applicationId` en el body.
6. **Score 0:** candidatos sin entrevistas tienen `averageScore: 0`. Mostrar de forma amigable.

---

## Checklist de Implementación

- [ ] REQ-001: `positionService.ts` creado con 3 funciones tipadas
- [ ] REQ-001: Tests del servicio pasan
- [ ] REQ-002: `PositionKanban.tsx` creado y renderiza correctamente
- [ ] REQ-002: Tests del componente pasan
- [ ] REQ-003: Ruta `/positions/:id` añadida en `App.js`
- [ ] REQ-004: Drag & drop implementado con HTML5 API
- [ ] REQ-004: Tests de drag & drop pasan
- [ ] Frontend compila sin errores (`npm run build`)
- [ ] Backend compila sin errores (`npm run build`)
- [ ] Tests backend no fueron afectados (`npm test` en backend)
- [ ] Vista responsive verificada (columnas en vertical en móvil)
