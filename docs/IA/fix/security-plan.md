# Plan de Seguridad — Fix-5: Exposición de IDs Secuenciales

## Resumen del Análisis

El agente de seguridad realizó un análisis completo del codebase y encontró una vulnerabilidad **CVSS 9.1 CRÍTICA** por IDOR (Insecure Direct Object Reference) combinada con la **ausencia total de autenticación**.

Reporte completo: [`docs/IA/fix/security-analysis.md`](./security-analysis.md)

---

## Hallazgos por Severidad

### 🔴 CRÍTICO — Implementado en esta rama
| # | Hallazgo | Archivo | Estado |
|---|----------|---------|--------|
| C1 | Credenciales de BD hardcodeadas en schema.prisma | `backend/prisma/schema.prisma:14` | ✅ Corregido |
| C2 | `.gitignore` tenía `.env` comentado (no ignorado) | `.gitignore:3` | ✅ Corregido |

### 🟠 ALTO — Plan documentado, pendiente de aprobación
| # | Hallazgo | Descripción |
|---|----------|-------------|
| A1 | Sin autenticación en ningún endpoint | Cualquier cliente HTTP puede leer/escribir todos los datos |
| A2 | IDs secuenciales en URLs — IDOR | `GET /positions/1` → enumerar hasta N en minutos |
| A3 | Puerto BD expuesto en Docker | Ahora limitado a `127.0.0.1` (parcialmente corregido) |

### 🟡 MEDIO — Deuda técnica registrada
| # | Hallazgo | Descripción |
|---|----------|-------------|
| M1 | Mensajes de error internos al cliente | Stack traces y errores de BD en responses HTTP |
| M2 | Sin rate limiting | Enumerar 1000 candidatos en segundos |

---

## Cambios implementados en esta rama

### 1. `backend/prisma/schema.prisma`
```diff
- url = "postgresql://LTIdbUser:D1ymf8wyQEGthFR1E9xhCq@localhost:5432/LTIdb"
+ url = env("DATABASE_URL")
```
La contraseña `D1ymf8wyQEGthFR1E9xhCq` estaba hardcodeada en un archivo versionado. Ahora se lee de `backend/.env` (que sigue siendo funcional ya que Prisma carga `.env` automáticamente).

### 2. `.gitignore`
```diff
- #**/.env   (comentado — no ignoraba nada)
+ **/.env    (activo — ignora todos los .env)
+ **/.env.local
+ **/.env.production
```

### 3. `docker-compose.yml`
```diff
- - ${DB_PORT}:5432       (expuesto en todas las interfaces de red)
+ - "127.0.0.1:${DB_PORT}:5432"  (solo accesible desde localhost)
```

### 4. `backend/.env.example` (nuevo)
Plantilla para que los desarrolladores sepan qué variables configurar sin exponer valores reales.

---

## Plan de Fases Pendientes (requieren aprobación)

### Fase 1 — Autenticación JWT (Alta Prioridad)
**Impacto:** Elimina el 90% de la superficie de ataque.
**Esfuerzo estimado:** 3-5 días

Tareas:
1. Instalar `jsonwebtoken`, `bcryptjs`, `express-rate-limit`
2. Crear modelo `User` en Prisma con roles
3. Crear endpoints `POST /auth/login` y `POST /auth/logout`
4. Crear middleware `requireAuth` y `requireRole`
5. Aplicar middleware a todas las rutas sensibles
6. Actualizar frontend para enviar `Bearer <token>` en cada request

### Fase 2 — Migrar IDs a UUID (Media Prioridad, requiere Fase 1 primero)
**Impacto:** Elimina la enumeración incluso si el auth falla.
**Esfuerzo estimado:** 2-3 días
**Decisión técnica recomendada:** UUID v7 (tiempo-ordenado, soportado por PostgreSQL 14+)

Tareas:
1. Cambiar todos los modelos de `Int @default(autoincrement())` a `String @default(uuid())`
2. Crear nueva migración Prisma
3. Re-seedear base de datos
4. Actualizar tipos en servicios backend (`number` → `string`)
5. Actualizar frontend (`parseInt` → mantener como string)
6. Actualizar tests

> ⚠️ Esta migración es destructiva (requiere `prisma migrate reset`). Solo ejecutar en dev con backup previo en producción.

### Fase 3 — Rate Limiting y Audit Logging (Baja Prioridad)
**Esfuerzo estimado:** 1 día

```typescript
import rateLimit from 'express-rate-limit';
app.use('/candidates', rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));
```

---

## Recomendación al equipo

El sistema es una **demo/prototipo educativo** con alta exposición técnica documentada. Antes de cualquier despliegue real:
1. **OBLIGATORIO:** Implementar Fase 1 (autenticación) 
2. **RECOMENDADO:** Implementar Fase 2 (UUIDs)
3. **OPCIONAL:** Fase 3 (rate limiting)

El codebase actual es válido para entornos de desarrollo local con acceso controlado. **No desplegar en producción o exponer a internet** sin completar Fase 1.
