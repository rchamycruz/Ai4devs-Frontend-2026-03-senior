# 🔒 Security Analysis Report: IDOR via Sequential Integer IDs
## ATS System — React + Express + Prisma + PostgreSQL
**Classification:** CONFIDENTIAL — Internal Development Team  
**Analyst:** Security Research Sub-agent  
**Codebase:** `rchamycruz/Ai4devs-Frontend-2026-03-senior`  
**Date:** 2025

---

## 📋 Table of Contents
1. [Executive Summary](#1-executive-summary)
2. [Attack Surface Inventory](#2-attack-surface-inventory)
3. [Risk Assessment & CVSS Scoring](#3-risk-assessment--cvss-scoring)
4. [Technical Deep-Dive: IDOR Exploitability](#4-technical-deep-dive-idor-exploitability)
5. [Compounding Vulnerabilities Found](#5-compounding-vulnerabilities-found)
6. [ID Scheme Comparison Matrix](#6-id-scheme-comparison-matrix)
7. [Best Practice Recommendation](#7-best-practice-recommendation)
8. [Concrete Remediation Plan](#8-concrete-remediation-plan)
9. [Migration Strategy for Existing Data](#9-migration-strategy-for-existing-data)

---

## 1. Executive Summary

This ATS application has a **critical, fully-exploitable IDOR (Insecure Direct Object Reference) vulnerability** affecting every single resource in the system. All database IDs are sequential autoincrement integers exposed directly in URLs and API parameters. The backend contains **zero authentication or authorization middleware** — any anonymous HTTP client with network access to port 3010 can enumerate and exfiltrate the entire dataset: all job positions, all candidate PII (names, scores, interview stages), and all internal hiring workflow details.

The severity is elevated from "theoretical" to **immediately catastrophic** by the complete absence of any access control gate. This is not a case where auth *exists but is imperfect* — there is **no auth layer at all**. Any attacker who discovers the API port can write a 10-line script and dump the entire candidates table in minutes.

GDPR/CCPA/labor law implications are severe: this system processes candidate PII (names, emails, phone numbers, addresses, CV file paths, interview scores, and hiring decisions). A breach would trigger mandatory regulatory notifications and potential fines.

---

## 2. Attack Surface Inventory

Based on direct code inspection:

### 2.1 Frontend Routes (React — `App.js:16-17`)
```
GET /positions         → Positions.tsx   (lists all positions)
GET /positions/:id     → PositionKanban.tsx  (ID is a plain integer in the URL bar)
```
The integer ID is passed directly to the API: `navigate(\`/positions/${position.id}\`)` — `Positions.tsx:109`

### 2.2 Backend API Routes (Express — `index.ts:41-47`)
```
GET  /position/                      → getAllPositions      (no auth)
GET  /position/:id/candidates        → getCandidatesByPosition (no auth)
GET  /position/:id/interviewflow     → getInterviewFlowByPosition (no auth)
GET  /candidates/:id                 → getCandidateById     (no auth)
PUT  /candidates/:id                 → updateCandidateStage (no auth)
POST /candidates                     → addCandidate         (no auth)
POST /upload                         → uploadFile           (no auth)
```

### 2.3 Prisma Schema — All IDs Are Sequential (`schema.prisma`)

| Model | ID Definition | Exposed Via |
|---|---|---|
| `Position` | `Int @id @default(autoincrement())` | URL & API |
| `Candidate` | `Int @id @default(autoincrement())` | API response body |
| `Application` | `Int @id @default(autoincrement())` | API response body |
| `InterviewStep` | `Int @id @default(autoincrement())` | API response body |
| `InterviewFlow` | `Int @id @default(autoincrement())` | API response body |
| `Employee` | `Int @id @default(autoincrement())` | Indirect |
| `Education` | `Int @id @default(autoincrement())` | Indirect |
| `WorkExperience` | `Int @id @default(autoincrement())` | Indirect |
| `Resume` | `Int @id @default(autoincrement())` | File paths |

**Every single model** uses `@default(autoincrement())` with no secondary non-guessable identifier — `schema.prisma:18,31,42,52,62,68,79,86,93,105,129,142`.

---

## 3. Risk Assessment & CVSS Scoring

### CVSS v3.1 Score: **9.1 (CRITICAL)**

| CVSS Metric | Value | Rationale |
|---|---|---|
| **Attack Vector (AV)** | Network (N) | Reachable over HTTP, no physical access needed |
| **Attack Complexity (AC)** | Low (L) | Simple sequential enumeration, no special skill |
| **Privileges Required (PR)** | None (N) | Zero authentication exists on any endpoint |
| **User Interaction (UI)** | None (N) | Fully automated attack, no victim action needed |
| **Scope (S)** | Unchanged (U) | Attacker stays within the app's security scope |
| **Confidentiality (C)** | High (H) | Full exfiltration of all candidate PII possible |
| **Integrity (I)** | High (H) | `PUT /candidates/:id` with no auth = attacker can move any candidate to any stage |
| **Availability (A)** | Low (L) | No DoS vector, but bulk enumeration causes DB load |

**Base Score: 9.1 — CRITICAL**  
`CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:L`

### Regulatory Impact (Amplifier)

| Regulation | Implication |
|---|---|
| **GDPR (Art. 32, 33, 34)** | Mandatory breach notification within 72h; fines up to €20M or 4% global revenue |
| **CCPA** | California residents' data exposed without consent; civil penalties per violation |
| **Labor Law** | Candidate hiring decisions/scores are protected employment data in many jurisdictions |
| **SOC 2 / ISO 27001** | Complete failure of Access Control (CC6) and Logical Access controls |

---

## 4. Technical Deep-Dive: IDOR Exploitability

### 4.1 Proof-of-Concept Attack (No Skill Required)

An attacker with knowledge of the API (trivially discoverable via browser DevTools on the frontend) can run:

```bash
# Enumerate ALL positions and their candidates in minutes
for i in $(seq 1 100); do
  curl -s http://target:3010/position/$i/candidates
  curl -s http://target:3010/position/$i/interviewflow
done

# Read any specific candidate's full profile
curl http://target:3010/candidates/1
curl http://target:3010/candidates/2
# ... and so on to N
```

**What the attacker gets from a single `GET /position/1/candidates` call:**
```json
[
  {
    "fullName": "Jane Doe",
    "currentInterviewStep": "Technical Interview",
    "averageScore": 8.5,
    "id": 3,
    "applicationId": 7
  }
]
```
Then `GET /candidates/3` returns the full profile with email, phone, address, education, work experience, and CV file paths.

### 4.2 The Write Vector Is Equally Exposed

The `PUT /candidates/:id` endpoint allows **unauthenticated state mutation**:

```bash
# Attacker arbitrarily moves a competitor's candidate to "Rejected"
curl -X PUT http://target:3010/candidates/5 \
  -H "Content-Type: application/json" \
  -d '{"applicationId": "7", "currentInterviewStep": "99"}'
```

**Code proof** — `candidateController.ts:34-58`: there is no ownership or session check before `updateCandidateStage()` is called. The only guard is `isNaN()` on the parsed integer.

### 4.3 Why the Existing "Defense" Fails

**CORS Origin Check** (`index.ts:35-38`) is a browser-enforced control only. Any curl, Python requests, Postman, or any non-browser HTTP client completely bypasses it:
```typescript
// This protects nothing against server-to-server or CLI attacks
app.use(cors({ origin: 'http://localhost:3000', credentials: true }));
```

**The `findOneByPositionCandidateId` check** (`Application.ts:54-63`) verifies that `applicationId` belongs to `candidateId`, which provides mild protection against cross-candidate tampering, but since the attacker can enumerate both IDs freely (they're both in the API response), it provides no real protection.

### 4.4 ID Predictability Analysis

PostgreSQL `SERIAL`/autoincrement IDs behave predictably:
- IDs are monotonically increasing integers starting at 1
- Gaps may exist (from deletes/rollbacks) but the range is bounded by `MAX(id)`
- A single valid ID (e.g., from seeing `/positions/1` in the UI) tells the attacker the entire valid range is `[1, N]` where N can be discovered via binary search in O(log N) requests

---

## 5. Compounding Vulnerabilities Found

During code analysis, additional security issues were discovered that **amplify** the IDOR risk:

### 🔴 CRITICAL: Database Credentials Hardcoded in Version-Controlled Files

**`schema.prisma:14`:**
```prisma
url = "postgresql://LTIdbUser:D1ymf8wyQEGthFR1E9xhCq@localhost:5432/LTIdb"
```
The production password `D1ymf8wyQEGthFR1E9xhCq` is committed directly in the Prisma schema. The `.env` file is correctly listed in `.gitignore`, but the schema file bypasses this protection entirely. This is a separate **CRITICAL** finding that must be remediated immediately and independently.

**Impact:** Anyone with read access to the git repository has direct DB credentials. Combined with the exposed DB port in `docker-compose.yml:11` (`ports: - ${DB_PORT}:5432`), this gives direct database access.

### 🟠 HIGH: `POST /candidates` — Unauthenticated Write Access

Any anonymous actor can create candidate records, including with arbitrary email addresses. Combined with the lack of rate limiting, this enables spam/pollution attacks on the candidate database.

### 🟡 MEDIUM: Error Messages Leak Internal Details

`positionController.ts:23-25`: Internal error messages (database errors, stack traces) are returned directly to the client in the `error` field of responses. This aids attackers in understanding system internals.

### 🟡 MEDIUM: Database Port Exposed via Docker

`docker-compose.yml:11`: PostgreSQL port 5432 is mapped to the host. Combined with the hardcoded credentials above, the database is accessible directly, bypassing the API layer entirely.

---

## 6. ID Scheme Comparison Matrix

| Scheme | Example | Guessable? | DB Perf | Migration Effort | ATS Fit |
|---|---|---|---|---|---|
| **Sequential Int** *(current)* | `1, 2, 3` | ✅ Trivially | ⭐⭐⭐⭐⭐ | None (existing) | ❌ Critical risk |
| **UUID v4** | `f47ac10b-58cc-4372-a567-0e02b2c3d479` | ❌ Cryptographically random | ⭐⭐⭐ | Medium | ✅ Strong choice |
| **UUID v7** | `018e2c5e-1234-7abc-8def-...` | ❌ Unpredictable | ⭐⭐⭐⭐ | Medium | ✅ Best modern choice |
| **Slug** | `senior-backend-engineer-madrid` | ❌ Not guessable | ⭐⭐⭐ | High (uniqueness) | ⚠️ Collisions for common titles |
| **Opaque Token** | `pos_xK9mLpQrVt2n` | ❌ Random | ⭐⭐ | High | ⚠️ Overkill for internal ATS |
| **HMAC-signed ID** | `1.HMAC_SHA256(secret, 1)` | ❌ Unguessable | ⭐⭐⭐⭐⭐ | Low | ⚠️ Still leaks count/existence |

### Recommendation Justification

**UUID v7** is the optimal choice for this stack because:
1. **Cryptographically unguessable** — 74 bits of randomness per UUID
2. **Time-ordered** — sorts chronologically, better B-tree index performance than UUID v4
3. **Native Prisma support** — `@default(uuid())` is built-in (generates v4; v7 needs a custom default but is straightforward)
4. **PostgreSQL native** — `gen_random_uuid()` is built into PostgreSQL 14+; the `uuid-ossp` extension handles older versions
5. **API-safe** — 36-character string is still URL-safe
6. **No count leakage** — unlike HMAC-signed IDs, doesn't reveal the ordinal position of a resource

---

## 7. Best Practice Recommendation

### Architecture Pattern: Defense in Depth

The IDOR fix must be layered — UUIDs alone are insufficient if auth remains absent:

```
Layer 1: Authentication    → JWT middleware (who are you?)
Layer 2: Authorization     → Role/ownership check (can you access this?)
Layer 3: Opaque IDs        → UUID v7 (can you even guess the ID?)
Layer 4: Rate Limiting     → express-rate-limit (can you enumerate even if you try?)
Layer 5: Audit Logging     → Log all access to candidate data
```

**UUIDs solve enumeration. Auth solves access control. Both are required.** A UUID without auth still allows access if an ID leaks (e.g., via browser history, server logs, or a different data leak). Auth without UUIDs still allows enumeration attacks.

---

## 8. Concrete Remediation Plan

### Phase 0 — IMMEDIATE (Do Today, Before Any Other Work)

#### 0.1 Rotate the Hardcoded Database Password
```bash
# 1. Generate a new strong password
openssl rand -base64 32

# 2. Update docker-compose environment and restart
# 3. Remove the hardcoded URL from schema.prisma
```

**`backend/prisma/schema.prisma` — Fix Line 14:**
```prisma
// BEFORE (CRITICAL VULNERABILITY — hardcoded credentials):
url = "postgresql://LTIdbUser:D1ymf8wyQEGthFR1E9xhCq@localhost:5432/LTIdb"

// AFTER (use environment variable only):
url = env("DATABASE_URL")
```

#### 0.2 Block the Database Port from External Access
**`docker-compose.yml`:**
```yaml
# BEFORE (DB exposed on host interface):
ports:
  - ${DB_PORT}:5432

# AFTER (DB only accessible within Docker network):
expose:
  - "5432"
# Remove the 'ports' mapping entirely. Only the backend container needs DB access.
```

---

### Phase 1 — Add Authentication Middleware (Week 1)

This is the highest-impact, lowest-effort security improvement. Even before changing IDs, adding auth eliminates the unauthenticated access completely.

#### 1.1 Install Dependencies
```bash
cd backend
npm install jsonwebtoken bcryptjs express-rate-limit
npm install --save-dev @types/jsonwebtoken @types/bcryptjs
```

#### 1.2 Create Auth Middleware (`backend/src/middleware/auth.ts`)
```typescript
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthenticatedRequest extends Request {
  user?: { id: number; email: string; role: string; companyId: number };
}

export const requireAuth = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split(' ')[1]; // Bearer <token>
  
  if (!token) {
    return res.status(401).json({ message: 'Authentication required' });
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as AuthenticatedRequest['user'];
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

export const requireRole = (...roles: string[]) => 
  (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }
    next();
  };
```

#### 1.3 Apply Middleware in `backend/src/index.ts`
```typescript
import { requireAuth } from './middleware/auth';
import rateLimit from 'express-rate-limit';

// Rate limiting — add BEFORE routes
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,                   // 100 requests per window
  message: { message: 'Too many requests, please try again later' }
});
app.use('/position', apiLimiter);
app.use('/candidates', apiLimiter);

// Protect all routes with auth
// BEFORE: app.use('/candidates', candidateRoutes);
// AFTER:
app.use('/candidates', requireAuth, candidateRoutes);
app.use('/position',   requireAuth, positionRoutes);
app.post('/upload',    requireAuth, uploadFile);
```

---

### Phase 2 — Replace Sequential IDs with UUID v7 (Week 2)

#### 2.1 Prisma Schema Changes (`backend/prisma/schema.prisma`)

Apply to **all models**. Example for the three most critical ones:

```prisma
// Add at the top of schema.prisma
generator client {
  provider      = "prisma-client-js"
  binaryTargets = ["native", "debian-openssl-3.0.x"]
  previewFeatures = ["extendedWhereUnique"]
}

// CANDIDATE model
model Candidate {
  // BEFORE: id Int @id @default(autoincrement())
  id          String    @id @default(uuid()) @db.Uuid
  // Keep internalId for DB-level joins if needed (optional):
  // internalId Int    @default(autoincrement()) — NOT exposed to API
  firstName   String    @db.VarChar(100)
  lastName    String    @db.VarChar(100)
  email       String    @unique @db.VarChar(255)
  phone       String?   @db.VarChar(15)
  address     String?   @db.VarChar(100)
  educations        Education[]
  workExperiences   WorkExperience[]
  resumes           Resume[]
  applications      Application[]
}

// POSITION model  
model Position {
  // BEFORE: id Int @id @default(autoincrement())
  id                String           @id @default(uuid()) @db.Uuid
  companyId         Int              // keep Int FK for Company (internal only)
  interviewFlowId   Int              // keep Int FK (internal only)
  title             String
  // ... rest unchanged
}

// APPLICATION model
model Application {
  // BEFORE: id Int @id @default(autoincrement())
  id                   String         @id @default(uuid()) @db.Uuid
  positionId           String         // now UUID FK
  candidateId          String         // now UUID FK
  // ... rest unchanged
}
```

> **Note on UUID v7 specifically:** Prisma's `@default(uuid())` generates UUID v4. For UUID v7 (time-sortable), use a PostgreSQL extension or a custom generator:
> ```prisma
> // Option A: Use Prisma's uuid() (v4) — simpler, available today
> id String @id @default(uuid()) @db.Uuid
>
> // Option B: UUID v7 via DB function (requires uuid-ossp or custom function)
> id String @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
> // Then use a pg extension for v7: pgcrypto or uuid-v7 custom function
> ```
> For this ATS, **UUID v4 is sufficient** and simpler. Use UUID v7 only if you need time-ordering for audit log queries.

#### 2.2 Update Controllers to Use String IDs

**`backend/src/presentation/controllers/positionController.ts`:**
```typescript
// BEFORE:
export const getCandidatesByPosition = async (req: Request, res: Response) => {
    const positionId = parseInt(req.params.id);      // ← integer parsing
    const candidates = await getCandidatesByPositionService(positionId);
    ...
};

// AFTER:
export const getCandidatesByPosition = async (req: Request, res: Response) => {
    const positionId = req.params.id;                // ← raw UUID string
    
    // Validate UUID format to prevent injection
    const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!UUID_REGEX.test(positionId)) {
        return res.status(400).json({ message: 'Invalid position ID format' });
    }
    
    const candidates = await getCandidatesByPositionService(positionId);
    res.status(200).json(candidates);
};
```

**`backend/src/presentation/controllers/candidateController.ts`:**
```typescript
// BEFORE:
export const getCandidateById = async (req: Request, res: Response) => {
    const id = parseInt(req.params.id);              // ← integer
    if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid ID format' });
    }
    ...
};

// AFTER:
export const getCandidateById = async (req: AuthenticatedRequest, res: Response) => {
    const id = req.params.id;                        // ← UUID string
    
    const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!UUID_REGEX.test(id)) {
        return res.status(400).json({ error: 'Invalid ID format' });
    }
    
    // AUTHORIZATION CHECK: ensure the requesting user's company owns this candidate
    const candidate = await findCandidateById(id);
    if (!candidate) {
        return res.status(404).json({ error: 'Candidate not found' });
    }
    
    // Verify the candidate belongs to a position in the user's company
    const hasAccess = await verifyCandidateAccess(id, req.user!.companyId);
    if (!hasAccess) {
        return res.status(403).json({ error: 'Access denied' });
    }
    
    res.json(candidate);
};
```

#### 2.3 Update Prisma Services

**`backend/src/application/services/positionService.ts`:**
```typescript
// BEFORE:
export const getCandidatesByPositionService = async (positionId: number) => {
    const applications = await prisma.application.findMany({
        where: { positionId },   // ← integer comparison
        ...
    });
};

// AFTER:
export const getCandidatesByPositionService = async (positionId: string) => {
    // Authorization: verify positionId belongs to the caller's company
    // (passed down from the controller which has req.user)
    const applications = await prisma.application.findMany({
        where: { positionId },   // ← UUID string comparison — same Prisma syntax
        ...
    });
};
```

---

### Phase 3 — Frontend Route Updates (Week 2)

#### 3.1 `frontend/src/App.js` — No Change Needed
```javascript
// This route already uses :id as a string — works with UUIDs unchanged:
<Route path="/positions/:id" element={<PositionKanban />} />
```

#### 3.2 `frontend/src/components/Positions.tsx` — Minor Change
```tsx
// BEFORE (line 109):
onClick={() => navigate(`/positions/${position.id}`)}

// AFTER — no code change needed if position.id is now a UUID string from the API.
// The navigate call is identical. The URL will change from:
//   /positions/1       (old — enumerable)
// to:
//   /positions/f47ac10b-58cc-4372-a567-0e02b2c3d479   (new — opaque)
```

#### 3.3 `frontend/src/components/PositionKanban.tsx` — Remove parseInt
```typescript
// BEFORE (line 21):
const positionId = parseInt(id || '0', 10);   // ← converts to int

// AFTER:
const positionId = id || '';                   // ← keep as string

// Also update the validation (line 31):
// BEFORE:
if (!positionId || isNaN(positionId)) {

// AFTER:
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
if (!positionId || !UUID_REGEX.test(positionId)) {
  setError('ID de posición inválido.');
  setLoading(false);
  return;
}
```

#### 3.4 `frontend/src/services/positionService.ts` — Update Types
```typescript
// BEFORE:
export interface InterviewStep {
  id: number;        // ← integer
  ...
}
export interface CandidateCard {
  id: number;        // ← integer
  applicationId: number;
  ...
}
export interface PositionSummary {
  id: number;        // ← integer
  ...
}

// AFTER:
export interface InterviewStep {
  id: string;        // ← UUID string
  ...
}
export interface CandidateCard {
  id: string;        // ← UUID string
  applicationId: string;
  ...
}
export interface PositionSummary {
  id: string;        // ← UUID string
  ...
}

// updateCandidateStage signature changes:
export const updateCandidateStage = async (
  candidateId: string,    // ← was number
  applicationId: string,  // ← was number
  interviewStepId: string // ← was number
): Promise<UpdateStageResponse> => {
  const response = await fetch(`${API_URL}/candidates/${candidateId}`, {
    method: 'PUT',
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('authToken')}`,  // ← add auth
    },
    body: JSON.stringify({
      applicationId,         // ← no need to stringify if already string
      currentInterviewStep: interviewStepId,
    }),
  });
  ...
};
```

---

## 9. Migration Strategy for Existing Data

### Option A — Add UUID Column Alongside Integer (Zero-Downtime, Recommended)

This strategy keeps existing integer IDs internally for FK relationships while exposing only UUIDs externally.

```sql
-- Step 1: Add UUID columns to all tables (do not drop INT ids yet)
ALTER TABLE "Position"    ADD COLUMN "publicId" UUID DEFAULT gen_random_uuid() UNIQUE NOT NULL;
ALTER TABLE "Candidate"   ADD COLUMN "publicId" UUID DEFAULT gen_random_uuid() UNIQUE NOT NULL;
ALTER TABLE "Application" ADD COLUMN "publicId" UUID DEFAULT gen_random_uuid() UNIQUE NOT NULL;

-- Step 2: Populate existing rows (PostgreSQL will auto-generate for DEFAULT)
-- Already done by DEFAULT gen_random_uuid()

-- Step 3: Create indexes for UUID lookups
CREATE INDEX idx_position_public_id    ON "Position"    ("publicId");
CREATE INDEX idx_candidate_public_id   ON "Candidate"   ("publicId");
CREATE INDEX idx_application_public_id ON "Application" ("publicId");
```

**Prisma schema addition (dual-column approach):**
```prisma
model Position {
  id        Int    @id @default(autoincrement())  // Keep for internal FK joins
  publicId  String @unique @default(uuid()) @db.Uuid  // Expose this in API
  // ...
}
```

**API layer change:** All controllers resolve `publicId` → `id` before any DB query, and return only `publicId` to clients:
```typescript
// In positionController.ts:
const position = await prisma.position.findUnique({ where: { publicId: req.params.id } });
// Use position.id (integer) for all subsequent joins — stays internal
// Return position.publicId — never position.id
```

### Option B — Full ID Migration (Higher Risk, Cleaner Result)

```bash
# 1. Take a full backup
pg_dump LTIdb > backup_before_uuid_migration_$(date +%Y%m%d).sql

# 2. Generate and apply Prisma migration
npx prisma migrate dev --name "add_uuid_ids"

# 3. Update all FK references in order (respect foreign key constraints):
#    Education → Candidate
#    WorkExperience → Candidate  
#    Resume → Candidate
#    Application → Position + Candidate
#    Interview → Application + InterviewStep + Employee
#    InterviewStep → InterviewFlow + InterviewType
#    Position → Company + InterviewFlow
```

**Rollback plan:** Keep the integer ID backup column for 30 days post-migration, named `legacyId`, before dropping.

---

## Implementation Priority Checklist

```
IMMEDIATE (Day 1):
[ ] Rotate hardcoded DB password in schema.prisma line 14
[ ] Move DATABASE_URL to .env only (remove from schema.prisma)
[ ] Remove DB port exposure from docker-compose.yml
[ ] Add .env to .gitignore verification (already there but double-check)
[ ] Revoke and rotate any credentials that appeared in git history

WEEK 1 — Auth Foundation:
[ ] Implement JWT authentication middleware (auth.ts)
[ ] Create /auth/login endpoint (Employee model already exists)
[ ] Apply requireAuth to all position and candidate routes
[ ] Add rate limiting (express-rate-limit) to all API routes
[ ] Add authorization checks (companyId ownership) to position/candidate queries

WEEK 2 — ID Obfuscation:
[ ] Add publicId UUID columns (Option A migration)
[ ] Update positionService.ts to query by publicId
[ ] Update candidateService.ts to query by publicId
[ ] Update controllers to validate UUID format
[ ] Update frontend TypeScript interfaces (number → string IDs)
[ ] Update PositionKanban.tsx parseInt → string handling
[ ] Update positionService.ts (frontend) fetch calls with auth headers
[ ] Add auth context/provider to React app

WEEK 3 — Hardening:
[ ] Add error message sanitization (don't expose DB errors to clients)
[ ] Add audit logging for all candidate data access
[ ] Add input validation middleware (express-validator or zod)
[ ] Penetration test the remediated endpoints
[ ] Add security headers (helmet.js)
[ ] Review and test CORS configuration for production domains
```

---

## Key Source File Citations

All findings are directly traceable to:

| Finding | File | Lines |
|---|---|---|
| Sequential int IDs on all models | `backend/prisma/schema.prisma` | 18, 31, 42, 52, 62, 68, 79, 86, 93, 105, 129, 142 |
| No auth middleware in app setup | `backend/src/index.ts` | 25-52 (no JWT/session/passport) |
| Unauthenticated route registration | `backend/src/index.ts` | 41, 47 |
| Direct integer parse, no auth check | `backend/src/presentation/controllers/positionController.ts` | 18-19, 32-33 |
| Direct integer parse, no auth check | `backend/src/presentation/controllers/candidateController.ts` | 19-21, 35-38 |
| Full PII returned with no auth | `backend/src/application/services/positionService.ts` | 30-52 |
| Full candidate profile with no auth | `backend/src/domain/models/Candidate.ts` | 129-162 |
| Integer ID in frontend URL routing | `frontend/src/App.js` | 16-17 |
| Navigate to sequential ID URL | `frontend/src/components/Positions.tsx` | 109 |
| parseInt in frontend Kanban | `frontend/src/components/PositionKanban.tsx` | 21 |
| Hardcoded DB password in schema | `backend/prisma/schema.prisma` | 14 |
| DB port exposed on host | `docker-compose.yml` | 11 |
| CORS-only "defense" (bypassable) | `backend/src/index.ts` | 35-38 |
