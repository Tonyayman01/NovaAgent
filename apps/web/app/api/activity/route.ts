import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { listActivities, upsertActivity } from '../../lib/activity-store'

const activitySchema = z.object({
  id: z.string().min(1),
  walletAddress: z.string().optional(),
  source: z.literal('extension'),
  category: z.enum(['CHAT', 'SWAP', 'TRANSFER', 'PRICE_CHECK', 'SCHEDULED_ACTION']),
  originalMessage: z.string().min(1),
  responseSummary: z.string().optional(),
  status: z.enum(['ANSWERED', 'PREPARED', 'AWAITING_APPROVAL', 'PENDING', 'COMPLETED', 'FAILED', 'CANCELLED']),
  network: z.string().optional(),
  transactionHash: z.string().optional(),
  isDemo: z.boolean(),
  createdAt: z.string().min(1),
})

export function GET() {
  return NextResponse.json({ records: listActivities() })
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  const parsed = activitySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid activity record.', issues: parsed.error.issues }, { status: 422 })
  }
  return NextResponse.json({ record: upsertActivity(parsed.data) })
}
