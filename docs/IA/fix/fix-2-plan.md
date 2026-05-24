# Fix Plan 2 — Tablas de base de datos no existen (migraciones pendientes)

**Fecha:** 2026-05-24  
**Síntoma:** `Error al añadir candidato: The table 'public.Candidate' does not exist in the current database.`

## Diagnóstico

### Causa Raíz — Migraciones Prisma nunca aplicadas

La DB `LTIdb` existe y acepta conexiones, pero estaba vacía.
`npx prisma migrate status` reportó 4 migraciones pendientes sin aplicar:

- 20240528082702_
- 20240528085016_
- 20240528110522_
- 20240528140846_

Ninguna tabla existía en el esquema `public`.

## Impacto

Todas las operaciones sobre la base de datos fallaban con
"Table does not exist": crear candidato, listar posiciones, ver Kanban.

## Plan de Corrección

### FIX-2-001 — Aplicar migraciones pendientes
```
cd backend && npx prisma migrate deploy
```
Aplica las 4 migraciones en orden. No destruye datos existentes.

### FIX-2-002 — Cargar datos iniciales (seed)
```
npm run prisma:seed
```
Carga datos de prueba para que GET /position/ retorne resultados reales.

### FIX-2-003 — Añadir scripts seed a package.json
Añadidos scripts "prisma:migrate", "prisma:seed" y bloque "prisma.seed"
para que `npx prisma db seed` funcione correctamente en el futuro.

## Resultado de la ejecución (2026-05-24)

### Migraciones aplicadas
- 20240528082702_ ✅
- 20240528085016_ ✅
- 20240528110522_ ✅
- 20240528140846_ ✅

### Tablas creadas
Application, Candidate, Company, Education, Employee, Interview,
InterviewFlow, InterviewStep, InterviewType, Position, Resume,
WorkExperience, _prisma_migrations

### Datos semilla cargados
- 1 empresa (LTI)
- 2 flujos de entrevistas
- 2 posiciones (Senior Full-Stack Engineer, Data Scientist)
- 3 candidatos, 3 educaciones, 3 experiencias, 3 resumes
- 3 tipos de entrevista, 3 pasos de entrevista
- 2 empleados, 4 aplicaciones, 3 entrevistas

### Verificación
`GET http://localhost:3010/position/` retorna:
- Senior Full-Stack Engineer
- Data Scientist

## Checklist

- [x] FIX-2-001: prisma migrate deploy ejecutado — 4 migraciones aplicadas
- [x] FIX-2-002: Seed ejecutado — 13 tipos de registros insertados
- [x] FIX-2-003: Scripts prisma:migrate y prisma:seed añadidos a package.json
- [x] FIX-2-003: Verificado GET /position/ retorna 2 posiciones reales
- [ ] Verificado en browser: POST /candidates crea candidato correctamente
