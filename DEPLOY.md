# Como fazer deploy em produção

## Variáveis de ambiente obrigatórias
- `DATABASE_URL`: ligação PostgreSQL (Supabase)
- `SUPABASE_URL`: URL do projeto Supabase
- `SUPABASE_PUBLISHABLE_KEY`: chave pública Supabase
- `DJANGO_SECRET_KEY`: chave secreta do Django
- `DEBUG`: `False` em produção
- `ALLOWED_HOSTS`: domínios permitidos (separados por vírgula)
- `CORS_ALLOWED_ORIGINS`: origens frontend permitidas (separadas por vírgula)
- `VITE_API_BASE_URL`: URL pública da API para o frontend

## Base de dados
- Supabase já configurado
- Correr: `python manage.py migrate`
- Correr: `python manage.py create_admin`
- Correr: `python manage.py apply_rls`

## Reset mensal
- Configurar cron: `0 0 1 * * /path/to/cron_monthly_reset.sh`

## Frontend
- Atualizar `VITE_API_BASE_URL` para o domínio de produção
- Correr: `npm run build`
- Servir pasta `dist/` com nginx ou similar

## Backend
- Definir `DEBUG=False`
- Definir `ALLOWED_HOSTS` com o domínio real
- Correr: `python manage.py collectstatic`
