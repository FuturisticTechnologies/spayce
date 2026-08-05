import { supabaseAdmin } from './supabase'

export const PAGE_SIZE = 20

// ── Users ──────────────────────────────────────────────────────────────────

export async function listProfiles(search: string, page: number) {
  let query = supabaseAdmin
    .from('profiles')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1)

  if (search) query = query.ilike('display_name', `%${search}%`)

  return query
}

export async function getProfileById(id: string) {
  const [profileRes, authRes] = await Promise.all([
    supabaseAdmin.from('profiles').select('*').eq('id', id).single(),
    supabaseAdmin.auth.admin.getUserById(id),
  ])
  return {
    profile: profileRes.data,
    authUser: authRes.data.user,
    error: profileRes.error ?? authRes.error,
  }
}

export async function suspendUser(id: string, suspend: boolean) {
  return supabaseAdmin.auth.admin.updateUserById(id, {
    ban_duration: suspend ? '876000h' : 'none',
  })
}

// ── Spaces ─────────────────────────────────────────────────────────────────

export async function listSpaces(search: string, status: string, page: number) {
  let query = supabaseAdmin
    .from('spaces')
    .select('*, profiles!spaces_created_by_fkey(display_name)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1)

  if (search) query = query.ilike('title', `%${search}%`)
  if (status) query = query.eq('status', status)

  return query
}

export async function getSpaceById(id: string) {
  return supabaseAdmin
    .from('spaces')
    .select('*, profiles!spaces_created_by_fkey(display_name, id)')
    .eq('id', id)
    .single()
}

export async function deactivateSpace(id: string) {
  return supabaseAdmin.from('spaces').update({ status: 'closed' }).eq('id', id)
}

// ── Requests ───────────────────────────────────────────────────────────────

export async function listRequests(search: string, status: string, page: number) {
  let query = supabaseAdmin
    .from('requests')
    .select('*, profiles!requests_sender_user_id_fkey(display_name)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1)

  if (search) query = query.ilike('title', `%${search}%`)
  if (status) query = query.eq('status', status)

  return query
}

export async function getRequestById(id: string) {
  return supabaseAdmin
    .from('requests')
    .select('*, profiles!requests_sender_user_id_fkey(display_name, id)')
    .eq('id', id)
    .single()
}

export async function cancelRequest(id: string) {
  return supabaseAdmin.from('requests').update({ status: 'cancelled' }).eq('id', id)
}

// ── Wallets ────────────────────────────────────────────────────────────────

export async function getWalletState(userId: string) {
  const [walletRes, ledgerRes, allowanceRes] = await Promise.all([
    supabaseAdmin.from('user_wallets').select('*').eq('user_id', userId).single(),
    supabaseAdmin
      .from('wallet_ledger')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50),
    supabaseAdmin
      .from('user_monthly_allowance_usage')
      .select('*')
      .eq('user_id', userId)
      .order('month', { ascending: false })
      .limit(3),
  ])
  return {
    wallet: walletRes.data,
    ledger: ledgerRes.data ?? [],
    allowance: allowanceRes.data ?? [],
  }
}

export async function listWallets(page: number) {
  return supabaseAdmin
    .from('user_wallets')
    .select('*, profiles(display_name, role)', { count: 'exact' })
    .order('updated_at', { ascending: false })
    .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1)
}

export async function adjustWallet(
  adminId: string,
  userId: string,
  spacesAdjust: number,
  requestsAdjust: number,
  reason: string
) {
  // Direct DB update using service role (bypasses profile role check in existing RPC)
  const [walletUpdate, ledgerInsert, auditInsert] = await Promise.all([
    supabaseAdmin.rpc('admin_adjust_wallet', {
      p_admin_user_id: adminId,
      p_target_user_id: userId,
      p_spaces_adjust: spacesAdjust,
      p_requests_adjust: requestsAdjust,
      p_reason: reason,
    }),
    Promise.resolve(null), // handled inside RPC
    writeAuditLog(adminId, 'wallet_adjust', 'user', userId, { spacesAdjust, requestsAdjust, reason }),
  ])
  return walletUpdate
}

// ── Transactions ───────────────────────────────────────────────────────────

export async function listTransactions(userId: string, page: number) {
  let query = supabaseAdmin
    .from('billing_transactions')
    .select('*, billing_products(pack_type, quantity)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1)

  if (userId) query = query.eq('user_id', userId)

  return query
}

// ── Product catalog ────────────────────────────────────────────────────────

export async function listProducts() {
  return supabaseAdmin
    .from('billing_products')
    .select('*')
    .order('pack_type')
    .order('quantity')
}

export async function updateProduct(id: string, patch: Record<string, unknown>) {
  return supabaseAdmin.from('billing_products').update(patch).eq('id', id)
}

// ── Promo config ───────────────────────────────────────────────────────────

export async function getPromoConfig() {
  return supabaseAdmin.from('billing_config').select('*').limit(1).single()
}

export async function updatePromoConfig(patch: Record<string, unknown>) {
  return supabaseAdmin.from('billing_config').update(patch).neq('id', '00000000-0000-0000-0000-000000000000')
}

// ── Moderation ─────────────────────────────────────────────────────────────

export async function listReports(status: string, page: number) {
  let query = supabaseAdmin
    .from('user_reports')
    .select(
      '*, reporter:profiles!user_reports_reporter_id_fkey(display_name), reported:profiles!user_reports_reported_id_fkey(display_name)',
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1)

  if (status) query = query.eq('status', status)

  return query
}

export async function updateReportStatus(id: string, status: 'reviewed' | 'dismissed') {
  return supabaseAdmin.from('user_reports').update({ status }).eq('id', id)
}

// ── Audit log ──────────────────────────────────────────────────────────────

export async function writeAuditLog(
  adminId: string,
  action: string,
  targetType: string,
  targetId: string,
  payload?: Record<string, unknown>
) {
  return supabaseAdmin.from('admin_audit_log').insert({
    admin_id: adminId,
    action,
    target_type: targetType,
    target_id: targetId,
    payload: payload ?? {},
  })
}

export async function listAuditLog(page: number) {
  return supabaseAdmin
    .from('admin_audit_log')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1)
}

// ── Reports / metrics ──────────────────────────────────────────────────────

export async function getDashboardMetrics() {
  const [users, spaces, requests, transactions] = await Promise.all([
    supabaseAdmin.from('profiles').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('spaces').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('requests').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('billing_transactions').select('id', { count: 'exact', head: true }),
  ])
  return {
    totalUsers: users.count ?? 0,
    totalSpaces: spaces.count ?? 0,
    totalRequests: requests.count ?? 0,
    totalTransactions: transactions.count ?? 0,
  }
}
