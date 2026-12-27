import {createHash} from 'node:crypto';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
export const DEFAULT_TMS = 'https://d2fx6o52qv8n2b.cloudfront.net';
export function operationKey(awb, action, payload) {
  return 'ndr-' + createHash('sha256').update(JSON.stringify([awb, action, payload])).digest('hex').slice(0, 40);
}

// Each client serializes requests so reads, retries and writes share the same rate budget.
export class TmsClient {
  constructor(key, {base = DEFAULT_TMS, fetcher = fetch, interval = 2100, sleepFn = sleep} = {}) {
    this.key = key; this.base = base.replace(/\/$/, ''); this.fetcher = fetcher;
    this.interval = interval; this.sleep = sleepFn; this.next = 0; this.queue = Promise.resolve();
  }
  request(path, {method = 'GET', body, idempotency} = {}) {
    const run = () => this.perform(path, {method, body, idempotency});
    const result = this.queue.then(run, run);
    this.queue = result.catch(() => {});
    return result;
  }
  async perform(path, {method, body, idempotency}) {
    const headers = {'Authorization': 'Bearer ' + this.key, 'Accept': 'application/json'};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (idempotency) headers['Idempotency-Key'] = idempotency;
    for (let attempt = 0; attempt < 6; attempt++) {
      const wait = this.next - Date.now();
      if (wait > 0) await this.sleep(wait);
      this.next = Date.now() + this.interval;
      let response;
      try {
        response = await this.fetcher(this.base + path, {method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(15000)});
      } catch (error) {
        if (attempt === 5) throw new Error('TMS connection failed', {cause: error});
        await this.sleep(Math.min(12000, 500 * 2 ** attempt) + Math.random() * 200);
        continue;
      }
      if (response.status === 429 || response.status >= 500) {
        if (attempt === 5) throw new Error('TMS temporarily unavailable (' + response.status + ')');
        const retry = response.headers.get('retry-after');
        const retryMs = retry ? (Number.isFinite(Number(retry)) ? Number(retry) * 1000 : Date.parse(retry) - Date.now()) : 0;
        await this.sleep(Math.max(Number.isFinite(retryMs) ? retryMs : 0, Math.min(12000, 500 * 2 ** attempt)) + Math.random() * 200);
        continue;
      }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error('TMS request rejected (' + response.status + '): ' + String(data.error || data.message || 'Invalid request').slice(0, 140));
      return data;
    }
  }
  async page(page = 1, status = 'open') {
    return this.request('/v1/ndr?' + new URLSearchParams({status, page: String(page), per_page: '50'}));
  }
  async *events(status = 'open') {
    const seen = new Set(); let page = 1;
    while (page && !seen.has(page)) {
      seen.add(page);
      const result = await this.page(page, status);
      for (const event of result.data || []) yield event;
      page = result.next_page;
    }
  }
  shipment(awb) { return this.request('/v1/shipments/' + encodeURIComponent(awb)); }
  pincode(pin) { return this.request('/v1/pincodes/' + encodeURIComponent(pin)); }
  write(awb, action, payload) {
    const route = {reattempt: 'reattempt', address_update: 'address', prepaid: 'payment-mode', rto: 'rto', opt_out: 'opt-out'}[action];
    if (!route) throw new Error('Unknown TMS action');
    return this.request('/v1/shipments/' + encodeURIComponent(awb) + '/' + route, {
      method: 'POST', body: payload, idempotency: operationKey(awb, action, payload)
    });
  }
}

export class LocalTms {
  constructor(store) { this.store = store; }
  async shipment(awb) { return this.store.get('local-shipment:' + awb) || {awb, timeline: [], status: 'NDR'}; }
  async pincode(pin) { return {pincode: pin, valid: /^\d{6}$/.test(pin), serviceable: ['560001','400001','110001','600001','500001','411001'].includes(pin)}; }
  async write(awb, action, payload) {
    const key = operationKey(awb, action, payload);
    const prior = this.store.get('local-op:' + key);
    if (prior) return prior;
    const old = await this.shipment(awb);
    const result = {...old, status: {reattempt:'REATTEMPT_SCHEDULED', address_update:'ADDRESS_UPDATED', prepaid:'PREPAID', rto:'RTO', opt_out:'OPTED_OUT'}[action],
      ...(action === 'reattempt' ? {next_attempt: payload} : {}),
      ...(action === 'address_update' ? {address: payload} : {}),
      ...(action === 'opt_out' ? {opted_out:true} : {}),
      timeline: [...(old.timeline || []), {at: new Date().toISOString(), event: action.toUpperCase(), detail: 'Pilot update'}]};
    this.store.set('local-shipment:' + awb, result); this.store.set('local-op:' + key, result);
    return result;
  }
}
