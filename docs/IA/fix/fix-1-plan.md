# Fix Plan 1 — Botones "Ver proceso" y "Editar" no navegan en /positions

**Fecha:** 2026-05-24  
**Reportado por:** Usuario  
**Síntoma:** Al hacer clic en "Ver proceso" o "Editar" en `/positions`, el sistema no hace nada. Sin errores en consola ni peticiones HTTP.

---

## Diagnóstico

### Causa Raíz 1 — Botones sin `onClick` (crítica)

**Archivo:** `frontend/src/components/Positions.tsx` — líneas 60-61

```tsx
// Estado actual: botones sin acción
<Button variant="primary">Ver proceso</Button>
<Button variant="secondary">Editar</Button>
```

Los botones están renderizados pero no tienen `onClick` ni `<Link>` que dispare ninguna acción. React-Bootstrap `<Button>` sin `onClick` ni `href` es inerte por diseño — no hay error, simplemente no ocurre nada.

---

### Causa Raíz 2 — Datos mock sin campo `id` (bloqueante)

**Archivo:** `frontend/src/components/Positions.tsx` — líneas 4-15

```tsx
type Position = {
    title: string;
    manager: string;
    deadline: string;
    status: 'Abierto' | 'Contratado' | 'Cerrado' | 'Borrador';
    // ❌ SIN CAMPO id — no se puede navegar a /positions/:id
};

const mockPositions: Position[] = [
    { title: 'Senior Backend Engineer', ... },  // ❌ Sin id
    ...
];
```

Sin un `id` por posición, el botón "Ver proceso" no puede construir la ruta `/positions/:id`.

---

### Causa Raíz 3 — Sin endpoint `GET /positions` en el backend

**Estado actual del backend:**
- ✅ `GET /position/:id/candidates` — candidatos por posición  
- ✅ `GET /position/:id/interviewflow` — flujo de entrevistas  
- ❌ `GET /positions` — **no existe** — no hay forma de obtener el listado real de posiciones con sus IDs desde la DB

El modelo `Position` en `backend/src/domain/models/Position.ts` tiene `findOne(id)` pero no tiene método `findAll()`.

---

## Impacto

| Problema | Impacto |
|---------|---------|
| Botones sin `onClick` | Flujo completo roto — usuario no puede llegar al Kanban |
| Mock sin `id` | Navegación imposible aunque se añada `onClick` |
| Sin `GET /positions` | Con mock+IDs funciona para demo; sin endpoint real los datos son siempre los mismos 3 hardcodeados |

---

## Plan de Corrección

### FIX-001 — Backend: Endpoint `GET /positions` *(necesario para datos reales)*

- **Rama:** `fix/fix-001-get-positions-endpoint`
- **Archivos a crear/modificar:**
  - `backend/src/domain/models/Position.ts` — añadir método estático `findAll()`
  - `backend/src/application/services/positionService.ts` — añadir `getAllPositionsService()`
  - `backend/src/presentation/controllers/positionController.ts` — añadir `getAllPositions()`
  - `backend/src/routes/positionRoutes.ts` — añadir ruta `GET /`
- **Input:** `GET /position/` (sin parámetros)
- **Output esperado:**
  ```json
  [
    {
      "id": 1,
      "title": "Senior Backend Engineer",
      "status": "Open",
      "location": "Remote",
      "applicationDeadline": "2024-12-31"
    },
    ...
  ]
  ```
- **Criterios de aceptación:**
  - `GET /position/` devuelve array con todas las posiciones de la DB
  - Cada posición incluye al menos `id`, `title`, `status`, `applicationDeadline`
  - Si no hay posiciones, retorna `[]`
  - Error de DB retorna 500 con mensaje

---

### FIX-002 — Frontend: Actualizar `Positions.tsx` con navegación y datos reales

- **Rama:** `fix/fix-002-positions-navigation`
- **Depende de:** FIX-001 (para datos reales) — pero puede implementarse antes con mock+IDs
- **Archivos a modificar:** `frontend/src/components/Positions.tsx`
- **Cambios necesarios:**
  1. Añadir campo `id` al tipo `Position` y a los datos mock (como fallback)
  2. Importar `useNavigate` de `react-router-dom`
  3. Añadir `onClick={() => navigate(\`/positions/\${position.id}\`)}` al botón "Ver proceso"
  4. (Opcional) Conectar al endpoint `GET /position/` real usando `useEffect` + `fetch`
  5. (Opcional) Definir comportamiento del botón "Editar" (stub o navegación a `/positions/:id/edit`)
- **Input ejemplo:**
  ```
  Usuario hace clic en "Ver proceso" de "Senior Backend Engineer" (id: 1)
  ```
- **Output esperado:**
  ```
  Navegación a /positions/1 → renderiza PositionKanban para posición 1
  ```
- **Criterios de aceptación:**
  - "Ver proceso" navega a `/positions/:id` correctamente
  - "Editar" muestra al menos un placeholder o alerta (no queda inerte)
  - La navegación usa `useNavigate` de React Router (no recarga la página)
  - Los datos de posición incluyen `id` en todos los casos

---

## Secuencia de Implementación

```
FIX-001 (backend endpoint GET /positions)
         ↓
FIX-002a (frontend: añadir id a mock + onClick en botones)  ← implementable YA, sin esperar FIX-001
         ↓
FIX-002b (frontend: conectar a API real para reemplazar mock) ← requiere FIX-001
```

> **Nota:** FIX-002a puede hacerse inmediatamente y ya soluciona el síntoma reportado. FIX-001 + FIX-002b son la solución completa con datos reales de la DB.

---

## Archivos a Crear/Modificar

| Archivo | Cambio | FIX |
|---------|--------|-----|
| `backend/src/domain/models/Position.ts` | Añadir `static async findAll()` | FIX-001 |
| `backend/src/application/services/positionService.ts` | Añadir `getAllPositionsService()` | FIX-001 |
| `backend/src/presentation/controllers/positionController.ts` | Añadir `getAllPositions()` | FIX-001 |
| `backend/src/routes/positionRoutes.ts` | Añadir `router.get('/', getAllPositions)` | FIX-001 |
| `frontend/src/components/Positions.tsx` | Añadir `id`, `useNavigate`, `onClick`, fetch API | FIX-002 |
| `frontend/src/services/positionService.ts` | Añadir `getAllPositions()` | FIX-002b |

---

## Tests a Actualizar/Crear

| Test | Tipo | Descripción |
|------|------|-------------|
| `backend/.../positionService.test.ts` | Unit | Test para `getAllPositionsService()` (máx 5 casos) |
| `backend/.../positionController.test.ts` | Unit | Test para `GET /position/` controller |
| `frontend/.../Positions.test.tsx` | Unit | Renderiza lista, navega al hacer clic en "Ver proceso" |

---

## Checklist

- [x] FIX-001: `Position.findAll()` implementado
- [x] FIX-001: `getAllPositionsService()` implementado y testeado
- [x] FIX-001: Controller `getAllPositions` implementado
- [x] FIX-001: Ruta `GET /position/` añadida
- [x] FIX-002a: Campo `id` añadido (datos reales de API, sin mock)
- [x] FIX-002a: `useNavigate` + `onClick` en botón "Ver proceso"
- [x] FIX-002b: Fetch a `GET /position/` reemplaza mock data
- [x] Frontend: `npm test` pasa — 17/17 tests ✅
- [x] Frontend: TypeScript compila sin errores ✅
- [x] Backend: `npm test` pasa — 7/7 tests ✅
- [x] Backend: TypeScript compila sin errores ✅
- [x] Verificado: `Positions.tsx` usa `useNavigate` + `onClick` → navega al Kanban
