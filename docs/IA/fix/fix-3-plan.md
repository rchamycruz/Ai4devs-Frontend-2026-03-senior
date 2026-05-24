# Fix Plan 3 — Cuatro issues reportados post-lanzamiento

**Fecha:** 2026-05-24  
**Ramas git:** una por issue (commits atómicos con rollback independiente)

---

## Diagnóstico General

### Issue 1 — Solo 2 posiciones en /positions

**Causa:** El seed (`backend/prisma/seed.ts`) solo crea 2 posiciones.  
La expectativa del usuario era 3. El seed es correcto pero incompleto para demo.  
**Fix:** Añadir posición 3 al seed y volver a ejecutarlo (con upsert/idempotente).  
**Rama:** `fix/fix-3-db-seed`

---

### Issue 2 — /positions/2 (Data Scientist) aparece en blanco

**Causa raíz 1:** `interviewFlow2` no tiene `interviewSteps` creados en el seed.  
La API retorna `"interviewSteps": []` para posición 2.  
`PositionKanban` mapea 0 columnas → Row vacío → pantalla en blanco.

**Causa raíz 2:** `PositionKanban.tsx` no tiene estado vacío cuando `columns.length === 0`.  
Incluso si hubiera columnas pero 0 candidatos en total, no hay mensaje de posición sin candidatos.

**Fix parte A:** Corregir seed — crear interviewSteps para interviewFlow2.  
**Fix parte B:** Añadir en PositionKanban:
- Si `columns.length === 0`: mensaje "Este proceso no tiene etapas configuradas aún."
- Si `columns` tiene etapas pero todos tienen 0 candidatos: mensaje "No hay candidatos en este proceso actualmente."  
**Rama:** `fix/fix-4-kanban-empty-state`

---

### Issue 3 — IDs secuenciales expuestos en URL (/positions/1, /positions/2)

**Investigación:** Enviada a agente de seguridad (ver `docs/IA/fix/security-analysis.md`).  
**Riesgo preliminar:** IDOR (Insecure Direct Object Reference) — sin autenticación en el backend,
cualquier persona con la URL puede enumerar y acceder a todos los recursos.  
**Fix (sujeto al análisis de seguridad):** Plan de remediación en rama separada.  
**Rama:** `security/fix-5-id-exposure`

---

### Issue 4 — Botón "Editar" solo muestra un alert

**Causa:** `Positions.tsx` tiene `onClick={() => alert(...)}` como placeholder.  
No existe componente `EditPosition.tsx` ni ruta `/positions/:id/edit`.  
**Fix:** Crear interfaz de edición de posición.  
**Rama:** `feature/edit-position`

---

## Plan de Implementación por Rama

### RAMA 1: `fix/fix-3-db-seed`
**Objetivo:** 3 posiciones en /positions

**Archivos a modificar:**
- `backend/prisma/seed.ts` — añadir position3 (Product Designer, status Open)

**Criterios de aceptación:**
- `GET /position/` retorna 3 posiciones
- Seed es idempotente: no falla si se ejecuta dos veces (usar upsert o verificar existencia)

**Tests:** No requiere nuevos tests (seed no es código testeable unitariamente)

---

### RAMA 2: `fix/fix-4-kanban-empty-state`
**Objetivo:** Kanban muestra estados vacíos apropiados

**Archivos a modificar:**
- `backend/prisma/seed.ts` — crear interviewSteps para interviewFlow2 (Data Scientist)
  - Step 1: "CV Screening" (orderIndex 1)
  - Step 2: "Technical Assessment" (orderIndex 2)  
  - Step 3: "Final Interview" (orderIndex 3)
- `frontend/src/components/PositionKanban.tsx` — añadir 2 estados vacíos:
  1. `columns.length === 0` → Alert info "Este proceso aún no tiene etapas configuradas."
  2. Todos los candidatos suman 0 → Badge visible en header con "Sin candidatos en este proceso"

**Criterios de aceptación:**
- /positions/2 muestra columnas (no en blanco)
- Si una posición sin pasos: muestra alerta descriptiva (no pantalla en blanco)
- Las columnas vacías muestran "Sin candidatos" (ya implementado por columna)

**Tests a actualizar:**
- `frontend/src/components/PositionKanban.test.tsx` — añadir test de estado sin columnas

---

### RAMA 3: `security/fix-5-id-exposure`
**Objetivo:** Análisis + plan de remediación para IDs secuenciales

**Archivos a crear:**
- `docs/IA/fix/security-analysis.md` — reporte del agente de seguridad

**Implementación (condicional al análisis):**
Si se recomienda UUID:
- `backend/prisma/schema.prisma` — cambiar `id` a UUID en modelos Position (y posiblemente otros)
- `backend/prisma/migrations/` — nueva migración
- `backend/src/routes/positionRoutes.ts` — cambiar `parseInt` a `string` UUID
- `frontend/src/services/positionService.ts` — cambiar tipos `number` a `string` para positionId
- `frontend/src/App.js` — rutas no cambian (`:id` ya acepta cualquier string)

---

### RAMA 4: `feature/edit-position`
**Objetivo:** Interfaz para editar posición

**Archivos a crear:**
- `frontend/src/components/EditPosition.tsx` — formulario de edición
  - Campos: title, status, location, applicationDeadline, description, requirements, salaryMin, salaryMax
  - Carga los datos actuales al montar (`GET /position/:id`)
  - Guarda con `PUT /position/:id`
  - Botón Cancelar → vuelve a /positions
  - Botón Guardar → guarda y vuelve a /positions con mensaje de éxito
- `frontend/src/components/EditPosition.test.tsx` — 5 tests

**Archivos a modificar:**
- `frontend/src/components/Positions.tsx` — cambiar `alert()` por `navigate('/positions/:id/edit')`
- `frontend/src/App.js` — añadir ruta `/positions/:id/edit`
- `frontend/src/services/positionService.ts` — añadir `getPositionById()` y `updatePosition()`

**Backend (si no existe GET/PUT /position/:id):**
- Verificar si existe `GET /position/:id` (actualmente solo existe con candidatos e interviewflow)
- Si no existe: añadir `GET /position/:id` (datos completos de la posición para editar)
- Si no existe: añadir `PUT /position/:id` (actualizar campos)
- `backend/src/routes/positionRoutes.ts`, `positionController.ts`, `positionService.ts`

**Criterios de aceptación:**
- Clic en "Editar" en /positions navega a /positions/:id/edit
- El formulario carga los datos actuales de la posición
- Guardar actualiza la posición y muestra confirmación
- Cancelar vuelve a /positions sin cambios
- Validaciones: título y estado son obligatorios
- Tests pasan (máx 5 por componente/servicio)

---

## Orden de Ejecución

```
RAMA 1 (fix-3-db-seed)           → independiente, merge rápido
RAMA 2 (fix-4-kanban-empty-state) → independiente de RAMA 1
RAMA 3 (security/analysis)        → análisis primero, implementación sujeta a aprobación
RAMA 4 (feature/edit-position)    → después de RAMA 1 (necesita endpoints backend)
```

## Checklist General

- [ ] RAMA 1: 3 posiciones en DB, GET /position/ retorna 3
- [ ] RAMA 2: /positions/2 muestra columnas; estado vacío si sin etapas
- [ ] RAMA 3: security-analysis.md creado, plan de remediación documentado
- [ ] RAMA 4: EditPosition.tsx funcional, ruta /positions/:id/edit, tests pasan
- [ ] Backend tests: todos pasan (npx jest en backend/)
- [ ] Frontend tests: todos pasan (npx jest en frontend/)
- [ ] Smoke tests: GET /position/ → 3 posiciones; GET /position/2/interviewflow → steps
