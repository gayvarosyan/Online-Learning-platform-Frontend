# LearnHub Console — Angular Frontend

An Angular 20 single-page app for the **Online Learning Platform** microservices. It talks to the
system through the API gateway (`http://localhost:8080`) and covers the full domain flow: register
users, sign in with their credentials, browse the course catalog, self-enroll, take payments, and
watch the event-driven notifications roll in.

Registered users can **log in** (JWT stored in the browser, attached to every request by an HTTP
interceptor). Once signed in they get a student experience — **Browse Courses** and **My Learning** —
guarded by a route guard that redirects anonymous visitors to the login page. The management pages
(Users, Courses, Enrollments, Payments, Notifications) remain available for running the system.

## Stack

- Angular 20 (standalone components, signals, new control flow)
- TypeScript, RxJS, `HttpClient`
- Template-driven forms with validation
- A dev proxy to the gateway (no CORS friction)

## Project layout

```
src/app/
├── core/                       # cross-cutting code
│   ├── models.ts               # API types (User, Auth, Course, Enrollment, Payment, Notification)
│   ├── api.config.ts           # API base path ("/api", proxied to the gateway)
│   ├── error.util.ts           # turns backend ErrorResponse into a readable message
│   ├── auth.service.ts         # login/logout, token + current-user state (signals)
│   ├── auth.interceptor.ts     # attaches the bearer token to outgoing requests
│   ├── auth.guard.ts           # protects student routes, redirects to /login
│   ├── user.service.ts
│   ├── course.service.ts
│   ├── enrollment.service.ts
│   ├── payment.service.ts
│   └── notification.service.ts
├── features/
│   ├── login/                  # sign in with username + password
│   ├── catalog/                # browse courses and self-enroll (guarded)
│   ├── my-learning/            # the signed-in user's enrollments + payments (guarded)
│   ├── dashboard/              # overview + guided flow
│   ├── users/                  # register (with password) + list users
│   ├── courses/                # create + list courses
│   ├── enrollments/            # enroll a user, list a user's enrollments
│   ├── payments/               # take a payment, list a user's payments
│   └── notifications/          # event log from the notification service
├── app.ts / app.html / app.css # shell + sidebar navigation
├── app.routes.ts               # lazy-loaded routes
└── app.config.ts               # providers (router + HttpClient)
```

## How it connects to the backend

The app calls relative URLs under `/api`. In development, `proxy.conf.json` forwards `/api/*` to
`http://localhost:8080` (the Spring Cloud Gateway), which routes to the right microservice. This
means the browser only ever talks to one origin, so there are no CORS issues. The gateway is also
configured with permissive CORS, so a production build served from any host works too.

| UI page | Gateway endpoint(s) |
| --- | --- |
| Users | `GET/POST /api/users` |
| Courses | `GET/POST /api/courses` |
| Enrollments | `GET/POST /api/enrollments`, `GET /api/users`, `GET /api/courses` |
| Payments | `GET/POST /api/payments`, `GET /api/users`, `GET /api/courses` |
| Notifications | `GET /api/notifications` |

## Run

```bash
# 1. Start the backend first (from the microservice project root)
docker-compose up --build

# 2. Then start the frontend
npm install        # only needed the first time
npm start          # ng serve with the gateway proxy -> http://localhost:4200
```

Open http://localhost:4200. Follow the dashboard's suggested flow:
register a user (with a password) → create a course → **sign in** as that user → **Browse Courses**
and enroll → check **My Learning** → open **Notifications** and hit *Refresh* to see the
`UserCreatedEvent`, `EnrollmentCreatedEvent`, and `PaymentCompletedEvent` results.

> If the dashboard shows "Cannot reach the API gateway", the backend isn't up yet — start
> `docker-compose` and reload.

## Build & test

```bash
npm run build      # production build into dist/
npm test           # unit tests (Karma)
```
