import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
export class Store {
  constructor(path = ':memory:') {
    if (path !== ':memory:') mkdirSync(dirname(path), {recursive:true});
    this.db = new DatabaseSync(path);
    this.db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL); CREATE TABLE IF NOT EXISTS shipments (awb TEXT PRIMARY KEY, value TEXT NOT NULL);');
  }
  get(key) { const r=this.db.prepare('SELECT value FROM kv WHERE key=?').get(key); return r ? JSON.parse(r.value) : null; }
  set(key, value) { this.db.prepare('INSERT INTO kv VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key,JSON.stringify(value)); }
  shipment(awb) { const r=this.db.prepare('SELECT value FROM shipments WHERE awb=?').get(awb); return r ? JSON.parse(r.value) : null; }
  save(s) { this.db.prepare('INSERT INTO shipments VALUES (?,?) ON CONFLICT(awb) DO UPDATE SET value=excluded.value').run(s.awb,JSON.stringify(s)); return s; }
  list() { return this.db.prepare('SELECT value FROM shipments').all().map(r=>JSON.parse(r.value)); }
  close() { this.db.close(); }
}
