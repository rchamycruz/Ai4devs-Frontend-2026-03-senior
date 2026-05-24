# Backend Analysis — LTI Talent Tracking System

**Fecha:** 2026-05-24  
**Analizado por:** GitHub Copilot (agente principal)

---

## 1. Descripción General

El backend es un servidor **Express** escrito en **TypeScript** que expone una REST API para el sistema LTI (Applicant Tracking System). Gestiona candidatos, posiciones, flujos de entrevistas y aplicaciones. Utiliza **Prisma** como ORM sobre **PostgreSQL** y sigue una arquitectura **DDD (Domain-Driven Design)**.

---

## 2. Stack Tecnológico

| Tecnología | Versión | Propósito |
|------------|---------|-----------|
| Node.js + Express | 4.19.2 | Framework HTTP |
| TypeScript | 4.9.5 | Tipado estático |
| Prisma ORM | 5.13.0 | Acceso a base de datos |
| PostgreSQL | (via Docker) | Base de datos relacional |
| Jest + ts-jest | 29.7.0 / 29.1.2 | Tests unitarios |
| Multer | 1.4.5-lts.1 | Upload de archivos |
| Swagger (jsdoc + ui) | - | Documentación de API |
| dotenv | 16.4.5 | Variables de entorno |
| CORS | 2.8.5 | Manejo de CORS |
| ESLint + Prettier | - | Linting y formateo |

---

## 3. Estructura de Carpetas

```
backend/
├── prisma/
│   └── schema.prisma         # Esquema de base de datos (modelos Prisma)
├── src/
│   ├── index.ts              # Entry point: Express app, middleware, rutas, listen
│   ├── application/
│   │   ├── services/
│   │   │   ├── candidateService.ts       # Lógica de aplicación para candidatos
│   │   │   ├── candidateService.test.ts  # Tests del servicio de candidatos
│   │   │   ├── positionService.ts        # Lógica para posiciones y flujo de entrevistas
│   │   │   ├── positionService.test.ts   # Tests del servicio de posiciones
│   │   │   └── fileUploadService.ts      # Upload de archivos con Multer
│   │   └── validator.ts                  # Validaciones de datos de entrada
│   ├── domain/
│   │   └── models/
│   │       ├── Application.ts    # Modelo: Application (candidatura)
│   │       ├── Candidate.ts      # Entidad: Candidate (con método save())
│   │       ├── Company.ts        # Entidad: Company
│   │       ├── Education.ts      # Value Object: Education
│   │       ├── Employee.ts       # Entidad: Employee
│   │       ├── Interview.ts      # Entidad: Interview
│   │       ├── InterviewFlow.ts  # Entidad: InterviewFlow
│   │       ├── InterviewStep.ts  # Entidad: InterviewStep
│   │       ├── InterviewType.ts  # Entidad: InterviewType
│   │       ├── Position.ts       # Entidad: Position
│   │       ├── Resume.ts         # Value Object: Resume (CV)
│   │       └── WorkExperience.ts # Value Object: WorkExperience
│   ├── infrastructure/
│   │   └── (repositorios / adaptadores de infraestructura — implícito en modelos DDD)
│   ├── presentation/
│   │   └── controllers/
│   │       ├── candidateController.ts       # Controlador HTTP para candidatos
│   │       ├── candidateController.test.ts  # Tests del controlador de candidatos
│   │       ├── positionController.ts        # Controlador HTTP para posiciones
│   │       └── positionController.test.ts   # Tests del controlador de posiciones
│   ├── prompts/                             # (carpeta presente, probablemente para docs IA)
│   └── routes/
│       ├── candidateRoutes.ts   # Rutas /candidates
│       └── positionRoutes.ts    # Rutas /position/:id/candidates, /position/:id/interviewflow
├── ManifestoBuenasPracticas.md  # Guía de buenas prácticas del proyecto (DDD, SOLID, etc.)
├── ModeloDatos.md               # Diagrama y descripción del modelo de datos
├── api-spec.yaml                # Especificación OpenAPI/Swagger
├── jest.config.js               # Config Jest: preset ts-jest, testEnvironment node
├── package.json
└── tsconfig.json
```

---

## 4. Rutas API Expuestas

### Montadas en `index.ts`:
| Método | Path | Handler | Descripción |
|--------|------|---------|-------------|
| POST | `/candidates` | `candidateController` | Crear candidato |
| POST | `/upload` | `fileUploadService.uploadFile` | Subir CV |
| GET | `/position/:id/candidates` | `positionController.getCandidatesByPosition` | Candidatos por posición |
| GET | `/position/:id/interviewflow` | `positionController.getInterviewFlowByPosition` | Flujo de entrevistas |

> ⚠️ **Nota:** La ruta del request.md menciona `GET /positions/:id/...` (plural) pero el código monta `/position/:id/...` (singular). Esto debe considerarse al consumir la API desde el frontend.

> ⚠️ **Nota:** El endpoint `PUT /candidates/:id/stage` mencionado en `request.md` **NO está implementado aún** en el código backend actual. Deberá implementarse o verificarse.

---

## 5. Arquitectura y Patrones de Diseño

### Domain-Driven Design (DDD)
El proyecto sigue explícitamente DDD según `ManifestoBuenasPracticas.md`:

| Capa | Directorio | Responsabilidad |
|------|------------|-----------------|
| **Domain** | `src/domain/models/` | Entidades con identidad (Candidate, Position, etc.) y Value Objects (Education, Resume). Los modelos tienen métodos como `save()` que encapsulan la persistencia. |
| **Application** | `src/application/services/` | Orquesta casos de uso usando los modelos del dominio. Valida datos de entrada. |
| **Presentation** | `src/presentation/controllers/` | Maneja requests/responses HTTP. Llama a los servicios de aplicación. |
| **Infrastructure** | Implícita en modelos + Prisma | Prisma Client se usa directamente en servicios y modelos. |
| **Routes** | `src/routes/` | Define las rutas Express y conecta con los controladores. |

### Patrones observados:
- **Repository Pattern:** los modelos del dominio encapsulan persistencia con Prisma (método `save()`)
- **Controller-Service separation:** controladores delegan toda lógica a servicios
- **Dependency Injection light:** Prisma Client se instancia en cada servicio (no hay IoC container)
- **Error handling:** try/catch con respuestas HTTP apropiadas (200, 404, 500)

---

## 6. Tests

### Estado actual:
- **4 archivos de test** activos con Jest + ts-jest:
  - `candidateService.test.ts` — tests del servicio de candidatos
  - `candidateController.test.ts` — tests del controlador de candidatos
  - `positionService.test.ts` — tests del servicio de posiciones
  - `positionController.test.ts` — tests del controlador de posiciones
- **Configuración:** `jest.config.js` con `preset: 'ts-jest'`, `testEnvironment: 'node'`
- **Script:** `"test": "jest"` en package.json

### Metodología recomendada:
- Tests unitarios con mocks de Prisma (jest.mock)
- Tests de integración para endpoints completos
- Máximo 5 tests por archivo, cubriendo casos borde

---

## 7. Buenas Prácticas Declaradas (ManifestoBuenasPracticas.md)

- **DDD:** Entidades, Value Objects, Aggregates, Domain Services
- **SOLID:** SRP, OCP, LSP, ISP, DIP
- **Clean Architecture:** separación clara de capas
- **ESLint + Prettier:** calidad y formato de código
- **TypeScript estricto:** tipado en toda la codebase backend

---

## 8. Consideraciones para Nuevos Desarrollos

1. **Ruta `PUT /candidates/:id/stage`:** verificar si está implementada en candidateRoutes o pendiente. El requerimiento Kanban la necesita para mover candidatos.
2. **Ruta prefix inconsistencia:** `/position` (singular) en código vs `/positions` (plural) en request.md — confirmar y alinear.
3. **NO modificar** código existente. Agregar nuevas rutas/controladores/servicios sin tocar los existentes.
4. **Seguir el patrón DDD:** cualquier nueva funcionalidad debe respetar la separación de capas (routes → controller → service → domain model).
5. **Tests obligatorios:** todo nuevo servicio o controlador debe tener sus tests.
6. **Variables de entorno:** usar `DATABASE_URL` del `.env` para Prisma.
