import { NextRequest, NextResponse } from 'next/server'
import { getActivity, patchActivity } from '../../../lib/activity-store'

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const record = getActivity(id)
  if (!record) return NextResponse.json({ error: 'Activity not found.' }, { status: 404 })
  return NextResponse.json({ record })
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const body = await request.json().catch(() => null)
  const record = patchActivity(id, body ?? {})
  if (!record) return NextResponse.json({ error: 'Activity not found.' }, { status: 404 })
  return NextResponse.json({ record })
}
