import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();

    // 1. Authenticate user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Parse payload
    const { refereeEmail } = await req.json();
    if (!refereeEmail || !refereeEmail.includes('@')) {
      return NextResponse.json({ error: 'Please enter a valid email address' }, { status: 400 });
    }

    if (refereeEmail.toLowerCase() === user.email?.toLowerCase()) {
      return NextResponse.json({ error: 'You cannot refer yourself' }, { status: 400 });
    }

    // 3. Create referral record
    const { error: insertError } = await supabase
      .from('referrals')
      .insert({
        referrer_id: user.id,
        referee_email: refereeEmail.toLowerCase(),
        status: 'pending',
      });

    if (insertError) {
      if (insertError.code === '23505') { // Postgres unique constraint violation
        return NextResponse.json({ error: 'This email has already been referred' }, { status: 400 });
      }
      console.error('Error inserting referral:', insertError);
      return NextResponse.json({ error: 'Failed to record referral' }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: `Successfully referred ${refereeEmail}!` });

  } catch (error: any) {
    console.error('Referral API route error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient();

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: referrals, error: fetchError } = await supabase
      .from('referrals')
      .select('*')
      .eq('referrer_id', user.id)
      .order('created_at', { ascending: false });

    if (fetchError) {
      console.error('Error fetching referrals:', fetchError);
      return NextResponse.json({ error: 'Failed to retrieve referrals' }, { status: 500 });
    }

    return NextResponse.json({ referrals });

  } catch (error: any) {
    console.error('Referral GET API route error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
