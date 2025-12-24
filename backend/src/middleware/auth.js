/**
 * Authentication Middleware
 * Bảo vệ các API routes yêu cầu đăng nhập
 */

const { verifyToken } = require('../utils/auth');

/**
 * Middleware xác thực JWT token
 */
function authenticate(req, res, next) {
  try {
    // Lấy token từ header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ 
        error: 'Unauthorized',
        message: 'Token không được cung cấp' 
      });
    }
    
    const token = authHeader.split(' ')[1];
    
    // Verify token
    const decoded = verifyToken(token);
    
    if (!decoded) {
      return res.status(401).json({ 
        error: 'Unauthorized',
        message: 'Token không hợp lệ hoặc đã hết hạn' 
      });
    }
    
    // Gắn thông tin user vào request
    req.user = decoded;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(401).json({ 
      error: 'Unauthorized',
      message: 'Lỗi xác thực' 
    });
  }
}

/**
 * Middleware kiểm tra quyền admin
 */
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ 
      error: 'Forbidden',
      message: 'Bạn không có quyền thực hiện thao tác này' 
    });
  }
  next();
}

/**
 * Middleware kiểm tra quyền (admin hoặc director)
 */
function requireManagerOrAdmin(req, res, next) {
  const allowedRoles = ['admin'];
  const allowedPositions = ['director', 'giam_doc', 'giám đốc'];
  
  if (!req.user) {
    return res.status(403).json({ 
      error: 'Forbidden',
      message: 'Không có quyền' 
    });
  }
  
  const userPosition = (req.user.position || '').toLowerCase();
  const isAllowed = allowedRoles.includes(req.user.role) || 
                    allowedPositions.some(p => userPosition.includes(p));
  
  if (!isAllowed) {
    return res.status(403).json({ 
      error: 'Forbidden',
      message: 'Bạn không có quyền thực hiện thao tác này' 
    });
  }
  
  next();
}

/**
 * Optional authentication - không bắt buộc nhưng nếu có token sẽ decode
 */
function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = verifyToken(token);
      if (decoded) {
        req.user = decoded;
      }
    }
    
    next();
  } catch (error) {
    next();
  }
}

module.exports = {
  authenticate,
  requireAdmin,
  requireManagerOrAdmin,
  optionalAuth,
};




