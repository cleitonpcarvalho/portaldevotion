ALTER TABLE public.django_migrations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS backend_full_access ON public.django_migrations;
CREATE POLICY "backend_full_access" ON public.django_migrations
  FOR ALL
  USING (true)
  WITH CHECK (true);

ALTER TABLE public.django_content_type ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS backend_full_access ON public.django_content_type;
CREATE POLICY "backend_full_access" ON public.django_content_type
  FOR ALL
  USING (true)
  WITH CHECK (true);

ALTER TABLE public.auth_permission ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS backend_full_access ON public.auth_permission;
CREATE POLICY "backend_full_access" ON public.auth_permission
  FOR ALL
  USING (true)
  WITH CHECK (true);

ALTER TABLE public.auth_group ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS backend_full_access ON public.auth_group;
CREATE POLICY "backend_full_access" ON public.auth_group
  FOR ALL
  USING (true)
  WITH CHECK (true);

ALTER TABLE public.auth_group_permissions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS backend_full_access ON public.auth_group_permissions;
CREATE POLICY "backend_full_access" ON public.auth_group_permissions
  FOR ALL
  USING (true)
  WITH CHECK (true);

ALTER TABLE public.auth_user_groups ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS backend_full_access ON public.auth_user_groups;
CREATE POLICY "backend_full_access" ON public.auth_user_groups
  FOR ALL
  USING (true)
  WITH CHECK (true);

ALTER TABLE public.auth_user_user_permissions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS backend_full_access ON public.auth_user_user_permissions;
CREATE POLICY "backend_full_access" ON public.auth_user_user_permissions
  FOR ALL
  USING (true)
  WITH CHECK (true);

ALTER TABLE public.auth_user ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS backend_full_access ON public.auth_user;
CREATE POLICY "backend_full_access" ON public.auth_user
  FOR ALL
  USING (true)
  WITH CHECK (true);

ALTER TABLE public.django_admin_log ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS backend_full_access ON public.django_admin_log;
CREATE POLICY "backend_full_access" ON public.django_admin_log
  FOR ALL
  USING (true)
  WITH CHECK (true);

ALTER TABLE public.django_session ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS backend_full_access ON public.django_session;
CREATE POLICY "backend_full_access" ON public.django_session
  FOR ALL
  USING (true)
  WITH CHECK (true);

ALTER TABLE public.network_systemconfig ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS backend_full_access ON public.network_systemconfig;
CREATE POLICY "backend_full_access" ON public.network_systemconfig
  FOR ALL
  USING (true)
  WITH CHECK (true);

ALTER TABLE public.network_rank ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS backend_full_access ON public.network_rank;
CREATE POLICY "backend_full_access" ON public.network_rank
  FOR ALL
  USING (true)
  WITH CHECK (true);

ALTER TABLE public.network_commissionrule ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS backend_full_access ON public.network_commissionrule;
CREATE POLICY "backend_full_access" ON public.network_commissionrule
  FOR ALL
  USING (true)
  WITH CHECK (true);

ALTER TABLE public.accounts_userprofile ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS backend_full_access ON public.accounts_userprofile;
CREATE POLICY "backend_full_access" ON public.accounts_userprofile
  FOR ALL
  USING (true)
  WITH CHECK (true);

ALTER TABLE public.orders_order ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS backend_full_access ON public.orders_order;
CREATE POLICY "backend_full_access" ON public.orders_order
  FOR ALL
  USING (true)
  WITH CHECK (true);

ALTER TABLE public.orders_orderitem ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS backend_full_access ON public.orders_orderitem;
CREATE POLICY "backend_full_access" ON public.orders_orderitem
  FOR ALL
  USING (true)
  WITH CHECK (true);

ALTER TABLE public.products_product ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS backend_full_access ON public.products_product;
CREATE POLICY "backend_full_access" ON public.products_product
  FOR ALL
  USING (true)
  WITH CHECK (true);

ALTER TABLE public.commissions_commissionentry ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS backend_full_access ON public.commissions_commissionentry;
CREATE POLICY "backend_full_access" ON public.commissions_commissionentry
  FOR ALL
  USING (true)
  WITH CHECK (true);

ALTER TABLE public.commissions_monthlystatement ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS backend_full_access ON public.commissions_monthlystatement;
CREATE POLICY "backend_full_access" ON public.commissions_monthlystatement
  FOR ALL
  USING (true)
  WITH CHECK (true);

ALTER TABLE public.token_blacklist_outstandingtoken ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS backend_full_access ON public.token_blacklist_outstandingtoken;
CREATE POLICY "backend_full_access" ON public.token_blacklist_outstandingtoken
  FOR ALL
  USING (true)
  WITH CHECK (true);

ALTER TABLE public.token_blacklist_blacklistedtoken ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS backend_full_access ON public.token_blacklist_blacklistedtoken;
CREATE POLICY "backend_full_access" ON public.token_blacklist_blacklistedtoken
  FOR ALL
  USING (true)
  WITH CHECK (true);
