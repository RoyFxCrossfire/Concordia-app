import { getEboekhoudenSession, eboekhoudenFetch, parseAddress, salesVatCode, jsonResponse } from './_client.js';

export const config = { runtime: 'edge' };

function computeTermOfPayment(date, due) {
  try {
    const days = Math.round((new Date(due) - new Date(date)) / (1000 * 60 * 60 * 24));
    return days > 0 ? days : 14;
  } catch (e) {
    return 14;
  }
}

export default async function handler(request) {
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const templateId = process.env.EBOEKHOUDEN_TEMPLATE_ID;
  if (!templateId) {
    return jsonResponse({ error: 'EBOEKHOUDEN_TEMPLATE_ID ontbreekt in Vercel.' }, 500);
  }

  const debtorLedgerId = process.env.EBOEKHOUDEN_DEBTOR_LEDGER_ID;
  if (!debtorLedgerId) {
    return jsonResponse({ error: 'EBOEKHOUDEN_DEBTOR_LEDGER_ID ontbreekt in Vercel.' }, 500);
  }

  const body = await request.json().catch(() => ({}));
  const { invoice, relationId } = body;
  if (!invoice || !invoice.number || !invoice.items || invoice.items.length === 0) {
    return jsonResponse({ error: 'Factuurgegevens ontbreken of zijn onvolledig.' }, 400);
  }

  let session;
  try {
    session = await getEboekhoudenSession();
  } catch (e) {
    return jsonResponse({ error: e.message }, 500);
  }

  let finalRelationId = relationId || null;

  if (!finalRelationId) {
    const { street, postalCode, city } = parseAddress(invoice.toAddress);
    const relationPayload = {
      Name: invoice.toName || 'Onbekende klant',
      Address: street,
      PostalCode: postalCode,
      City: city,
      Country: 'Netherlands'
    };
    const rawVat = (invoice.toVat || '').trim();
    if (rawVat) {
      if (/^[A-Za-z]{2}\d/.test(rawVat)) {
        relationPayload.VatNumber = rawVat;
      } else if (/^\d+$/.test(rawVat)) {
        relationPayload.CompanyRegistrationNumber = rawVat;
      }
    }

    const relRes = await eboekhoudenFetch('/relation', session, {
      method: 'POST',
      body: JSON.stringify(relationPayload)
    });
    if (!relRes.ok) {
      const err = await relRes.json().catch(() => ({}));
      return jsonResponse({ error: 'Aanmaken relatie mislukt: ' + (err.title || relRes.status), details: err }, 500);
    }
    const relData = await relRes.json();
    finalRelationId = relData.id;
  }

  const revenueLedgerId = process.env.EBOEKHOUDEN_REVENUE_LEDGER_ID;
  if (!revenueLedgerId) {
    return jsonResponse({ error: 'EBOEKHOUDEN_REVENUE_LEDGER_ID ontbreekt in Vercel.' }, 500);
  }

  let items;
  try {
    items = invoice.items.map((it) => ({
      Quantity: it.qty,
      PricePerUnit: it.price,
      Description: it.desc || '(geen omschrijving)',
      VatCode: invoice.btwVerlegd ? salesVatCode(0) : salesVatCode(it.btw),
      LedgerId: parseInt(revenueLedgerId, 10)
    }));
  } catch (e) {
    return jsonResponse({ error: e.message }, 400);
  }

  const invoicePayload = {
    InvoiceNumber: invoice.number,
    RelationId: finalRelationId,
    Date: invoice.date,
    TermOfPayment: computeTermOfPayment(invoice.date, invoice.due),
    InExVat: 'EX',
    TemplateId: parseInt(templateId, 10),
    Items: items,
    Mutation: {
      Description: invoice.notes || ('Factuur ' + invoice.number),
      LedgerId: parseInt(debtorLedgerId, 10)
    }
  };
  if (invoice.notes) invoicePayload.Text = invoice.notes;

  const invRes = await eboekhoudenFetch('/invoice', session, {
    method: 'POST',
    body: JSON.stringify(invoicePayload)
  });
  if (!invRes.ok) {
    const err = await invRes.json().catch(() => ({}));
    return jsonResponse({ error: 'Aanmaken factuur mislukt: ' + (err.title || invRes.status), details: err }, 500);
  }
  const invData = await invRes.json();

  return jsonResponse({
    ok: true,
    relationId: finalRelationId,
    invoiceId: invData.id,
    invoiceNumber: invData.invoiceNumber
  });
}
