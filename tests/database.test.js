/* Tests the SQL files against a throwaway Postgres that runs in memory (PGlite).
   Nothing here connects to Supabase, so the live database is never touched. */

'use strict';

const { test, before, after, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { PGlite } = require('@electric-sql/pglite');

const sql = (name) => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');

let ready; // a database with our SQL already run; each test gets its own copy
let db;

before(async () => {
  ready = new PGlite();
  // Supabase has these roles, and gives them rights on new tables, before any of our SQL runs
  await ready.exec(`
    create role anon; create role authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;`);
  for (const file of ['schema.sql', 'policies.sql', 'limits.sql']) await ready.exec(sql(file));
});
after(() => ready.close());
beforeEach(async () => { db = await ready.clone(); });
afterEach(() => db.close());

/** Runs a query the way a website visitor would: as anon, with request headers. */
function asVisitor(query, { ip = '1.1.1.1', headers = { 'x-forwarded-for': ip } } = {}) {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.headers', $1, true)`, [JSON.stringify(headers)]);
    await tx.exec('set local role anon');
    return tx.query(query);
  });
}

const insert = ({ lat = 23.037, lng = 72.56, rent = 20000, bedrooms = 2 } = {}) =>
  `insert into public.pins (lat, lng, rent, bedrooms) values (${lat}, ${lng}, ${rent}, ${bedrooms})`;
const countPins = async () => Number((await db.query('select count(*) n from public.pins')).rows[0].n);

test('visitors can add and read pins', async () => {
  await asVisitor(insert());
  const { rows } = await asVisitor('select rent, bedrooms from public.pins');
  assert.deepEqual(rows, [{ rent: 20000, bedrooms: 2 }]);
});

test('visitors cannot edit, delete or empty the pins', async () => {
  await asVisitor(insert());
  for (const query of ['update public.pins set rent = 1000', 'delete from public.pins', 'truncate public.pins']) {
    await assert.rejects(asVisitor(query), /permission denied/, query);
  }
  assert.equal(await countPins(), 1);
});

test('visitors cannot read the salt or the submission log', async () => {
  for (const table of ['private.settings', 'private.pin_submissions']) {
    await assert.rejects(asVisitor(`select * from ${table}`), /permission denied/, table);
  }
});

test('rent, bedrooms and position are checked', async () => {
  const bad = [{ rent: 999 }, { rent: 1000001 }, { bedrooms: -1 }, { bedrooms: 7 }, { lat: 91 }, { lng: -181 }];
  for (const pin of bad) {
    await assert.rejects(db.query(insert(pin)), /check constraint/, JSON.stringify(pin));
  }
  for (const pin of [{ rent: 1000 }, { rent: 1000000 }, { bedrooms: 0 }, { bedrooms: 6 }]) await db.query(insert(pin));
  assert.equal(await countPins(), 4);
});

test('positions are stored to 3 decimal places, whatever is sent', async () => {
  await asVisitor(insert({ lat: 23.0371234, lng: 72.5609876 }));
  const { rows } = await db.query('select lat::text, lng::text from public.pins');
  assert.deepEqual(rows, [{ lat: '23.037', lng: '72.561' }]);
});

test('a visitor gets 3 pins an hour, and others are not affected', async () => {
  for (let i = 0; i < 3; i++) await asVisitor(insert());
  await assert.rejects(asVisitor(insert()), /Too many pins/);
  await asVisitor(insert(), { ip: '2.2.2.2' });
  assert.equal(await countPins(), 4);

  await db.query(`update private.pin_submissions set created_at = now() - interval '61 minutes'`);
  await asVisitor(insert());
  assert.equal(await countPins(), 5);
});

test('several pins in one request still count one by one', async () => {
  const four = `insert into public.pins (lat, lng, rent, bedrooms)
    select 23.037, 72.56, 20000, 2 from generate_series(1, 4)`;
  await assert.rejects(asVisitor(four), /Too many pins/);
  assert.equal(await countPins(), 0);
});

test('visitors without an address share one limit', async () => {
  for (let i = 0; i < 3; i++) await asVisitor(insert(), { headers: {} });
  await assert.rejects(asVisitor(insert(), { headers: {} }), /Too many pins/);
});

test('only a hash of the address is kept, and it is removed after a day', async () => {
  await asVisitor(insert(), { ip: '1.2.3.4' });
  const { rows } = await db.query('select * from private.pin_submissions');
  assert.match(rows[0].ip_hash, /^[0-9a-f]{64}$/);

  await db.query(`update private.pin_submissions set created_at = now() - interval '25 hours'`);
  await asVisitor(insert(), { ip: '5.6.7.8' });
  const after = await db.query('select ip_hash from private.pin_submissions');
  assert.equal(after.rows.length, 1);
  assert.notEqual(after.rows[0].ip_hash, rows[0].ip_hash);
});

test('limits.sql is safe to run again, and keeps the salt', async () => {
  const salt = async () => (await db.query('select value from private.settings')).rows;
  const before = await salt();
  await db.exec(sql('limits.sql'));
  assert.deepEqual(await salt(), before);
});

test('seed.sql is not rate limited', async () => {
  await db.exec(sql('seed.sql'));
  assert.equal(await countPins(), 10);
});

test('rent-range.sql updates an older database', async () => {
  await db.exec(`alter table public.pins drop constraint pins_rent_check,
    add constraint pins_rent_check check (rent > 0)`);
  await db.query(insert({ rent: 1 }));
  await assert.rejects(db.exec(sql('rent-range.sql')), /violated by some row/);
  await db.query('delete from public.pins');
  await db.exec(sql('rent-range.sql'));
  await assert.rejects(db.query(insert({ rent: 999 })), /check constraint/);
});
