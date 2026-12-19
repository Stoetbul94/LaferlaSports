import { NextRequest, NextResponse } from 'next/server';
import { sendContactEmail, ContactMessagePayload } from '@/lib/email';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readField(value: unknown, label: string, min: number, max: number): string | NextResponse {
  const text = typeof value === 'string' ? value.trim() : '';
  if (text.length < min) {
    return NextResponse.json({ error: `${label} is too short` }, { status: 400 });
  }
  if (text.length > max) {
    return NextResponse.json({ error: `${label} is too long` }, { status: 400 });
  }
  return text;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    const record = body as Record<string, unknown>;
    const name = readField(record.name, 'Name', 2, 200);
    if (name instanceof NextResponse) return name;
    const email = readField(record.email, 'Email', 3, 320);
    if (email instanceof NextResponse) return email;
    if (!EMAIL_PATTERN.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address' }, { status: 400 });
    }
    const subject = readField(record.subject, 'Subject', 5, 200);
    if (subject instanceof NextResponse) return subject;
    const message = readField(record.message, 'Message', 10, 5000);
    if (message instanceof NextResponse) return message;

    const contact: ContactMessagePayload = { name, email, subject, message };

    try {
      await sendContactEmail(contact);
    } catch (emailError) {
      console.error(
        'Failed to send contact email:',
        emailError instanceof Error ? emailError.message : 'unknown'
      );
      return NextResponse.json(
        { error: 'Failed to send your message. Please email us directly at info@laferlasports.com.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, message: 'Message sent successfully.' }, { status: 200 });
  } catch (error) {
    console.error('Error processing contact message:', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json(
      { error: 'An error occurred sending your message. Please try again.' },
      { status: 500 }
    );
  }
}
