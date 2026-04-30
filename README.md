# Portal Devotion

Portal MLM para a marca Devotion (Django + React + Supabase).

## Documentação
- Deploy: [DEPLOY.md](./DEPLOY.md)

## Stack
- Backend: Django + DRF + SimpleJWT + Poetry
- Frontend: React + Vite + Tailwind CSS + Zustand
- Base de dados: Supabase PostgreSQL
- Infra local: Docker + docker-compose

## Credenciais de desenvolvimento
- Admin: `admin` / `devotion2024`
- Frontend: `http://localhost:5182`
- API: `http://localhost:8002/api/`

Atenção: **Alterar password do admin em produção**.

## Como iniciar
```bash
docker-compose up --build
```

## Páginas e URLs
### Públicas
- `/catalogo`
- `/login`
- `/registar`

### Autenticadas (Distribuidora)
- `/dashboard`
- `/produtos`
- `/encomendas`
- `/rede`
- `/perfil`

### Autenticadas (Admin)
- `/dashboard`
- `/encomendas`
- `/rede`
- `/perfil`
- `/admin/dashboard`
- `/admin/utilizadores`
- `/admin/configuracoes`

## Endpoints API por funcionalidade
### Saúde
- `GET /api/health/`

### Autenticação
- `POST /api/auth/login/`
- `POST /api/auth/refresh/`
- `POST /api/auth/logout/`
- `GET /api/auth/me/`
- `PUT /api/auth/profile/`
- `POST /api/auth/register/`

### Produtos
- `GET /api/products/` (catálogo público)
- `GET /api/products/distribuidora/` (protegido)
- `POST /api/products/` (admin)
- `PUT /api/products/<id>/` (admin)
- `DELETE /api/products/<id>/` (admin, soft delete)

### Encomendas
- `POST /api/orders/`
- `GET /api/orders/`
- `GET /api/orders/<order_code>/`
- `POST /api/orders/<order_code>/confirm/` (admin)
- `POST /api/orders/<order_code>/cancel/` (admin)

### Rede
- `GET /api/network/my-tree/`
- `GET /api/network/my-stats/`
- `GET /api/network/commissions/`

### Administração
- `GET /api/admin/users/`
- `GET /api/admin/users/<id>/`
- `PUT /api/admin/users/<id>/`
- `GET /api/admin/dashboard/`
- `GET /api/admin/config/`
- `PUT /api/admin/config/<key>/`
- `GET /api/admin/ranks/`
- `POST /api/admin/ranks/`
- `PUT /api/admin/ranks/<id>/`
- `DELETE /api/admin/ranks/<id>/`
- `GET /api/admin/commission-rules/`
- `POST /api/admin/commission-rules/`
- `PUT /api/admin/commission-rules/<id>/`
- `DELETE /api/admin/commission-rules/<id>/`

## Operações recorrentes
### Reset mensal
```bash
cd backend
poetry run python manage.py monthly_reset
```

Script para cron:
```bash
cd backend
./cron_monthly_reset.sh
```

Exemplo de cron (dia 1, 00:00):
```cron
0 0 1 * * /path/to/cron_monthly_reset.sh
```
