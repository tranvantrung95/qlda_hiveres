const sql = require('mssql');
const config = require('./database');

let pool = null;

/**
 * Kết nối đến SQL Server
 */
async function connect() {
  try {
    if (pool) {
      return pool;
    }
    pool = await sql.connect(config);
    console.log('✅ Kết nối SQL Server thành công!');
    return pool;
  } catch (error) {
    console.error('❌ Lỗi kết nối SQL Server:', error.message);
    throw error;
  }
}

/**
 * Đóng kết nối
 */
async function close() {
  try {
    if (pool) {
      await pool.close();
      pool = null;
      console.log('🔌 Đã đóng kết nối SQL Server');
    }
  } catch (error) {
    console.error('❌ Lỗi đóng kết nối:', error.message);
  }
}

/**
 * Lấy pool hiện tại
 */
function getPool() {
  return pool;
}

/**
 * Thực thi query
 */
async function query(queryString, params = {}) {
  try {
    const pool = await connect();
    const request = pool.request();
    
    // Thêm parameters
    Object.keys(params).forEach(key => {
      request.input(key, params[key]);
    });
    
    const result = await request.query(queryString);
    return result;
  } catch (error) {
    console.error('❌ Lỗi thực thi query:', error.message);
    throw error;
  }
}

module.exports = {
  connect,
  close,
  getPool,
  query,
  sql,
};





