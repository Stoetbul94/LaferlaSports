import { NextRequest, NextResponse } from 'next/server';
import { sendContactEmail, ContactMessagePayload } from '@/lib/email';
import { FormValidationError, readEmail, readText } from '@/lib/form-validation';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    const record = body as Record<string, unknown>;
    const contact: ContactMessagePayload = {
      name: readText(record.name, 'Name', 2, 200),
      email: readEmail(record.email),
      subject: readText(record.subject, 'Subject', 5, 200),
      message: readText(record.message, 'Message', 10, 5000),
    };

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
    if (error instanceof FormValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error('Error processing contact message:', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json(
      { error: 'An error occurred sending your message. Please try again.' },
      { status: 500 }
    );
  }
}
