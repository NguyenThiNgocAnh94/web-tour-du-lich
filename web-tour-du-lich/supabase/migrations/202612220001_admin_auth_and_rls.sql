-- ============================================================================
-- Migration: Schema, Row Level Security (RLS), and Admin Server-Side RPCs
-- Bảo vệ phân hệ Admin ở tầng database (PostgreSQL + Supabase Auth)
-- ============================================================================

CREATE TYPE public.user_role AS ENUM ('member', 'admin');
CREATE TYPE public.order_status AS ENUM (
  'cho_xac_nhan',
  'da_xac_nhan',
  'da_dat_coc',
  'da_thanh_toan',
  'da_di_tour',
  'da_huy'
);
CREATE TYPE public.payment_type AS ENUM ('dat_coc', 'thanh_toan');

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  ho_ten text NOT NULL,
  so_dien_thoai text NOT NULL DEFAULT '',
  dia_chi text NOT NULL DEFAULT '',
  role public.user_role NOT NULL DEFAULT 'member',
  bi_khoa boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.tours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ten_tour text NOT NULL,
  mo_ta text NOT NULL DEFAULT '',
  lich_trinh jsonb NOT NULL DEFAULT '[]'::jsonb,
  diem_den text NOT NULL,
  khu_vuc text NOT NULL DEFAULT 'mien_bac',
  anh_bia_url text,
  gia integer NOT NULL CHECK (gia >= 0),
  so_ngay integer NOT NULL CHECK (so_ngay >= 1),
  ngay_khoi_hanh date NOT NULL,
  so_cho_toi_da integer NOT NULL CHECK (so_cho_toi_da >= 1),
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.dat_tour (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ma_don text UNIQUE NOT NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(id),
  tour_id uuid NOT NULL REFERENCES public.tours(id),
  so_khach integer NOT NULL CHECK (so_khach >= 1),
  don_gia_luc_dat integer NOT NULL CHECK (don_gia_luc_dat >= 0),
  tong_tien integer NOT NULL CHECK (tong_tien >= 0),
  trang_thai public.order_status NOT NULL DEFAULT 'cho_xac_nhan',
  ho_ten_lien_he text NOT NULL,
  sdt_lien_he text NOT NULL,
  ghi_chu text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.lich_su_trang_thai (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dat_tour_id uuid NOT NULL REFERENCES public.dat_tour(id) ON DELETE CASCADE,
  tu_trang_thai public.order_status,
  den_trang_thai public.order_status NOT NULL,
  nguoi_doi uuid NOT NULL REFERENCES public.profiles(id),
  ly_do text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.thanh_toan (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dat_tour_id uuid NOT NULL REFERENCES public.dat_tour(id) ON DELETE CASCADE,
  loai public.payment_type NOT NULL,
  so_tien integer NOT NULL CHECK (so_tien > 0),
  ngay_nhan date NOT NULL,
  ghi_chu text NOT NULL DEFAULT '',
  nguoi_ghi uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Hàm kiểm tra quyền Admin thực thi ở database (SECURITY DEFINER tránh đệ quy RLS)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND bi_khoa = false
  );
$$;

-- Chặn thành viên tự nâng quyền role hoặc tự mở khóa bi_khoa
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role OR NEW.bi_khoa IS DISTINCT FROM OLD.bi_khoa THEN
      RAISE EXCEPTION 'Forbidden: only admin can update role or lock status' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_role_escalation();

-- Bật RLS cho mọi bảng
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dat_tour ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lich_su_trang_thai ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.thanh_toan ENABLE ROW LEVEL SECURITY;

-- Policies: tours
CREATE POLICY "tours_public_read_active" ON public.tours
  FOR SELECT USING (deleted_at IS NULL OR public.is_admin());
CREATE POLICY "tours_admin_write" ON public.tours
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Policies: profiles
CREATE POLICY "profiles_read_own_or_admin" ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.is_admin());
CREATE POLICY "profiles_update_own_or_admin" ON public.profiles
  FOR UPDATE USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

-- Policies: dat_tour
CREATE POLICY "dat_tour_read_own_or_admin" ON public.dat_tour
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());

-- Policies: lich_su_trang_thai & thanh_toan
CREATE POLICY "history_read_own_or_admin" ON public.lich_su_trang_thai
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.dat_tour d
      WHERE d.id = dat_tour_id AND d.user_id = auth.uid()
    )
  );

CREATE POLICY "payments_read_own_or_admin" ON public.thanh_toan
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.dat_tour d
      WHERE d.id = dat_tour_id AND d.user_id = auth.uid()
    )
  );
CREATE POLICY "payments_admin_insert" ON public.thanh_toan
  FOR INSERT WITH CHECK (public.is_admin());

-- RPC chuyển trạng thái đơn dành riêng cho Admin
CREATE OR REPLACE FUNCTION public.admin_transition_order(
  p_order_id uuid,
  p_next_status public.order_status,
  p_ly_do text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_curr public.order_status;
  v_valid boolean := false;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin role required' USING ERRCODE = '42501';
  END IF;

  SELECT trang_thai INTO v_curr FROM public.dat_tour WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF p_next_status = 'da_huy' AND v_curr NOT IN ('da_di_tour', 'da_huy') THEN
    v_valid := true;
  ELSIF (v_curr = 'cho_xac_nhan' AND p_next_status = 'da_xac_nhan')
     OR (v_curr = 'da_xac_nhan' AND p_next_status = 'da_dat_coc')
     OR (v_curr = 'da_dat_coc' AND p_next_status = 'da_thanh_toan')
     OR (v_curr = 'da_thanh_toan' AND p_next_status = 'da_di_tour') THEN
    v_valid := true;
  END IF;

  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid status transition from % to %', v_curr, p_next_status;
  END IF;

  UPDATE public.dat_tour
  SET trang_thai = p_next_status, updated_at = now()
  WHERE id = p_order_id;

  INSERT INTO public.lich_su_trang_thai (dat_tour_id, tu_trang_thai, den_trang_thai, nguoi_doi, ly_do)
  VALUES (p_order_id, v_curr, p_next_status, auth.uid(), p_ly_do);
END;
$$;
