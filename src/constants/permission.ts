export const PERM = {
  // ===== 工作台 =====
  DASHBOARD_VIEW: 'dashboard:view',

  // ===== 用户 =====
  USER_VIEW: 'user:view',
  USER_CREATE: 'user:create',
  USER_EDIT: 'user:edit',
  USER_DELETE: 'user:delete',
  USER_RESET_PASSWORD: 'user:reset-password',
  USER_STATUS: 'user:status',

  // ===== 药房 =====
  PHARMACY_VIEW: 'pharmacy:view',
  PHARMACY_CREATE: 'pharmacy:create',
  PHARMACY_EDIT: 'pharmacy:edit',
  PHARMACY_DELETE: 'pharmacy:delete',
  PHARMACY_STATUS: 'pharmacy:status',
  PHARMACY_CASCADE_DELETE: 'pharmacy:cascade-delete',

  // ===== 设备 =====
  DEVICE_VIEW: 'device:view',
  DEVICE_CREATE: 'device:create',
  DEVICE_EDIT: 'device:edit',
  DEVICE_DELETE: 'device:delete',
  DEVICE_ACTIVATE: 'device:activate',
  DEVICE_BIND: 'device:bind',
  DEVICE_IMPORT: 'device:import',
  DEVICE_REBOOT: 'device:reboot',
  DEVICE_LOCK: 'device:lock',
  DEVICE_UNLOCK: 'device:unlock',
  DEVICE_CALIBRATE: 'device:calibrate',
  DEVICE_LOG: 'device:log',

  // ===== 药品 =====
  DRUG_VIEW: 'drug:view',
  DRUG_CREATE: 'drug:create',
  DRUG_EDIT: 'drug:edit',
  DRUG_DELETE: 'drug:delete',
  DRUG_EXPORT: 'drug:export',
  DRUG_IMPORT: 'drug:import',
  DRUG_CASCADE_DELETE: 'drug:cascade-delete',

  // ===== 库存 =====
  STOCK_VIEW: 'stock:view',
  STOCK_IN: 'stock:in',
  STOCK_OUT: 'stock:out',
  STOCK_ADJUST: 'stock:adjust',

  // ===== 厂商 =====
  MANUFACTURER_VIEW: 'manufacturer:view',
  MANUFACTURER_CREATE: 'manufacturer:create',
  MANUFACTURER_EDIT: 'manufacturer:edit',
  MANUFACTURER_DELETE: 'manufacturer:delete',

  // ===== 角色 =====
  ROLE_VIEW: 'role:view',
  ROLE_EDIT: 'role:edit',
  ROLE_DELETE: 'role:delete',

  // ===== 报表 =====
  REPORT_VIEW: 'report:view',

  // ===== 日志 =====
  AUDIT_LOG_VIEW: 'audit-log:view',
  LOGIN_LOG_VIEW: 'login-log:view',

  // ===== API Key =====
  API_KEY_VIEW: 'api-key:view',
  API_KEY_CREATE: 'api-key:create',
  API_KEY_EDIT: 'api-key:edit',
  API_KEY_DELETE: 'api-key:delete'
} as const