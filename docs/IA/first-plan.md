# First Plan — LTI Talent Tracking System

**Fecha:** 2026-05-24  
**Proyecto:** LTI - Sistema de Seguimiento de Talento (ATS)  
**Stack:** React (TypeScript) + Express (TypeScript) + Prisma + PostgreSQL  
**Objetivo general:** Analizar el proyecto, documentarlo, crear los agentes de IA y preparar el pipeline de implementación del requerimiento Kanban de posiciones.

---

## Contexto del Proyecto (resumen rápido)

- **Frontend:** React 18 + TypeScript, Create React App, Bootstrap 5 / React-Bootstrap, React Router DOM v6. Sin tests unitarios de frontend activos. Componentes: `AddCandidateForm`, `FileUploader`, `Positions`, `RecruiterDashboard`. Servicios: `candidateService.js`.
- **Backend:** Express + TypeScript, arquitectura DDD (application / domain / infrastructure / presentation / routes), Prisma ORM + PostgreSQL. Tests Jest en `candidateService`, `candidateController`, `positionService`, `positionController`.
- **Documentación existente:** `ManifestoBuenasPracticas.md`, `ModeloDatos.md`, `api-spec.yaml`.
- **Requerimiento:** Interfaz Kanban para visualizar y gestionar candidatos de una posición (drag & drop de etapas).

---

## Regla Permanente (no es una fase)

> **Registro obligatorio:** Todo prompt —del usuario, del orchestator, o de cualquier sub-agente— se registra inmediatamente en `prompts/prompts-RACC.md`. Esta regla es no negociable y ocurre en paralelo a cualquier otra acción.

---

## Fases del Plan

### Fase 1 — Análisis del Código
- [ ] Leer y analizar estructura frontend: `frontend/src/`, `package.json`, componentes, servicios, rutas, configuración de tests.
- [ ] Leer y analizar estructura backend: `backend/src/`, `package.json`, capas DDD, rutas, tests, `ManifestoBuenasPracticas.md`, `api-spec.yaml`.

### Fase 2 — Documentación de Análisis
- [ ] Escribir **`docs/IA/frontend-analysis.md`**: resumen del proyecto frontend, estructura de carpetas, patrones de diseño (componentes funcionales, hooks), buenas prácticas observadas, estado de tests, metodologías.
- [ ] Escribir **`docs/IA/backend-analysis.md`**: resumen del proyecto backend, estructura DDD, buenas prácticas (manifesto), estado de tests (Jest + ts-jest), metodologías.

### Fase 3 — Creación / Actualización de Agentes en `.github/agents/`

Todos los agentes siguen el formato YAML frontmatter + Markdown de GitHub Copilot.

| Agente | Archivo | Modelo | Rol |
|--------|---------|--------|-----|
| **orchestator** | `orchestator.agent.md` | claude-opus-4.6 (fallback: sonnet 4.6) | Coordinador principal; agente por defecto en chat/CLI |
| **implementation-planner** | `implementation-planner.agent.md` | claude-opus-4.6 (fallback: sonnet 4.6) | Lee request.md, genera prd-draft.md con reqs enumerados |
| **frontend-expert** | `frontend-expert.agent.md` | claude-sonnet-4.6 | Implementa cambios en el frontend según prd-final.md |
| **backend-expert** | `backend-expert.agent.md` | claude-sonnet-4.6 | Apoya en cambios de backend cuando lo solicita el frontend-expert |
| **test-specialist** | `test-specialist.agent.md` | claude-sonnet-4.6 | Escribe/revisa tests unitarios y de integración |

**Permisos comunes a todos los agentes:**
- `tools: ["read", "search", "edit", "execute"]`
- Regla de no romper código existente
- Auto-prueba y auto-análisis obligatorio
- Registro de prompts en `prompts-RACC.md`

**El orchestator** debe estar configurado para ser el agente por defecto (`applyTo: "**"`) y coordinar el flujo hacia los sub-agentes.

### Fase 4 — Pipeline de Requerimiento (orquestado por orchestator)

El **orchestator** es quien decide el flujo y delega a los sub-agentes apropiados. No se llama directamente a implementation-planner; es el orchestator quien, al recibir la solicitud, determina que debe invocar a implementation-planner para generar el plan.

```
Usuario → orchestator
    orchestator → implementation-planner (lee request.md → genera prd-draft.md)
    prd-draft.md  ← REVISIÓN USUARIO
    orchestator → (si aprobado) genera prd-final.md (con criterios de aceptación + tests + checklist)
    orchestator → frontend-expert (lee prd-final.md + frontend-analysis.md → implementa)
    orchestator → test-specialist (si se necesitan tests adicionales)
    orchestator → backend-expert (si frontend-expert necesita apoyo de backend)
    ↓
Tests unitarios + integración + compilación
    ↓
post-implementation.md
```

**Requerimiento del Kanban (resumen de request.md):**
- Vista `/positions/:id` con columnas = fases del proceso de entrevista
- Tarjetas de candidatos con nombre completo y puntuación media
- Drag & drop para mover candidatos entre fases (llama a `PUT /candidates/:id/stage`)
- Botón "volver" al listado de posiciones
- Responsive (móvil: columnas en vertical)
- APIs: `GET /positions/:id/interviewFlow`, `GET /positions/:id/candidates`, `PUT /candidates/:id/stage`

### Fase 5 — Post-implementación
- [ ] Crear **`docs/IA/post-implementation.md`** con:
  - Prueba final de todo lo requerido
  - Plan de implementación/despliegue
  - Checklist de validación completa

---

## Consideraciones Globales (aplican a todos los agentes)

1. **NO romper ni modificar código existente** sin justificación explícita.
2. **Buenas prácticas:** DDD, TDD, BDD, KISS, CUPID según corresponda.
3. **Tests:** Máximo 5 unitarios por componente/servicio, con casos borde.
4. **Commits atómicos:** implementation-planner desglosará en requerimientos enumerados para ramas independientes con posibilidad de rollback.
5. **Compilación obligatoria:** Al final de cada cambio funcional, correr `npm test` + `npm run build` en frontend y backend.
6. **Contexto explícito:** Los prompts deben incluir contexto (dado que eres un LLM con acceso al código...).
7. **Ejemplos I/O:** Cada solicitud debe incluir ejemplos de input y output.
8. **Registro:** Todo prompt se registra en `prompts/prompts-RACC.md`.

---

## Archivos a Crear/Modificar

| Archivo | Acción | Fase |
|---------|--------|------|
| `prompts/prompts-RACC.md` | Actualizar con CADA prompt (regla permanente) | Siempre |
| `docs/IA/frontend-analysis.md` | Rellenar con análisis | 2 |
| `docs/IA/backend-analysis.md` | Rellenar con análisis | 2 |
| `.github/agents/orchestator.agent.md` | Crear contenido completo | 3 |
| `.github/agents/implementation-planner.agent.md` | Crear contenido completo | 3 |
| `.github/agents/frontend-expert.agent.md` | Crear contenido completo | 3 |
| `.github/agents/backend-expert.agent.md` | Crear contenido completo | 3 |
| `.github/agents/test-specialist.agent.md` | Crear contenido completo | 3 |
| `docs/IA/prd-draft.md` | Generado por implementation-planner | 4 |
| `docs/IA/prd-final.md` | Aprobado por usuario | 4 |
| `frontend/src/components/PositionKanban.tsx` | Nuevo componente | 5 |
| `frontend/src/services/positionService.ts` | Nuevo servicio | 5 |
| `docs/IA/post-implementation.md` | Crear | 5 |
