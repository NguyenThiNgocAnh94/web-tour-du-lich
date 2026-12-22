// Supabase Edge Function: Bảo vệ toàn bộ endpoint /admin/* phía server
// Xác thực JWT từ Supabase Auth và kiểm tra profiles.role === 'admin' && !bi_khoa

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS',
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' },
  })
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS })
  }

  const authHeader = req.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return jsonResponse(401, {
      error: 'Unauthorized',
      message: 'Thiếu token xác thực Bearer.',
    })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  const supabaseClient = createClient(supabaseUrl, supabaseServiceKey)

  const token = authHeader.slice('Bearer '.length).trim()
  const { data: userData, error: userErr } = await supabaseClient.auth.getUser(token)
  if (userErr || !userData.user) {
    return jsonResponse(401, {
      error: 'Unauthorized',
      message: 'Token không hợp lệ hoặc đã hết hạn.',
    })
  }

  const { data: profile, error: profileErr } = await supabaseClient
    .from('profiles')
    .select('id, role, bi_khoa, ho_ten')
    .eq('id', userData.user.id)
    .single()

  if (profileErr || !profile || profile.bi_khoa || profile.role !== 'admin') {
    return jsonResponse(403, {
      error: 'Forbidden',
      message: 'Chỉ Quản trị viên (role === admin) mới được phép gọi endpoint này.',
    })
  }

  const url = new URL(req.url)
  const pathname = url.pathname.replace(/^\/admin-api/, '') || '/'

  if (pathname === '/admin/orders' && req.method === 'GET') {
    const { data, error } = await supabaseClient
      .from('dat_tour')
      .select('*, tours(ten_tour, diem_den), thanh_toan(*), lich_su_trang_thai(*)')
      .order('created_at', { ascending: false })
    if (error) return jsonResponse(400, { message: error.message })
    return jsonResponse(200, { orders: data })
  }

  if (pathname === '/admin/tours' && req.method === 'POST') {
    const payload = await req.json()
    const { data, error } = await supabaseClient
      .from('tours')
      .insert({ ...payload, updated_at: new Date().toISOString() })
      .select()
      .single()
    if (error) return jsonResponse(400, { message: error.message })
    return jsonResponse(201, { tour: data })
  }

  if (pathname === '/admin/session' && req.method === 'GET') {
    return jsonResponse(200, { ok: true, admin: profile })
  }

  return jsonResponse(404, { message: 'Admin endpoint không tồn tại.' })
})
