import { NextRequest, NextResponse } from 'next/server';
import { sendQuoteRequestEmail, QuoteItemPayload, QuoteRequestPayload } from '@/lib/email';
import { FormValidationError, readEmail, readText } from '@/lib/form-validation';
import { absoluteUrl } from '@/lib/seo';

const MAX_ITEMS = 200;

function readItem(value: unknown): QuoteItemPayload {
  if (!value || typeof value !== 'object') {
    throw new FormValidationError('Quote request contains an invalid item');
  }
  const item = value as Record<string, unknown>;

  const quantity = Number(item.quantity ?? 1);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100000) {
    throw new FormValidationError('Quote request contains an invalid quantity');
  }

  const productLink = readText(item.product_link ?? '', 'Product link', 0, 2000);
  const pageUrl = readText(item.page_url ?? '', 'Page link', 0, 500);

  return {
    product_code: readText(item.product_code ?? '', 'Product code', 0, 200) || undefined,
    name: readText(item.name, 'Product name', 1, 300),
    category: readText(item.category ?? '', 'Category', 0, 200),
    quantity,
    // Only real product links go into the email, never arbitrary URL schemes.
    product_link: /^https?:\/\//i.test(productLink) ? productLink : undefined,
    page_url: pageUrl.startsWith('/shop/') ? absoluteUrl(pageUrl) : undefined,
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    const record = body as Record<string, unknown>;
    const customerName = readText(record.customerName, 'Name', 2, 200);
    const email = readEmail(record.email);
    const notes = readText(record.notes ?? '', 'Notes', 0, 5000) || undefined;

    if (!Array.isArray(record.items) || record.items.length === 0) {
      return NextResponse.json({ error: 'Quote request must contain at least one item' }, { status: 400 });
    }
    if (record.items.length > MAX_ITEMS) {
      return NextResponse.json({ error: 'Quote request contains too many items' }, { status: 400 });
    }

    const quoteRequest: QuoteRequestPayload = {
      customerName,
      email,
      notes,
      items: record.items.map(readItem),
    };

    try {
      await sendQuoteRequestEmail(quoteRequest);
    } catch (emailError) {
      console.error(
        'Failed to send quote email:',
        emailError instanceof Error ? emailError.message : 'unknown'
      );
      return NextResponse.json(
        {
          error:
            'Failed to send your quote request. Please try again or email us directly at info@laferlasports.com.',
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { success: true, message: 'Quote request submitted successfully. We will email you a quote shortly.' },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof FormValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error('Error processing quote request:', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json(
      { error: 'An error occurred processing your quote request. Please try again.' },
      { status: 500 }
    );
  }
}
