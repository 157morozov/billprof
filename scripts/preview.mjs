import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { Readable } from 'node:stream';
import worker from '../dist/server/index.js';

const migration = readFileSync(new URL('../drizzle/0000_leads.sql', import.meta.url), 'utf8');
const database = new DatabaseSync(process.env.LEADS_DB_FILE || ':memory:');
if (!database.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'leads'").get()) database.exec(migration);
const env = {
  LEADS_ACCESS_TOKEN: process.env.LEADS_ACCESS_TOKEN,
  DB: {
    prepare(sql) {
      const statement = database.prepare(sql);
      return {
        bind(...values) {
          return {
            run: () => statement.run(...values),
            all: () => ({ results: statement.all(...values) }),
          };
        },
      };
    },
  },
};

const server = createServer(async (req, res) => {
  try {
    const request = new Request('http://' + req.headers.host + req.url, {
      method: req.method,
      headers: req.headers,
      ...(!['GET', 'HEAD'].includes(req.method) && { body: Readable.toWeb(req), duplex: 'half' }),
    });
    const response = await worker.fetch(request, env);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    if (response.body) Readable.fromWeb(response.body).pipe(res);
    else res.end();
  } catch {
    res.writeHead(500).end();
  }
});
server.listen(Number(process.env.PORT || 43964), '127.0.0.1', () => {
  console.log('Local: http://127.0.0.1:' + server.address().port);
});
