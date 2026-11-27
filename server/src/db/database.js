const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');
const env = require('../config/env');
const { SCHEMA_SQL } = require('./schema');

class DatabaseManager {
  constructor() {
    this.db = null;
    this.dbPath = env.dbPath;
    this.inTransaction = false;
  }

  async init(customPath = null) {
    if (customPath) {
      this.dbPath = customPath;
    }

    const SQL = await initSqlJs();
    const isMemory = this.dbPath === ':memory:';

    if (!isMemory) {
      const dir = path.dirname(this.dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    }

    if (!isMemory && fs.existsSync(this.dbPath)) {
      const buffer = fs.readFileSync(this.dbPath);
      this.db = new SQL.Database(buffer);
    } else {
      this.db = new SQL.Database();
    }

    this.db.run(SCHEMA_SQL);
    this.persist();
    return this;
  }

  persist() {
    if (!this.db || this.dbPath === ':memory:' || this.inTransaction) {
      return;
    }
    const data = this.db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(this.dbPath, buffer);
  }

  all(sql, params = []) {
    const stmt = this.db.prepare(sql);
    try {
      stmt.bind(params);
      const rows = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject());
      }
      return rows;
    } finally {
      stmt.free();
    }
  }

  get(sql, params = []) {
    const rows = this.all(sql, params);
    return rows.length > 0 ? rows[0] : null;
  }

  run(sql, params = []) {
    const stmt = this.db.prepare(sql);
    try {
      stmt.bind(params);
      stmt.step();
    } finally {
      stmt.free();
    }
    const lastIdRow = this.get('SELECT last_insert_rowid() AS id');
    const changesRow = this.get('SELECT changes() AS changes');
    this.persist();
    return {
      lastInsertRowid: lastIdRow ? lastIdRow.id : 0,
      changes: changesRow ? changesRow.changes : 0,
    };
  }

  exec(sql) {
    this.db.run(sql);
    this.persist();
  }

  transaction(fn) {
    this.inTransaction = true;
    this.db.run('BEGIN TRANSACTION');
    try {
      const result = fn();
      this.db.run('COMMIT');
      this.inTransaction = false;
      this.persist();
      return result;
    } catch (err) {
      try {
        this.db.run('ROLLBACK');
      } catch (_rollbackErr) {
        // Ignore rollback failure when transaction already closed
      }
      this.inTransaction = false;
      throw err;
    }
  }
}

const dbManager = new DatabaseManager();

module.exports = { DatabaseManager, dbManager };
