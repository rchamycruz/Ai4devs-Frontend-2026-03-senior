# PRD Final — Kanban Board de Candidatos por Posición

**Fecha:** 2026-05-24  
**Generado por:** orchestator  
**Basado en:** `docs/IA/prd-draft.md` aprobado  
**Estado:** APROBADO — listo para implementación

---

## Contexto

El proyecto LTI es un ATS (Applicant Tracking System) full-stack:
- **Frontend:** React 18 + TypeScript, Bootstrap 5, React Router v6 en `frontend/src/`
- **Backend:** Express + TypeScript + Prisma + DDD en `backend/src/`
- **Estado actual:** Existe `/positions` con datos mock. No existe vista de detalle.

---

## Objetivo

Crear la página **Position Kanban** (`/positions/:id`) que muestre los candidatos de una posición como tablero Kanban con drag & drop para cambiar etapas.

---

## ⚠️ Datos Reales del Backend

| Endpoint | URL Real | Notas |
|----------|---------|-------|
| Flujo de entrevistas | `GET /position/:id/interviewflow` | Retorna `{ interviewFlow: { positionName, interviewFlow: { interviewSteps } } }` |
| Candidatos por posición | `GET /position/:id/candidates` | Retorna `[{ fullName, currentInterviewStep (name), averageScore, id, applicationId }]` |
| Actualizar etapa | `PUT /candidates/:candidateId` | Body: `{ applicationId: string, currentInterviewStep: string (stepId) }` |

---

## Requerimientos con Criterios de Aceptación Formales

### REQ-001: Servicio de posiciones en frontend
- **Archivo:** `frontend/src/services/positionService.ts`
- **Input/Output:**
  ```typescript
  // Input
  getInterviewFlow(positionId: 1)
  // Output
  { positionName: "Senior Backend Engineer", interviewFlow: { interviewSteps: [{id, name, orderIndex}] } }
  
  // Input
  getCandidatesByPosition(positionId: 1)
  // Output
  [{ fullName: "Jane Smith", currentInterviewStep: "Technical Interview", averageScore: 4, id: 1, applicationId: 1 }]
  
  // Input
  updateCandidateStage(candidateId: 1, applicationId: 1, interviewStepId: 3)
  // Output
  { message: "Candidate stage updated successfully" }
  ```
- **Criterios de aceptación (BDD):**
  - **Given** positionId válido **When** llamo getInterviewFlow **Then** retorna objeto con positionName y array interviewSteps
  - **Given** positionId inválido **When** llamo getInterviewFlow **Then** lanza Error con mensaje descriptivo
  - **Given** llamada exitosa de updateCandidateStage **When** API responde 200 **Then** retorna objeto con message
  - Todas las funciones usan `process.env.REACT_APP_API_URL || 'http://localhost:3010'`
  - No hay URLs hardcodeadas
- **Tests unitarios (máx 5, con mocks fetch):**
  1. getInterviewFlow retorna datos parseados correctamente
  2. getCandidatesByPosition retorna array de candidatos
  3. updateCandidateStage llama a la URL correcta con body correcto
  4. Error HTTP (404/500) lanza Error con mensaje
  5. Error de red lanza Error con mensaje

### REQ-002: Componente PositionKanban
- **Archivo:** `frontend/src/components/PositionKanban.tsx`
- **Input/Output:**
  ```
  Input: URL /positions/1 (positionId extraído de useParams)
  
  Output renderizado:
  ← Senior Backend Engineer
  ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
  │Initial Screening│ │Tech Interview   │ │Manager Interview│
  │─────────────────│ │─────────────────│ │─────────────────│
  │ Carlos García   │ │ Jane Smith      │ │ John Doe        │
  │ ⭐ Sin puntuac. │ │ ⭐ 4.0          │ │ ⭐ 5.0          │
  └─────────────────┘ └─────────────────┘ └─────────────────┘
  ```
- **Criterios de aceptación (BDD):**
  - **Given** positionId=1 **When** componente monta **Then** muestra "Senior Backend Engineer" en título
  - **Given** API retorna 3 interviewSteps **When** renderiza **Then** muestra 3 columnas
  - **Given** candidato en "Technical Interview" **When** renderiza **Then** tarjeta aparece en columna "Technical Interview"
  - **Given** averageScore=0 **When** renderiza tarjeta **Then** muestra "Sin puntuación" o equivalente amigable
  - **Given** columna sin candidatos **When** renderiza **Then** muestra columna con texto "Sin candidatos"
  - **Given** API retorna error **When** renderiza **Then** muestra mensaje de error visible
  - **Given** usuario en móvil (<768px) **When** renderiza **Then** columnas apiladas verticalmente
  - Botón/flecha de volver navega a `/positions`
- **Tests unitarios (máx 5):**
  1. Renderiza título de la posición correctamente
  2. Muestra una columna por interviewStep
  3. Candidatos aparecen en la columna correcta
  4. Muestra estado de error cuando API falla
  5. Muestra "Sin candidatos" en columna vacía

### REQ-003: Ruta `/positions/:id` en App.js
- **Archivo:** `frontend/src/App.js` (cambio mínimo)
- **Input/Output:**
  ```javascript
  // Input: navegar a /positions/1
  // Output: renderiza <PositionKanban /> con positionId=1
  ```
- **Criterios de aceptación:**
  - `/positions` sigue funcionando (listado, no roto)
  - `/positions/1` renderiza PositionKanban
  - Import de PositionKanban añadido
- **Tests:** Validado por tests del componente y build exitoso

### REQ-004: Drag & Drop entre columnas
- **Archivo:** `frontend/src/components/PositionKanban.tsx` (modificar)
- **Input/Output:**
  ```
  Input: usuario arrastra tarjeta de Carlos García (applicationId:2, candidateId:3)
         desde columna "Initial Screening" (stepId:1)
         hacia columna "Technical Interview" (stepId:2)
  
  Output: 
    1. Tarjeta se mueve visualmente a "Technical Interview"
    2. API call: PUT /candidates/3 { applicationId: "2", currentInterviewStep: "2" }
    3. Si error: tarjeta vuelve a posición original + toast de error
  ```
- **Criterios de aceptación (BDD):**
  - **Given** candidato en columna A **When** se arrastra a columna B **Then** se llama PUT /candidates/:id con datos correctos
  - **Given** candidato en columna A **When** se suelta en misma columna A **Then** NO se llama a la API
  - **Given** API retorna error **When** se intenta mover **Then** tarjeta vuelve a posición original
  - **Given** drag en curso **When** tarjeta se arrastra **Then** feedback visual (opacidad reducida)
  - Implementado con HTML5 Drag & Drop API nativa (sin dependencias extra)
- **Tests unitarios (máx 5):**
  1. updateCandidateStage se llama con parámetros correctos al soltar en nueva columna
  2. No se llama API al soltar en misma columna
  3. Estado revierte si API retorna error
  4. La tarjeta aparece en la columna destino después del drop exitoso
  5. El estado de dragging se limpia después del drop

---

## Checklist de Implementación

### REQ-001 — positionService.ts
- [ ] Función `getInterviewFlow(positionId)` creada y tipada
- [ ] Función `getCandidatesByPosition(positionId)` creada y tipada
- [ ] Función `updateCandidateStage(candidateId, applicationId, interviewStepId)` creada y tipada
- [ ] Interfaces TypeScript definidas (InterviewStep, CandidateCard, etc.)
- [ ] Tests creados y pasan

### REQ-002 — PositionKanban.tsx
- [ ] Componente creado con useParams para extraer positionId
- [ ] Muestra título de posición con botón ← volver
- [ ] Columnas dinámicas según interviewSteps
- [ ] Tarjetas con fullName y averageScore
- [ ] Estado loading/error implementado
- [ ] Responsive (Bootstrap xs=12)
- [ ] Tests creados y pasan

### REQ-003 — App.js
- [ ] Import de PositionKanban añadido
- [ ] Ruta `/positions/:id` añadida
- [ ] Ruta `/positions` no rota

### REQ-004 — Drag & Drop
- [ ] onDragStart, onDragOver, onDrop implementados
- [ ] API llamada solo al cambiar columna
- [ ] Rollback en caso de error
- [ ] Feedback visual durante drag

### Validación Final
- [ ] `cd frontend && npm test` → todos los tests pasan
- [ ] `cd frontend && npm run build` → compila sin errores
- [ ] `cd backend && npm test` → tests existentes no rotos
- [ ] `cd backend && npm run build` → compila sin errores
- [ ] Vista responsive verificada
