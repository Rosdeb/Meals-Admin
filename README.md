# Meals Admin (web)

Admin dashboard for managers and owners of Meals Pro. Members cannot use it.

    cp .env.example .env     # set VITE_API_BASE_URL (must end with /api/v1)
    npm install
    npm run dev              # development
    npm run build            # production build in dist/ (static files)
    npm test                 # calculation + route-guard tests

Same backend as the mobile app. The meal-rate / balance maths in `src/lib/calc.ts` mirrors the app's engine.
