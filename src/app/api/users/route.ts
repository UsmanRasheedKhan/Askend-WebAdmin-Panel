import { supabase } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    let query = supabase.from('user_profiles').select('*', { count: 'exact' });

    // Get pagination params from query string
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const status = searchParams.get('status');
    const role = searchParams.get('role');
    const search = searchParams.get('search');

    // Apply role filter (case-insensitive if needed)
    if (role && role !== 'all') {
      query = query.eq('user_role', role);
    }

    // Apply search filter
    if (search) {
      query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);
    }

    // Apply status filter - support multiple statuses separated by commas
    if (status && status !== 'all') {
      const statuses = status.split(',').map(s => s.trim());
      if (statuses.length > 1) {
        query = query.in('status', statuses);
      } else {
        query = query.eq('status', status);
      }
    }

    const start = (page - 1) * limit;
    query = query.range(start, start + limit - 1);

    const { data, error, count } = await query;

    if (error) {
      console.error('Database error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const mapped = (data || []).map((row: any) => ({
      id: row.user_id || row.id,
      user_id: row.user_id,
      full_name: row.full_name,
      email: row.email || row.profession || 'N/A',
      user_role: row.user_role || 'filler',
      wallet_balance: row.wallet_balance ?? 0,
      created_at: row.created_at || new Date().toISOString(),
      status: row.status || 'active',
      suspension_end_date: row.suspension_end_date || null,
      total_reports: row.total_reports || 0,
    }));

    const total_pages = Math.ceil((count || 0) / limit);

    return NextResponse.json({
      data: mapped,
      total: count || 0,
      total_pages,
      page,
      limit,
    });
  } catch (error) {
    console.error('Server error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
