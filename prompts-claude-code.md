# Prompts para Claude Code — Aplicación Full-Stack por Fases

> **Stack:** Express + GraphQL + Socket.IO + PostgreSQL (queries SQL directas con `pg`) + Firebase Admin · React + Vite + Zustand + TanStack Query · React Native + Expo + Zustand + TanStack Query
>
> **Cómo usar este documento:** copia el prompt de la fase que vas a ejecutar y pégalo en Claude Code. Cada prompt está pensado para que Claude Code use **subagentes en paralelo** donde tiene sentido, **skills** disponibles, y siga un flujo estructurado: investigar → planear → ejecutar → verificar.
>
> **Antes de empezar:** completa la **Fase 0** primero. Las fases siguientes asumen que la estructura del monorepo ya existe.

---

## Tabla de contenidos

1. [Fase 0 — Preparación y Arquitectura](#fase-0--preparación-y-arquitectura)
2. [Fase 1 — Backend: Núcleo y Autenticación](#fase-1--backend-núcleo-y-autenticación)
3. [Fase 2 — Backend: Socket.IO y Firebase Push](#fase-2--backend-socketio-y-firebase-push)
4. [Fase 3 — Frontend Web (React + Zustand + TanStack Query)](#fase-3--frontend-web-react--zustand--tanstack-query)
5. [Fase 4 — App Mobile (React Native + Expo)](#fase-4--app-mobile-react-native--expo)
6. [Fase 5 — Hardening, Testing y Deploy](#fase-5--hardening-testing-y-deploy)
7. [Anexo — Prompts de soporte](#anexo--prompts-de-soporte)

---

## Convenciones generales para todos los prompts

Antes de cada fase, recuerda a Claude Code estas reglas:

- **Plan first:** describe el plan antes de escribir código. Espera mi confirmación si la fase es grande.
- **Subagentes:** usa la herramienta `Task` con subagentes en paralelo cuando varias tareas sean independientes (ej. crear migraciones + crear repos + crear resolvers de módulos distintos).
- **Skills:** invoca skills relevantes cuando existan (ver sección Anexo).
- **Commits atómicos:** un commit por feature lógica, mensaje en formato `feat(scope): descripción`.
- **No saltarse tests:** cada módulo de backend incluye tests de integración del repositorio.
- **TypeScript estricto:** `strict: true` en todos los `tsconfig.json`.
- **No inventar dependencias:** si tienes duda de la versión, consulta `npm view <pkg> version`.

---

## Fase 0 — Preparación y Arquitectura

**Objetivo:** dejar el monorepo listo, infraestructura local corriendo, y proyectos vacíos pero compilables.

### Prompt para Claude Code

```
Eres mi tech lead. Vamos a arrancar un proyecto full-stack desde cero. NO escribas código todavía: primero hazme un plan detallado de los pasos de esta Fase 0 y espera mi aprobación.

CONTEXTO DEL PROYECTO
- Backend: Node.js + Express + Apollo Server (GraphQL) + Socket.IO + PostgreSQL con `pg` (queries SQL directas, NO usamos ORM) + Firebase Admin SDK para FCM.
- Web: React + Vite + TypeScript + Zustand + TanStack Query + graphql-request + Tailwind + shadcn/ui.
- Mobile: React Native con Expo + TypeScript + Zustand + TanStack Query + graphql-request + React Navigation.
- Monorepo con pnpm workspaces + Turborepo.

TAREAS DE LA FASE 0
1. Crear la estructura del monorepo:
   /apps/backend, /apps/web, /apps/mobile
   /packages/shared-types, /packages/eslint-config, /packages/tsconfig
2. Configurar pnpm workspaces y Turborepo con tareas: dev, build, lint, test, typecheck.
3. Crear `docker-compose.yml` con:
   - PostgreSQL 16 (puerto 5432, volumen persistente, db `appdb`, user `app`).
   - Adminer o pgAdmin (opcional, puerto 8080).
4. Inicializar cada app con su stack mínimo (que compile y arranque, sin features):
   - backend: Express + Apollo Server "Hello World" + conexión a Postgres con `pg`.
   - web: Vite + React + TS, página "Hello World".
   - mobile: Expo + TS, pantalla "Hello World".
5. Configurar ESLint + Prettier compartidos desde `/packages/eslint-config`.
6. Configurar `tsconfig.base.json` en `/packages/tsconfig` y extenderlo en cada app.
7. Crear `.env.example` por cada app con variables documentadas.
8. README raíz con instrucciones para levantar todo localmente.
9. Configurar Husky + lint-staged + commitlint (Conventional Commits).
10. Initial commit con `chore: bootstrap monorepo`.

PARALELIZACIÓN
Una vez aprobado el plan, usa subagentes en paralelo con la tool Task para:
- Subagente A: setup de /apps/backend.
- Subagente B: setup de /apps/web.
- Subagente C: setup de /apps/mobile.
- Subagente D: setup de /packages/* y configuración compartida.
Tú coordinas y al final integras todo en la raíz.

SALIDA ESPERADA
- Repo levantando con `pnpm dev` (corre las 3 apps en paralelo).
- `docker compose up -d` levanta Postgres.
- Lint y typecheck pasan en limpio: `pnpm lint && pnpm typecheck`.

Empieza presentándome el plan paso a paso y la estructura exacta de carpetas y archivos que vas a crear. NO ejecutes nada hasta que yo confirme.
```

### Checklist de aceptación de Fase 0

- [ ] `pnpm install` desde la raíz instala todo sin errores.
- [ ] `docker compose up -d` levanta Postgres y se conecta desde el host.
- [ ] `pnpm dev` arranca las 3 apps en paralelo.
- [ ] `pnpm lint && pnpm typecheck` pasan en verde.
- [ ] Existe `.env.example` por app con variables documentadas.
- [ ] Husky bloquea commits que no cumplen Conventional Commits.

---

## Fase 1 — Backend: Núcleo y Autenticación

**Objetivo:** API GraphQL con autenticación JWT, gestión de usuarios, invitaciones, recuperación de password, RBAC, todo respaldado por queries SQL directas y migraciones versionadas.

### Prompt para Claude Code

```
Vamos con la Fase 1: el núcleo del backend. Lee primero el README y la estructura actual del repo para entender el estado.

OBJETIVO
Construir la API GraphQL con: autenticación JWT, CRUD de usuarios, invitaciones por email, recuperación de password, forzado de cambio de password, roles y permisos (RBAC). TODO con queries SQL directas usando `pg`, sin ORM.

REGLAS NO NEGOCIABLES
1. Queries parametrizadas SIEMPRE (`$1, $2`). NUNCA interpolar strings.
2. Estructura por módulo: `auth/`, `users/`, `roles/`, `invitations/`, `password-reset/`. Cada módulo tiene:
   - `*.repository.ts` (queries SQL crudas)
   - `*.service.ts` (lógica de negocio)
   - `*.resolver.ts` (resolvers GraphQL)
   - `*.types.ts` (tipos de filas DB e interfaces)
   - `*.test.ts` (tests de integración del repositorio)
3. Mapeo snake_case ↔ camelCase con helpers (no ad-hoc).
4. Transacciones obligatorias en flujos multi-tabla. Helper `withTransaction(callback)`.
5. Pool de conexiones singleton en `db/pool.ts`.
6. JWT: access token (15 min) + refresh token (7 días). Argon2 para hashing de passwords.
7. Validación de inputs con Zod en cada resolver.
8. Errores de GraphQL tipados (UNAUTHENTICATED, FORBIDDEN, BAD_USER_INPUT, NOT_FOUND).

PLAN POR PASOS (ejecutar en este orden)

PASO 1 — Infraestructura de base de datos
- Instalar `pg`, `node-pg-migrate`, `argon2`, `jsonwebtoken`, `zod`, `pino`, `nodemailer`, `@graphql-tools/schema`.
- Configurar `node-pg-migrate` con scripts en package.json: `db:migrate`, `db:rollback`, `db:create`.
- Crear `db/pool.ts` (Pool singleton) y `db/transaction.ts` (helper `withTransaction`).
- Helper `db/mappers.ts` con `snakeToCamel` genérico.

PASO 2 — Migraciones iniciales (un archivo por tabla)
1. `users` (id UUID PK default gen_random_uuid(), email UNIQUE NOT NULL, password_hash, status, must_change_password BOOL, first_name, last_name, created_at, updated_at).
2. `roles` (id, name UNIQUE, description).
3. `permissions` (id, code UNIQUE, description).
4. `user_roles` (user_id, role_id, PK compuesta, FKs ON DELETE CASCADE).
5. `role_permissions` (role_id, permission_id, PK compuesta).
6. `invitations` (id, email, token UNIQUE, role_id, expires_at, used_at, invited_by_id, created_at).
7. `password_reset_tokens` (id, user_id, token UNIQUE, expires_at, used_at, created_at).
8. `device_tokens` (id, user_id, token UNIQUE, platform, created_at) — preparado para Fase 2.
- Índices en: users.email, invitations.token, invitations.email, password_reset_tokens.token, device_tokens.user_id.
- Trigger o lógica para `updated_at` en users.

PASO 3 — Seed inicial
- Roles: ADMIN, USER.
- Permisos base: users:read, users:create, users:update, users:delete, users:invite, roles:read, roles:manage.
- Asignar todos los permisos al rol ADMIN, solo users:read al rol USER.
- Crear un usuario admin de bootstrap (email y password tomados de env vars).

PASO 4 — Módulo `auth`
- Service: login(email, password), refreshAccessToken(refreshToken), logout.
- JWT helpers: signAccessToken, signRefreshToken, verifyToken.
- Mutations GraphQL: login, refreshToken, logout, changePassword.
- Middleware Apollo: extrae JWT del header Authorization, carga usuario con roles+permisos en UNA sola query (usando JOIN + json_agg) y lo pone en el contexto.
- Helper `requirePermission(ctx, 'users:create')` y/o directiva `@auth(requires: [PERMISSION])`.

PASO 5 — Módulo `users`
- Repo: findById, findByEmail, findManyPaginated(filter, page, limit), create(client, data), update, softDelete.
- Service con lógica de negocio.
- Queries: me, users(filter, page, limit), user(id).
- Mutations: updateUser, deactivateUser.

PASO 6 — Módulo `invitations`
- Generar token criptográficamente seguro (crypto.randomBytes + base64url).
- Mutation `inviteUser(email, roleId)` → INSERT en invitations + email con link.
- Mutation `acceptInvitation(token, password, firstName, lastName)` → transacción: validar token, INSERT user, INSERT user_roles, UPDATE invitations.used_at.
- Query `pendingInvitations` (admin).
- Servicio de email con Nodemailer (configurar SMTP por env, soportar Mailtrap/Mailhog en dev).

PASO 7 — Módulo `password-reset`
- Mutation `requestPasswordReset(email)` (no revela si el email existe).
- Mutation `resetPassword(token, newPassword)` → transacción: validar token, UPDATE user, UPDATE token.used_at.
- Mutation `changePassword(currentPassword, newPassword)` para usuarios autenticados.
- Lógica de `must_change_password`: middleware bloquea TODO excepto changePassword si el flag está activo.

PASO 8 — Módulo `roles` y RBAC
- Queries: roles, permissions.
- Mutations: assignRoleToUser, revokeRoleFromUser, createRole, updateRole, deleteRole, assignPermissionToRole, revokePermissionFromRole.
- Carga de permisos del usuario en el contexto (ya hecho en Paso 4).

PASO 9 — Tests de integración
- Setup de BD de test con Docker (puerto distinto, DB efímera por suite).
- Helpers `setupTestDb()` y `truncateAll()`.
- Tests por repositorio cubriendo casos felices y de error.
- Tests de resolvers críticos (login, acceptInvitation, resetPassword) usando supertest contra el schema.

PARALELIZACIÓN CON SUBAGENTES
Una vez aprobado el plan, divide el trabajo en subagentes paralelos:
- Subagente A: Pasos 1-2 (infra DB + migraciones).
- Subagente B: Paso 3 (seed) — espera a A.
- Subagentes C, D, E EN PARALELO una vez A termina:
  - C: módulo auth (Paso 4).
  - D: módulo users (Paso 5).
  - E: módulos invitations + password-reset (Pasos 6-7).
- Subagente F: módulo roles (Paso 8) — puede ir en paralelo con C/D/E.
- Subagente G: tests (Paso 9) — al final, integra todo.

ENTREGABLES
- API GraphQL navegable en http://localhost:4000/graphql con todas las operaciones funcionando.
- Cobertura de tests >70% en repositorios y servicios críticos.
- Documentación en `/apps/backend/README.md` con: setup, migraciones, seed, variables de entorno, ejemplos de queries.

Empieza presentándome el plan revisado en base al estado actual del repo (lee primero qué existe). NO ejecutes hasta que confirme.
```

### Checklist de aceptación de Fase 1

- [ ] Migraciones corren idempotentes (`db:migrate` dos veces no rompe).
- [ ] Seed crea ADMIN, USER, permisos y usuario bootstrap.
- [ ] Login devuelve access + refresh tokens válidos.
- [ ] Flujo completo de invitación funciona end-to-end (enviar → aceptar → login).
- [ ] Recuperación de password funciona end-to-end.
- [ ] `must_change_password=true` bloquea todas las queries excepto `changePassword`.
- [ ] Asignar/revocar roles funciona y se refleja inmediatamente en permisos del JWT.
- [ ] Tests pasan en CI con BD efímera.
- [ ] Ningún query usa interpolación de strings (verificable con grep).

---

## Fase 2 — Backend: Socket.IO y Firebase Push

**Objetivo:** comunicación en tiempo real con Socket.IO y push notifications con Firebase Admin.

### Prompt para Claude Code

```
Fase 2: agregar Socket.IO y Firebase Cloud Messaging al backend ya construido en Fase 1.

OBJETIVO
1. Socket.IO integrado con Express + autenticación JWT en el handshake.
2. Firebase Admin SDK para enviar push notifications.
3. Servicio unificado `NotificationService` que envía por socket si el usuario está conectado, push si no, o ambos según política.

PLAN

PASO 1 — Setup de Socket.IO
- Instalar `socket.io` y `@socket.io/redis-adapter` (Redis opcional, lo dejamos preparado pero no obligatorio en dev).
- Crear `socket/server.ts`: inicializa el server Socket.IO sobre el mismo httpServer de Express.
- Middleware de autenticación: `socket.handshake.auth.token` debe ser JWT válido. Si no, rechazar conexión.
- Al conectar: `socket.join(`user:${userId}`)` y guardar mapa `userId -> Set<socketId>` en memoria (preparado para sustituir por Redis después).
- Eventos:
  - cliente → servidor: `ping` (responde `pong`).
  - servidor → cliente: `notification:new`, `notification:read`.
- Manejo de `disconnect` que limpia el mapa.

PASO 2 — Firebase Admin SDK
- Instalar `firebase-admin`.
- Configurar service account vía env var (`FIREBASE_SERVICE_ACCOUNT_JSON` con el JSON en base64 o ruta a archivo).
- Inicializar singleton en `firebase/admin.ts`.
- Documentar en README cómo crear el service account en consola Firebase.

PASO 3 — Módulo `notifications`
- Repository de `device_tokens`:
  - `upsertToken(userId, token, platform)` con `INSERT ... ON CONFLICT (token) DO UPDATE`.
  - `getTokensByUserId(userId)`.
  - `deleteToken(token)`.
  - `deleteTokensByUserId(userId)` para logout.
- Service `NotificationService`:
  - `sendToUser(userId, payload)`:
    1. Emite por socket a la room `user:${userId}` (no falla si no hay sockets).
    2. Busca device_tokens del usuario. Si hay, envía vía FCM `multicast`.
    3. Procesa la respuesta de FCM y elimina tokens inválidos (UNREGISTERED, INVALID_ARGUMENT).
  - `sendToRole(roleName, payload)` (bonus).
- Mutations GraphQL:
  - `registerDeviceToken(token, platform)`.
  - `unregisterDeviceToken(token)`.
- Mutation de prueba `sendTestNotification(userId, title, body)` (solo ADMIN, útil para QA).

PASO 4 — Integración con flujos existentes
- En `acceptInvitation`: enviar notificación de bienvenida vía `NotificationService`.
- En `assignRoleToUser`: notificar al usuario afectado.
- Crear evento `user:role-changed` por socket para que el frontend invalide cache.

PASO 5 — Tests
- Test del middleware de auth de socket (token válido / inválido / ausente).
- Test del repo de device_tokens (upsert, delete inválidos).
- Test mockeando `firebase-admin` para verificar que `sendToUser` llama a FCM con el payload correcto y limpia tokens inválidos.

PARALELIZACIÓN
- Subagente A: Pasos 1 (Socket.IO).
- Subagente B: Pasos 2-3 (Firebase + notifications module).
- Subagente C: Paso 4 (integración) — espera A y B.
- Subagente D: Paso 5 (tests).

ENTREGABLES
- README sección "Real-time & Push" con instrucciones de:
  - Conectar un cliente socket de prueba (snippet wscat o cliente node).
  - Configurar service account de Firebase.
  - Probar `sendTestNotification` desde el playground.

Empieza con el plan revisado. NO ejecutes hasta confirmar.
```

### Checklist de aceptación de Fase 2

- [ ] Cliente socket sin JWT válido es rechazado en el handshake.
- [ ] Cliente conectado recibe `notification:new` cuando otro cliente dispara una mutation que la genere.
- [ ] `registerDeviceToken` upserts correctamente (no duplica).
- [ ] `sendTestNotification` envía push real a un dispositivo registrado (probado en Fase 4).
- [ ] Tokens inválidos se limpian automáticamente de la BD tras un fallo de FCM.
- [ ] Tests pasan.

---

## Fase 3 — Frontend Web (React + Zustand + TanStack Query)

**Objetivo:** SPA web con login, gestión de usuarios, integración socket, codegen de hooks GraphQL tipados.

### Prompt para Claude Code

```
Fase 3: frontend web. Backend ya está listo (Fases 1 y 2). Lee el schema GraphQL en /apps/backend antes de empezar.

OBJETIVO
SPA en React con login, todas las pantallas para los flujos del backend (invitaciones, recuperación de password, gestión de usuarios y roles), Socket.IO conectado, estado dividido entre Zustand (cliente) y TanStack Query (servidor).

USA EL SKILL frontend-design CUANDO LLEGUES A LAS PANTALLAS.

REGLAS DE ARQUITECTURA
1. SEPARACIÓN ESTRICTA:
   - Zustand: SOLO estado de cliente (auth, UI, socket, notificaciones recibidas en vivo).
   - TanStack Query: TODO lo que viene del servidor (lista de usuarios, roles, etc.).
   - NUNCA duplicar datos de servidor en Zustand. Si te tienta, usa `queryClient.setQueryData`.
2. Hooks de GraphQL generados con `@graphql-codegen/typescript-react-query`. NO escribir queries a mano.
3. Logout: `useAuthStore.logout()` + `queryClient.clear()`. SIEMPRE ambos.
4. UI: Tailwind + shadcn/ui. Componentes accesibles (labels, aria-*).
5. Rutas protegidas con guard que lee `useAuthStore`.
6. Si `mustChangePassword=true`, redirigir a /change-password y bloquear el resto.

PLAN

PASO 1 — Setup base
- Instalar: `@tanstack/react-query`, `@tanstack/react-query-devtools`, `zustand`, `graphql-request`, `react-router-dom`, `socket.io-client`, `react-hook-form`, `zod`, `@hookform/resolvers`, Tailwind, shadcn/ui (init).
- Configurar Tailwind y shadcn.
- Configurar GraphQL Code Generator:
  - `codegen.yml` apuntando al schema del backend (vía URL en dev).
  - Plugin `typescript-react-query` con `exposeQueryKeys: true`, `exposeFetcher: true`.
  - Custom fetcher en `src/lib/gqlFetcher.ts` que lee el JWT desde useAuthStore.
  - Script `pnpm gen` y `pnpm gen:watch`.
- QueryClient config: `staleTime: 30s`, `retry: 1`, `refetchOnWindowFocus: false`.

PASO 2 — Stores Zustand
- `useAuthStore`: { accessToken, refreshToken, user, permissions, setSession, logout, setMustChangePassword }. Persistido en localStorage con `zustand/middleware/persist`. NO persistir `user` ni `permissions` (se obtienen con query `me` al rehidratar).
- `useUIStore`: { sidebarOpen, theme, toggleSidebar, setTheme }.
- `useSocketStore`: { socket, isConnected, connect, disconnect }.
- `useNotificationsStore`: { items, unreadCount, addNotification, markRead, clear }.
- Helper `hasPermission(perm)` que lee de useAuthStore.

PASO 3 — Cliente GraphQL y query client
- `src/lib/gqlClient.ts`: GraphQLClient con requestMiddleware que inyecta Authorization desde useAuthStore.
- `src/lib/gqlFetcher.ts`: usado por codegen. Maneja errores 401 → intenta refresh → si falla, logout + clear cache.
- `src/lib/queryClient.ts`: QueryClient configurado.
- `App.tsx`: Provider de QueryClient + Router + Toaster (sonner o shadcn).

PASO 4 — Routing y guards
- Rutas:
  - Públicas: /login, /forgot-password, /reset-password?token=, /accept-invitation?token=
  - Privadas: /, /users, /users/:id, /roles, /profile, /change-password
- `<ProtectedRoute>`: redirige a /login si no hay accessToken. Si mustChangePassword, redirige a /change-password.
- `<PermissionGate permission="users:create">`: oculta children si no tiene permiso.

PASO 5 — Pantallas (USA EL SKILL frontend-design)
Diseño general: layout con sidebar + topbar + contenido. Tema claro/oscuro.
- Login: formulario con email + password, react-hook-form + zod, useLoginMutation.
- Forgot password: input email, useRequestPasswordResetMutation, mensaje neutro.
- Reset password: lee token de URL, formulario nuevo password + confirmación, useResetPasswordMutation.
- Accept invitation: lee token de URL, formulario nombre + apellido + password, useAcceptInvitationMutation.
- Change password (forced): formulario currentPassword + newPassword, después actualiza store y navega a home.
- Home: dashboard con tarjetas (cantidad de usuarios, invitaciones pendientes, etc.) usando queries.
- Users list: tabla con paginación, búsqueda, filtro por rol. useUsersQuery con keepPreviousData.
- User detail / edit: formulario, asignar/revocar roles (mutation con optimistic update + invalidación).
- Invite user: modal con email + selector de rol, useInviteUserMutation, onSuccess invalida `users` y `pendingInvitations`.
- Roles: lista de roles, ver permisos, asignar/revocar permisos (admin only).
- Profile: ver y editar datos propios, cambiar password.
- Notifications drawer: lee de useNotificationsStore, marca como leído.

PASO 6 — Socket.IO
- `src/lib/socket.ts`: helper para crear socket con auth.
- Hook `useSocketBootstrap()` llamado en App tras login: conecta socket, registra listeners, setea en useSocketStore.
- Listener `notification:new` → useNotificationsStore.addNotification + toast.
- Listener `user:role-changed` → queryClient.invalidateQueries(['users']) + refetch de `me`.
- Desconectar socket en logout.

PASO 7 — Tests
- Tests de stores (Zustand son funciones puras, fáciles).
- Tests de hooks de TanStack Query con `@testing-library/react` + wrapper de QueryClientProvider y MSW para mockear GraphQL.
- Test E2E básico con Playwright: login → ver lista de usuarios → invitar usuario.

PARALELIZACIÓN
- Subagente A: Pasos 1-3 (setup, codegen, stores, gqlClient).
- Una vez A termina, EN PARALELO:
  - Subagente B: Paso 4 (routing/guards) + pantallas de auth (login, forgot, reset, accept invitation, change password).
  - Subagente C: Pantallas de gestión (users list, detail, invite, roles).
  - Subagente D: Paso 6 (socket) + notifications drawer.
- Subagente E: Paso 7 (tests) al final.

ENTREGABLES
- App web funcional en http://localhost:5173.
- `pnpm gen` regenera hooks tipados desde el schema.
- README con captura/gif de los flujos principales.

Lee el schema GraphQL y el estado actual del repo, presenta el plan revisado, y NO ejecutes hasta confirmar.
```

### Checklist de aceptación de Fase 3

- [ ] Login funciona y persiste sesión tras recargar.
- [ ] Logout limpia Zustand Y QueryClient (verificar que datos no quedan en cache).
- [ ] Forzado de cambio de password redirige correctamente.
- [ ] Codegen genera hooks tipados sin errores.
- [ ] Tabla de usuarios pagina, busca y filtra.
- [ ] Invitar usuario actualiza la lista sin recargar (invalidación correcta).
- [ ] Notificaciones del socket aparecen como toast y en el drawer.
- [ ] Permisos se respetan: usuario sin `users:create` no ve el botón "Invitar".
- [ ] Tests pasan.

---

## Fase 4 — App Mobile (React Native + Expo)

**Objetivo:** app mobile con login, home, sesión persistida segura, socket, push notifications.

### Prompt para Claude Code

```
Fase 4: app mobile en React Native con Expo. Misma filosofía que web (Zustand + TanStack Query + graphql-request + codegen).

OBJETIVO
App mobile con: splash, login, recuperación de password, home con tabs, conexión a socket, push notifications vía FCM, sesión persistida en SecureStore.

DECISIONES
- Expo managed workflow.
- Para push: si usamos `expo-notifications` (Expo push service) es más fácil pero introduce intermediario. Para FCM directo en backend, mejor `@react-native-firebase/messaging` que requiere bare workflow O Expo dev build.
- DECISIÓN: usar Expo + dev build + `@react-native-firebase/messaging` para hablar FCM directo (mismo backend que web).

PLAN

PASO 1 — Setup base
- Instalar: `@tanstack/react-query`, `zustand`, `graphql-request`, `expo-secure-store`, `@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`, `react-hook-form`, `zod`, `@react-native-community/netinfo`, `nativewind` (Tailwind para RN, opcional pero recomendado).
- Configurar dev build de Expo (eas build --profile development).
- Reusar codegen del frontend web: extraer config a `/packages/graphql-codegen` o duplicar codegen.yml en mobile (mismo plugin react-query, distinto fetcher).
- Custom fetcher con AsyncStorage/SecureStore para token.

PASO 2 — Stores Zustand (idénticos a web pero con SecureStore)
- `useAuthStore` con persist + storage adapter de SecureStore:
  ```
  const secureStorage = {
    getItem: (k) => SecureStore.getItemAsync(k),
    setItem: (k, v) => SecureStore.setItemAsync(k, v),
    removeItem: (k) => SecureStore.deleteItemAsync(k),
  };
  ```
- useUIStore, useSocketStore, useNotificationsStore.

PASO 3 — TanStack Query config para RN
- focusManager con AppState (foreground/background).
- onlineManager con NetInfo.
- staleTime un poco más alto (60s) para móvil.

PASO 4 — Navegación
- RootStack: AuthStack (cuando no hay token) | AppStack (cuando hay token) | ChangePasswordScreen (cuando mustChangePassword).
- AuthStack: Login, ForgotPassword, ResetPassword (deep link).
- AppStack: BottomTabs (Inicio, Notificaciones, Perfil) + stack para detalles.
- Configurar deep linking para reset password e invitations.

PASO 5 — Pantallas
- Splash: rehidrata auth store, llama query `me`, navega según resultado.
- Login: email + password, useLoginMutation.
- ForgotPassword + ResetPassword (deep link).
- AcceptInvitation (deep link).
- ChangePassword (forced).
- Home: dashboard simple.
- Notifications: lista desde useNotificationsStore + push history.
- Profile: datos del usuario, logout, cambiar password.

PASO 6 — Socket.IO
- Mismo patrón que web. Ajuste: reconectar cuando AppState pasa a 'active' si estaba desconectado.

PASO 7 — Push Notifications con @react-native-firebase/messaging
- Configurar plugin de Expo en app.json.
- Solicitar permisos al login.
- Obtener token FCM y registrar con `useRegisterDeviceTokenMutation`. Guardar el token en useAuthStore para deregistrarlo en logout.
- Handlers:
  - `messaging().onMessage` (foreground): mostrar notificación in-app + addNotification al store.
  - `messaging().setBackgroundMessageHandler` (background/quit).
  - `messaging().onNotificationOpenedApp` y `getInitialNotification` para deep linking al tocar.
- En logout: `useUnregisterDeviceTokenMutation` + `messaging().deleteToken()`.

PASO 8 — Tests
- Stores: tests unitarios.
- Componentes: snapshots o testing-library/react-native para flujos críticos.
- Skip E2E (Detox/Maestro) si el alcance de tiempo es limitado, dejarlo documentado para Fase 5.

PARALELIZACIÓN
- Subagente A: Pasos 1-3 (setup, stores, TanStack config).
- Subagente B: Paso 4 (navegación) + Paso 5 pantallas de auth.
- Subagente C: Pantallas de Home, Notifications, Profile.
- Subagente D: Paso 6 (socket) + Paso 7 (push).
- Subagente E: Paso 8 (tests).

ENTREGABLES
- App corriendo en iOS y Android via dev build.
- README con: cómo crear dev build, configurar Firebase (google-services.json y GoogleService-Info.plist), variables de entorno.
- Demo: video o gif del flujo de login → recibir push.

Presenta el plan revisado, NO ejecutes hasta confirmar.
```

### Checklist de aceptación de Fase 4

- [ ] App arranca y rehidrata sesión desde SecureStore.
- [ ] Login funciona y navega a home.
- [ ] Forgot password vía deep link funciona.
- [ ] Cambio de password forzado bloquea el resto de la app.
- [ ] Socket conecta tras login y reconecta al volver a foreground.
- [ ] Push notifications llegan en foreground, background y app cerrada.
- [ ] Tap en push abre la pantalla correcta (deep link).
- [ ] Logout deregistra token FCM.
- [ ] Codegen funciona y genera hooks tipados.

---

## Fase 5 — Hardening, Testing y Deploy

**Objetivo:** dejar listo para producción: seguridad, observabilidad, CI/CD, documentación.

### Prompt para Claude Code

```
Fase 5: hardening, testing exhaustivo y deploy. Trabajamos sobre todo el monorepo.

OBJETIVOS
1. Seguridad: rate limiting, CORS, helmet, validación estricta.
2. Observabilidad: logs estructurados, Sentry.
3. Tests E2E del flujo crítico.
4. CI/CD con GitHub Actions.
5. Deploy: backend en Railway/Render, web en Vercel, mobile con EAS.
6. Documentación final.

PLAN

PASO 1 — Hardening del backend
- `helmet` con CSP apropiada para GraphQL playground en dev.
- CORS estricto: lista blanca de orígenes desde env.
- Rate limiting con `express-rate-limit`:
  - Global: 100 req/min por IP.
  - Login: 5 intentos / 15 min por IP+email.
  - Recuperación de password: 3 / hora por email.
- Validación con Zod en TODOS los inputs de mutations.
- Sanitización de logs: NUNCA loguear passwords, tokens, JWT completos.
- Configurar `pino` con redact de campos sensibles.
- Sentry SDK configurado en backend.

PASO 2 — Hardening del frontend (web y mobile)
- Sentry SDK en ambos.
- Web: CSP via meta tags si aplica, eliminación de console.logs en build.
- Mobile: ofuscar releases con Hermes (default Expo).

PASO 3 — Tests E2E
- Web: Playwright con flujo completo:
  - Admin invita usuario → usuario acepta → login → cambia password → ve home.
  - Usuario olvidó password → reset → login.
- Backend: tests de integración del flujo invitation + reset + role assignment.
- Mobile: opcional Detox o Maestro para login + push (puede quedar como TODO).

PASO 4 — CI con GitHub Actions
Workflow `.github/workflows/ci.yml`:
- Job lint: pnpm lint en todo el monorepo.
- Job typecheck: pnpm typecheck.
- Job test-backend: levanta Postgres como service, corre migraciones, corre tests.
- Job test-web: corre tests + Playwright contra build.
- Job build: pnpm build verifica que todo compila.
- Cache de pnpm store y de Turbo.

PASO 5 — CD
- Backend: workflow que despliega a Railway/Render en push a main.
- Web: Vercel/Netlify (auto-deploy desde main).
- Mobile: workflow EAS Build que dispara build manual (no auto, requiere aprobación).
- Migraciones: estrategia documentada (correr `db:migrate` antes del rollout).

PASO 6 — Documentación
- README raíz: arquitectura, cómo correr localmente, cómo hacer release.
- README por app: detalles específicos.
- `docs/architecture.md`: diagrama (puedes usar mermaid).
- `docs/runbook.md`: cómo reaccionar ante incidentes (BD caída, FCM rate limited, etc.).
- Colección de queries GraphQL en `docs/graphql-examples.md`.

PARALELIZACIÓN
- Subagente A: Paso 1 (hardening backend).
- Subagente B: Paso 2 (hardening frontends).
- Subagente C: Paso 3 (tests E2E).
- Subagente D: Pasos 4-5 (CI/CD).
- Subagente E: Paso 6 (docs) — consolida al final.

ENTREGABLES
- CI verde en main.
- Deploy de staging funcionando.
- Documentación completa.
- Checklist de "production readiness" en README raíz.

Presenta plan revisado, NO ejecutes hasta confirmar.
```

### Checklist de aceptación de Fase 5

- [ ] CI corre en cada PR y en main.
- [ ] Rate limiting probado (5 intentos fallidos de login → bloqueo).
- [ ] Sentry recibe errores de las 3 apps.
- [ ] Playwright corre en CI y verifica flujo completo.
- [ ] Backend desplegado y accesible.
- [ ] Web desplegada y accesible.
- [ ] Mobile build de producción generado con EAS.
- [ ] Docs completas y actualizadas.

---

## Anexo — Prompts de soporte

### A1. Prompt para retomar trabajo en una sesión nueva

```
Estamos a mitad de la Fase X del proyecto. Antes de continuar:
1. Lee el README raíz y el README de la app que vamos a tocar.
2. Revisa el último commit y el estado de los tests (pnpm test).
3. Identifica qué tareas de la fase ya están hechas y cuáles faltan según el checklist en `prompts-claude-code.md`.
4. Resume el estado y propón el siguiente paso. NO ejecutes hasta confirmar.
```

### A2. Prompt para revisión de código de una fase

```
Acabas de terminar la Fase X. Hazme una revisión crítica:
1. Usa subagentes en paralelo para revisar:
   - Subagente A: seguridad (queries SQL, validación, autenticación, secrets en logs).
   - Subagente B: arquitectura y separación de responsabilidades.
   - Subagente C: tests (cobertura, casos faltantes).
   - Subagente D: performance (N+1, índices DB, refetches innecesarios).
2. Cada subagente entrega un reporte con: hallazgos, severidad (crítica/alta/media/baja), sugerencias.
3. Tú consolidas y me das un plan de acción priorizado.
```

### A3. Prompt para agregar una nueva entidad de negocio

```
Necesito agregar la entidad `<Entidad>` con campos: <lista>.
Sigue exactamente el patrón del proyecto:
1. Migración con node-pg-migrate.
2. Repositorio con queries SQL parametrizadas y mappers snake↔camel.
3. Service con lógica.
4. Resolver GraphQL con auth/permisos.
5. Codegen + hooks en web y mobile.
6. Pantalla CRUD en web (lista + detalle + crear + editar).
7. Tests de repositorio + tests de hook.

Usa subagentes en paralelo para backend / web / mobile una vez la migración esté lista.
```

### A4. Skills disponibles que Claude Code debe usar

| Skill | Cuándo usarlo |
|---|---|
| `frontend-design` | Cuando se diseñen pantallas en React (Fase 3) y opcionalmente como referencia en RN (Fase 4). |
| `product-self-knowledge` | Si dudas sobre versiones de modelos Claude, SDK, o features de la API Anthropic. |
| `skill-creator` | Si durante el proyecto descubres patrones repetidos que vale la pena destilar en un skill propio del repo. |

### A5. Convención de prompts cuando algo falla

```
La tarea X falló con el error: <pegar error completo>.
1. NO intentes parchar a ciegas.
2. Reproduce localmente y aísla la causa raíz.
3. Si es un bug en código que escribiste, arréglalo y agrega un test que lo cubra.
4. Si es un problema de configuración, documenta en el README cómo evitarlo.
5. Resúmeme la causa, la solución y qué cambiaste antes de continuar.
```

### A6. Notas finales sobre subagentes

- **Cuándo paralelizar:** tareas independientes (módulos distintos, apps distintas, capas distintas).
- **Cuándo NO paralelizar:** dependencias secuenciales (migraciones antes que repos, repos antes que resolvers).
- **Coordinación:** un agente principal sintetiza y resuelve conflictos al final. Cada subagente reporta archivos creados/modificados.
- **Tamaño de subagente:** prefiere 3-5 subagentes grandes a 10 pequeños — el overhead de contexto importa.

---

**Última actualización del documento:** ajustar fecha al usar.

**Stack confirmado:**
- Backend: Node + Express + Apollo Server + Socket.IO + PostgreSQL (`pg`, sin ORM) + node-pg-migrate + Firebase Admin
- Web: React + Vite + TS + Zustand + TanStack Query + graphql-request + GraphQL Codegen + Tailwind + shadcn/ui
- Mobile: React Native + Expo (dev build) + TS + Zustand + TanStack Query + graphql-request + @react-native-firebase/messaging
