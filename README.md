# Campus Task (PWA)

Aplicación web progresiva (PWA) responsiva para móvil y escritorio, basada en economía colaborativa y comunidad hiperlocal.

## Estructura (Clean Architecture)
- `src/assets/` — Estilos responsivos, variables de tema e imágenes.
- `src/data/` — Persistencia local (`localStorage`/caché), configuración Firebase y repositorios.
- `src/domain/` — Modelos, interfaces, casos de uso (CRUD) y servicio de moderación.
- `src/presentation/` — UI Kit (Sidebar Desktop + BottomNav Móvil), pantallas, navegación y ViewModel.

## Flujo Git (GitFlow)
- `main`: Producción (GitHub Pages).
- `develop`: Integración continua.
- `feature/*`: Nuevas funcionalidades.
- `bugfix/*`: Correcciones.
- `release/*`: Preparación de versiones.
