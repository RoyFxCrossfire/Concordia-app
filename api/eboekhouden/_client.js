const BASE_URL = 'https://api.e-boekhouden.nl/v1';

export async function getEboekhoudenSession() {
  const accessToken = process.env.EBOEKHOUDEN_API_TOKEN;
  if (!accessToken) {
    throw new Error('EBOEKHOUDEN_API_TOKEN ontbreekt in de Vercel omgevingsvariabelen.');
  }
  const res = await fetch(BASE_URL + '/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json-patch+json' },
    body: JSON.stringify({ accessToken, source: 'Concordia' })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error('e-Boekhouden sessie mislukt: ' + (err.title || res.status));
  }
  const data = await res.json();
  return data.token;
}

export async function eboekhoudenFetch(path, sessionToken, options = {}) {
  return fetch(BASE_URL + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json-patch+json',
      Authorization: sessionToken,
      ...(options.headers || {})
    }
  });
}

// Best-effort split of a free-text "straat\npostcode plaats" textarea into e-Boekhouden's separate fields.
export function parseAddress(addressText) {
  const lines = (addressText || '').split('\n').map((s) => s.trim()).filter(Boolean);
  const street = lines[0] || '';
  let postalCode = '';
  let city = '';
  if (lines[1]) {
    const m = lines[1].match(/^(\d{4}\s?[A-Za-z]{2})\s+(.*)$/);
    if (m) {
      postalCode = m[1];
      city = m[2];
    } else {
      city = lines[1];
    }
  }
  return { street, postalCode, city };
}

// Verkoop-BTW-codes (voor facturen). 21% en 9% zijn de standaard e-Boekhouden-codes.
// 0% / BTW-verlegd verschilt per situatie — zet die zelf via EBOEKHOUDEN_VAT_CODE_ZERO
// (controleer de juiste waarde via GET /v1/vatcode in de API-documentatie).
export function salesVatCode(rate) {
  if (rate === 21) return process.env.EBOEKHOUDEN_VAT_CODE_HIGH || 'HOOG_VERK_21';
  if (rate === 9) return process.env.EBOEKHOUDEN_VAT_CODE_LOW || 'LAAG_VERK_9';
  const zero = process.env.EBOEKHOUDEN_VAT_CODE_ZERO;
  if (!zero) {
    throw new Error(
      'EBOEKHOUDEN_VAT_CODE_ZERO is niet ingesteld (nodig voor 0% / BTW verlegd). Check GET /v1/vatcode voor de juiste code.'
    );
  }
  return zero;
}

// Inkoop-BTW-codes (voor uitgaven/mutaties). Zelfde voorbehoud als hierboven.
export function purchaseVatCode(rate) {
  if (rate === 21) return process.env.EBOEKHOUDEN_VAT_CODE_EXPENSE_HIGH || 'HOOG_INK_21';
  if (rate === 9) return process.env.EBOEKHOUDEN_VAT_CODE_EXPENSE_LOW || 'LAAG_INK_9';
  const zero = process.env.EBOEKHOUDEN_VAT_CODE_EXPENSE_ZERO;
  if (!zero) {
    throw new Error(
      'EBOEKHOUDEN_VAT_CODE_EXPENSE_ZERO is niet ingesteld (nodig voor 0%-uitgaven). Check GET /v1/vatcode voor de juiste code.'
    );
  }
  return zero;
}

export function jsonResponse(obj, status) {
  return new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json' } });
}
