import { getEboekhoudenSession, eboekhoudenFetch, purchaseVatCode, jsonResponse } from './_client.js';

export const config = { runtime: 'edge' };

export default async function handler(request) {
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const bankLedgerId = process.env.EBOEKHOUDEN_BANK_LEDGER_ID;
  const defaultExpenseLedgerId = process.env.EBOEKHOUDEN_EXPENSE_LEDGER_ID;
  if (!bankLedgerId) {
    return jsonResponse({ error: 'EBOEKHOUDEN_BANK_LEDGER_ID ontbreekt in Vercel.' }, 500);
  }

  const body = await request.json().catch(() => ({}));
  const { expense } = body;
  if (!expense || !expense.desc || !expense.amount) {
    return jsonResponse({ error: 'Uitgavegegevens ontbreken of zijn onvolledig.' }, 400);
  }

  const expenseLedgerId = expense.ledgerId || defaultExpenseLedgerId;
  if (!expenseLedgerId) {
    return jsonResponse(
      { error: 'Geen kostenrekening opgegeven en EBOEKHOUDEN_EXPENSE_LEDGER_ID ontbreekt in Vercel.' },
      500
    );
  }

  let session;
  try {
    session = await getEboekhoudenSession();
  } catch (e) {
    return jsonResponse({ error: e.message }, 500);
  }

  let vatCode;
  try {
    vatCode = purchaseVatCode(expense.btw);
  } catch (e) {
    return jsonResponse({ error: e.message }, 400);
  }

  const mutationPayload = {
    Date: expense.date || new Date().toISOString().slice(0, 10),
    LedgerId: parseInt(bankLedgerId, 10),
    Type: 6, // Money sent
    InExVat: 'EX',
    Description: expense.desc,
    Rows: [
      {
        LedgerId: parseInt(expenseLedgerId, 10),
        VatCode: vatCode,
        Amount: expense.amount,
        Description: expense.desc
      }
    ]
  };

  const res = await eboekhoudenFetch('/mutation', session, {
    method: 'POST',
    body: JSON.stringify(mutationPayload)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    return jsonResponse({ error: 'Aanmaken boeking mislukt: ' + (err.title || res.status), details: err }, 500);
  }
  const data = await res.json();
  return jsonResponse({ ok: true, mutationId: data.id });
}
