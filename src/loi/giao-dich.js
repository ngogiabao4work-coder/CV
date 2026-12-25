/** Chạy fn trong một giao dịch: lỗi thì trả lại nguyên trạng. */
export function giaoDich(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const r = fn();
    db.exec('COMMIT');
    return r;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}
