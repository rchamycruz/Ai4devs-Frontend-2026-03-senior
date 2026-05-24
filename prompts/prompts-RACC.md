# Registro de Prompts - RACC

## [2026-05-24] Prompt #1 — Instrucción inicial del usuario (Agente Principal)

**Origen:** Usuario directo  
**Archivo fuente:** `prompts/instructions.md`

### Meta-instrucciones (permanentes):
1. Registrar cada instrucción en este archivo `prompts/prompts-RACC.md`.
2. Cuando un agente o subagente tenga una duda respecto a una instrucción, preguntar al usuario.
3. Siempre generar un plan antes de ejecutar, luego confirmar con el usuario.
4. Al finalizar la ejecución de cualquier plan, revisar que los cambios sean correctos y validar el requerimiento.

### Primera instrucción / prompt:
Crear un plan para todo lo siguiente y guardarlo en `docs/IA/first-plan.md`.

**Instrucciones del plan:**
1. Analizar el código fuente del proyecto (nivel general: estructura y lenguaje, no lógica de negocio ni estructura de tablas), backend, frontend, carpetas y archivos, incluido el README.md.
2. Escribir en `docs/IA/frontend-analysis.md` un resumen del proyecto frontend, estructura de carpetas, patrones de diseño, buenas prácticas, tests y metodologías importantes.
3. Escribir en `docs/IA/backend-analysis.md` un resumen del proyecto backend, estructura de carpetas, patrones de diseño, buenas prácticas, tests y metodologías importantes.
4. Crear sub-agentes en `.github/agents/` (backend-expert, frontend-expert, implementation-planner, orchestator, test-specialist) con formato GitHub Copilot. El orchestator es el agente por defecto. Solo implementation-planner y orchestator usan Opus 4.6 (fallback Sonnet 4.6); los demás usan Sonnet 4.6.
5. El archivo `docs/IA/request.md` contiene el requerimiento a implementar (interfaz Kanban para posiciones).
6. implementation-planner leerá `request.md` y escribirá un plan en `docs/IA/prd-draft.md`, luego el usuario lo revisará y si lo aprueba pasará a `docs/IA/prd-final.md` (con criterios de aceptación, pruebas y checklist).
7. frontend-expert leerá `prd-final.md` y `frontend-analysis.md` y ejecutará el plan, consultando a backend-expert si es necesario.

**Consideraciones:**
- Todo pasa a través del orquestador.
- NO romper ni modificar código existente.
- Usar DDD, TDD, BDD, KISS, CUPID cuando sea necesario.
- Cada agente debe AUTO PROBAR y AUTO ANALIZAR si lo realizado es correcto.
- Tests unitarios máx. 5, considerando casos borde.
- Siempre incluir ejemplos de input/output en cada solicitud.
- implementation-planner DEBE desglosar en REQUERIMIENTOS enumerados para commits atómicos.
- Al final de cada cambio funcional: correr tests unitarios + de integración + verificar que compila.
- Los prompts no asumen que el receptor conoce el contexto; añadir contexto explícito.
- Al finalizar todo, crear `docs/IA/post-implementation.md`.

---

## [2026-05-24] Prompt #2 — Orchestator → Análisis del proyecto

**Origen:** Orquestador (agente principal)  
**Acción:** Análisis del código fuente del proyecto (frontend + backend) a nivel de estructura y tecnología.  
**Archivos leídos:** README.md, frontend/package.json, backend/package.json, frontend/src/*, backend/src/*, backend/ManifestoBuenasPracticas.md  
**Resultado:** Análisis completado internamente para generar docs de análisis.

---

## [2026-05-24] Prompt #3 — Orchestator → Escribir frontend-analysis.md

**Origen:** Orquestador (agente principal)  
**Acción:** Escribir `docs/IA/frontend-analysis.md` con resumen del proyecto frontend, estructura, patrones, tests y metodologías.  
**Archivo destino:** `docs/IA/frontend-analysis.md`  
**Resultado:** Archivo creado con análisis completo del frontend.

---

## [2026-05-24] Prompt #4 — Orchestator → Escribir backend-analysis.md

**Origen:** Orquestador (agente principal)  
**Acción:** Escribir `docs/IA/backend-analysis.md` con resumen del proyecto backend, arquitectura DDD, patrones, tests y endpoints.  
**Archivo destino:** `docs/IA/backend-analysis.md`  
**Resultado:** Archivo creado. Se detectó: (1) rutas son `/position` singular no `/positions`; (2) `PUT /candidates/:id` ya está implementado.

---

## [2026-05-24] Prompt #5 — Orchestator → Crear agentes en .github/agents/

**Origen:** Orquestador (agente principal)  
**Acción:** Crear contenido de los 5 agentes con formato GitHub Copilot (YAML frontmatter + Markdown).  
**Archivos actualizados:**
- `.github/agents/orchestator.agent.md` (claude-opus-4.6, agente por defecto)
- `.github/agents/implementation-planner.agent.md` (claude-opus-4.6)
- `.github/agents/frontend-expert.agent.md` (claude-sonnet-4.6)
- `.github/agents/backend-expert.agent.md` (claude-sonnet-4.6)
- `.github/agents/test-specialist.agent.md` (claude-sonnet-4.6)

---

## [2026-05-24] Prompt #6 — Orchestator → implementation-planner: Generar prd-draft.md

**Origen:** Orquestador delegando a implementation-planner  
**Instrucción:** "Dado que eres un LLM con acceso al código del proyecto LTI, lee docs/IA/request.md, docs/IA/frontend-analysis.md y docs/IA/backend-analysis.md. Genera docs/IA/prd-draft.md con requerimientos enumerados (REQ-001 a REQ-004) para commits atómicos, con criterios de aceptación, ejemplos de I/O y tests propuestos."  
**Archivo destino:** `docs/IA/prd-draft.md`  
**Resultado:** PRD Draft creado con 4 requerimientos enumerados y checklist de implementación.

---

## [2026-05-24] Prompt #7 — Orchestator → Generar prd-final.md

**Origen:** Orquestador  
**Instrucción:** "Dado que eres un LLM con acceso al código del proyecto LTI, basado en el prd-draft.md aprobado, genera docs/IA/prd-final.md con criterios de aceptación formales en formato BDD, especificaciones de tests y checklist completo."  
**Archivo destino:** `docs/IA/prd-final.md`  
**Resultado:** PRD Final creado con 4 REQs y criterios de aceptación BDD.

---

## [2026-05-24] Prompt #8 — Orchestator → frontend-expert: REQ-001 positionService.ts

**Origen:** Orquestador delegando a frontend-expert  
**Instrucción:** "Dado que eres un LLM con acceso al código del proyecto LTI (React 18 + TypeScript, Bootstrap 5, en frontend/src/), lee docs/IA/prd-final.md REQ-001 y frontend-analysis.md. Crea frontend/src/services/positionService.ts con funciones tipadas para getInterviewFlow, getCandidatesByPosition y updateCandidateStage."  
**Archivos creados:** `frontend/src/services/positionService.ts`, `frontend/src/services/positionService.test.ts`  
**Resultado:** Servicio creado con tipos TypeScript. 5 tests pasan.

---

## [2026-05-24] Prompt #9 — Orchestator → frontend-expert: REQ-002+004 PositionKanban.tsx

**Origen:** Orquestador delegando a frontend-expert  
**Instrucción:** "Dado que eres un LLM con acceso al código del proyecto LTI, lee docs/IA/prd-final.md REQ-002 y REQ-004 y frontend-analysis.md. Crea frontend/src/components/PositionKanban.tsx con tablero Kanban, columnas dinámicas, drag & drop HTML5, responsive, loading/error states."  
**Archivos creados:** `frontend/src/components/PositionKanban.tsx`, `frontend/src/components/PositionKanban.test.tsx`  
**Resultado:** Componente creado con drag & drop. 5 tests pasan.

---

## [2026-05-24] Prompt #10 — Orchestator → frontend-expert: REQ-003 ruta App.js

**Origen:** Orquestador delegando a frontend-expert  
**Instrucción:** "Dado que eres un LLM con acceso al código del proyecto LTI, modifica frontend/src/App.js para agregar la ruta /positions/:id que renderice PositionKanban, sin romper rutas existentes."  
**Archivos modificados:** `frontend/src/App.js`  
**Resultado:** Ruta añadida. Rutas existentes no rotas.

---

## [2026-05-24] Prompt #11 — Orchestator → Configurar jest/babel para frontend

**Origen:** Orquestador  
**Instrucción:** "El frontend/package.json referencia jest.config.js que no existe. Crea la configuración de Jest con babel-jest para que los tests de TypeScript/TSX funcionen."  
**Archivos creados:** `frontend/jest.config.js`, `frontend/babel.config.js`, `frontend/__mocks__/styleMock.js`, `frontend/__mocks__/fileMock.js`  
**Resultado:** Tests corren correctamente (10/10).

---

## [2026-05-24] Prompt #12 — Orchestator → Validación final y post-implementation.md

**Origen:** Orquestador  
**Instrucción:** "Valida todos los cambios: corre tests y builds. Crea docs/IA/post-implementation.md con prueba final y plan de implementación."  
**Archivos creados:** `docs/IA/post-implementation.md`  
**Resultado:** ✅ Frontend: 10/10 tests, build OK. Backend: build OK (1 falla pre-existente no relacionada).

---

## [2026-05-24] Prompt #13 — Usuario → Corregir test fallido del backend

**Origen:** Usuario directo  
**Instrucción:** "Si falla un test como mencionas, corrígelo."  
**Problema 1:** `positionService.test.ts` esperaba `{ fullName, currentInterviewStep, averageScore }` pero el servicio retorna también `{ id, applicationId }`. Mock de `candidate` no tenía campo `id`.  
**Problema 2:** `jest.config.js` del backend no tenía `testPathIgnorePatterns` para `/dist/`, causando que Jest ejecutara los archivos `.test.js` compilados en `dist/` además de los `.test.ts` fuente.  
**Archivos modificados:**  
- `backend/src/application/services/positionService.test.ts` — añadido `id: 1` al mock de candidate, `as any` para tipo Prisma, `id` y `applicationId` a la expectativa  
- `backend/jest.config.js` — añadido `testPathIgnorePatterns: ['/node_modules/', '/dist/']`  
**Resultado:** ✅ Backend: 4/4 tests pasan. Frontend: 10/10 tests pasan.

---

## [2026-05-24] Prompt #14 — Usuario → Fix-1: Botones "Ver proceso" y "Editar" no navegan

**Origen:** Usuario directo  
**Instrucción:** "Ingresé a http://localhost:3000/positions y al hacer clic en cualquier botón de 'ver proceso' o 'editar' el sistema no hace absolutamente nada."  
**Diagnóstico (3 causas raíz):**
1. Botones en `Positions.tsx` sin `onClick` — completamente inertes
2. Tipo `Position` y `mockPositions` sin campo `id` — imposible construir ruta `/positions/:id`
3. Sin endpoint `GET /position/` en el backend — sin datos reales con IDs
**Archivos creados/modificados:**
- `docs/IA/fix/fix-1-plan.md` — plan de corrección con diagnóstico completo
- `backend/src/domain/models/Position.ts` — añadido `static async findAll()`
- `backend/src/application/services/positionService.ts` — añadido `getAllPositionsService()`
- `backend/src/presentation/controllers/positionController.ts` — añadido `getAllPositions`
- `backend/src/routes/positionRoutes.ts` — añadida ruta `GET /`
- `backend/src/application/services/positionService.test.ts` — 3 nuevos tests
- `frontend/src/services/positionService.ts` — añadido `getAllPositions()` + `PositionSummary`
- `frontend/src/services/positionService.test.ts` — 2 nuevos tests
- `frontend/src/components/Positions.tsx` — reescrito: useNavigate, onClick, fetch API real, filtros, loading/error states
- `frontend/src/components/Positions.test.tsx` — nuevo archivo con 5 tests  
**Resultado:** ✅ Backend: 7/7. Frontend: 17/17.

---

## [2026-05-24] Prompt #15 — Usuario → Fix-2: Tablas de DB no existen

**Origen:** Usuario directo  
**Instrucción:** "Al crear un candidato me aparece este error: The table `public.Candidate` does not exist in the current database."  
**Diagnóstico:** 4 migraciones Prisma nunca aplicadas. La DB `LTIdb` existía pero estaba vacía.  
**Acciones (ejecutadas por agente `apply-migrations-and-seed`):**
1. `npx prisma migrate deploy` — aplicó 4 migraciones, creó todas las tablas
2. Seed manual — insertó datos iniciales (empresa, posiciones, candidatos, etc.)  
**Archivos modificados:**
- `docs/IA/fix/fix-2-plan.md` — plan de corrección con diagnóstico completo
- `backend/package.json` — añadidos scripts `prisma:migrate`, `prisma:seed` y bloque `"prisma": { "seed": "..." }`  
**Resultado:** ✅ `GET /position/` retorna 2 posiciones reales. Backend: 7/7 tests.

---

## [2026-05-24] Prompt #16 — Usuario → Refinar agentes, revisar gaps Fix-1/Fix-2, crear nuevos agentes

**Origen:** Usuario directo  
**Instrucción:** "Revisar fix 1 y 2, más los prompts y documentación del proyecto para refinar los prompts de los agentes. Revisa si es necesario crear nuevos agentes y/o skills."  
**Análisis de gaps (lo que los agentes fallaron en detectar):**
- Fix-1: `implementation-planner` no auditó páginas existentes que enlazan a nuevas features; `frontend-expert` no verificó navegación E2E; `test-specialist` no cubrió tests de navegación con IDs reales
- Fix-2: ningún agente verificó estado de migraciones DB antes de declarar "completo"; sin agente de DB
**Archivos modificados (agente `refine-agents`):**
- `.github/agents/orchestator.agent.md` — DB State Check obligatorio, Existing Page Audit, Integration Checklist, delegación a db-admin y code-reviewer
- `.github/agents/implementation-planner.agent.md` — prereqs de DB, REQ de integración obligatorio, checklist E2E/mock/seed
- `.github/agents/frontend-expert.agent.md` — Existing Page Audit Rule, Mock Data Red Flag, verificación de navegación
- `.github/agents/backend-expert.agent.md` — DB Health Check, List Endpoint Rule, Seed Verification
- `.github/agents/test-specialist.agent.md` — Navigation Tests Rule, Mock Data Trap, smoke test pattern, contract verification
**Archivos creados:**
- `.github/agents/db-admin.agent.md` — nuevo agente para migraciones, seed y verificación de DB
- `.github/agents/code-reviewer.agent.md` — nuevo agente para auditoría de completitud: navegación, contratos API, mock data, smoke tests E2E  
**Validación final:**
- ✅ Backend: 7/7 tests
- ✅ Frontend: 17/17 tests
- ✅ Smoke tests: `GET /position/` → 2 posiciones; `/position/1/interviewflow` → 3 pasos; `/position/1/candidates` → 3 candidatos

## [2026-05-24] Prompt #17 — Fix-3: Cuatro issues post-lanzamiento (Agente Principal + subagentes)

**Origen:** Usuario directo

### Instrucción del usuario:
Resolver 4 issues: (1) solo 2 posiciones en DB, (2) kanban vacío sin mensaje, (3) análisis de seguridad de IDs secuenciales, (4) interfaz de edición de posición. Crear plan, separar en ramas Git.

**Ramas creadas y mergeadas a main:**
- ix/fix-3-db-seed — Añadió position3 (Product Designer), interviewFlow3, steps para flujos 2 y 3, applications adicionales. DB: 3 posiciones completas.
- ix/fix-4-kanban-empty-state — Empty state cuando columns=0 y cuando totalCandidates=0. 2 tests nuevos.
- eature/edit-position — EditPosition.tsx + GET/PUT /position/:id backend + tests. Botón Editar navega a /positions/:id/edit.
- security/fix-5-id-exposure — Análisis CVSS 9.1, credenciales hardcodeadas, .gitignore activado, DB port a localhost only.

**Archivos creados:**
- rontend/src/components/EditPosition.tsx — formulario completo con validación, loading/saving states, Bootstrap
- rontend/src/components/EditPosition.test.tsx — 5 tests
- docs/IA/fix/fix-3-plan.md — plan de las 4 ramas
- docs/IA/fix/security-analysis.md — análisis CVSS 9.1 del agente de seguridad
- docs/IA/fix/security-plan.md — plan de remediación en 3 fases
- ackend/.env.example — plantilla de variables de entorno

**Archivos modificados:**
- ackend/src/application/services/positionService.ts — getPositionByIdService, updatePositionService
- ackend/src/presentation/controllers/positionController.ts — getPositionById, updatePosition
- ackend/src/routes/positionRoutes.ts — GET /:id, PUT /:id
- ackend/src/application/services/positionService.test.ts — +4 tests (11 total)
- rontend/src/App.js — ruta /positions/:id/edit
- rontend/src/components/Positions.tsx — botón Editar navega en vez de alert()
- rontend/src/services/positionService.ts — getPositionById, updatePosition, PositionDetail interface
- ackend/prisma/schema.prisma — url hardcodeada → env("DATABASE_URL")
- .gitignore — .env ahora realmente ignorado
- docker-compose.yml — DB port limitado a 127.0.0.1

**Validación final:**
- ✅ Backend: 11/11 tests (4 suites)
- ✅ Frontend: 24/24 tests (4 suites)
- ✅ Seguridad: credenciales hardcodeadas corregidas, .gitignore activado
- ✅ DB: 3 posiciones con candidatos y flujos completos
