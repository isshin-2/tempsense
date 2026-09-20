import { io } from 'socket.io-client';

// Use environment variable if provided (for development), otherwise default to relative path
const API_BASE = (import.meta.env.VITE_API_URL || '') + '/api';
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || window.location.origin;

// ===== Auth =====
export function getToken() {
  return localStorage.getItem('tempsense_token');
}

export function getUser() {
  const u = localStorage.getItem('tempsense_user');
  return u ? JSON.parse(u) : null;
}

function authHeaders() {
  const token = getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export async function login(email, password) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  
  let data;
  try {
    const text = await res.text();
    data = text ? JSON.parse(text) : {};
  } catch (err) {
    if (!res.ok) {
      throw new Error(`Server connection error (Status ${res.status}). Please verify the backend is running.`);
    }
    throw new Error('Invalid response from server. Please try again.');
  }

  if (!res.ok) throw new Error(data.error || 'Login failed');
  localStorage.setItem('tempsense_token', data.token);
  localStorage.setItem('tempsense_user', JSON.stringify(data.user));
  return data;
}

export function logout() {
  localStorage.removeItem('tempsense_token');
  localStorage.removeItem('tempsense_user');
}

// ===== Sites =====
export async function fetchSites() {
  const res = await fetch(`${API_BASE}/sites`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to fetch sites');
  return res.json();
}

export async function createSite(data) {
  const res = await fetch(`${API_BASE}/sites`, {
    method: 'POST', headers: authHeaders(), body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to create site');
  return res.json();
}

export async function updateSite(id, data) {
  const res = await fetch(`${API_BASE}/sites/${id}`, {
    method: 'PUT', headers: authHeaders(), body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update site');
  return res.json();
}

export async function deleteSite(id) {
  const res = await fetch(`${API_BASE}/sites/${id}`, {
    method: 'DELETE', headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to delete site');
  return res.json();
}

// ===== Rooms =====
export async function fetchRooms(siteId) {
  const url = siteId ? `${API_BASE}/rooms?siteId=${siteId}` : `${API_BASE}/rooms`;
  const res = await fetch(url, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to fetch rooms');
  return res.json();
}

export async function createRoom(data) {
  const res = await fetch(`${API_BASE}/rooms`, {
    method: 'POST', headers: authHeaders(), body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to create room');
  return res.json();
}

export async function deleteRoom(id) {
  const res = await fetch(`${API_BASE}/rooms/${id}`, {
    method: 'DELETE', headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to delete room');
  return res.json();
}

export async function updateRoom(id, data) {
  const res = await fetch(`${API_BASE}/rooms/${id}`, {
    method: 'PUT', headers: authHeaders(), body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update room');
  return res.json();
}

// ===== Nodes =====
export async function fetchNodes(roomId, siteId) {
  let url = `${API_BASE}/nodes?`;
  if (roomId) url += `roomId=${roomId}&`;
  if (siteId) url += `siteId=${siteId}&`;
  const res = await fetch(url, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to fetch nodes');
  return res.json();
}

export async function createNode(data) {
  const res = await fetch(`${API_BASE}/nodes`, {
    method: 'POST', headers: authHeaders(), body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to create node');
  }
  return res.json();
}

export async function updateNode(id, data) {
  const res = await fetch(`${API_BASE}/nodes/${id}`, {
    method: 'PUT', headers: authHeaders(), body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update node');
  return res.json();
}

export async function deleteNode(id) {
  const res = await fetch(`${API_BASE}/nodes/${id}`, {
    method: 'DELETE', headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to delete node');
  return res.json();
}

// ===== Data =====
export async function fetchLatest() {
  const res = await fetch(`${API_BASE}/data/latest`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to fetch latest data');
  return res.json();
}

export async function fetchHistory(params) {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${API_BASE}/data/history?${qs}`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to fetch history');
  return res.json();
}

export async function fetchAlerts(params) {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${API_BASE}/data/alerts?${qs}`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to fetch alerts');
  return res.json();
}

export async function exportCSV(params) {
  const qs = new URLSearchParams(params).toString();
  try {
    const res = await fetch(`${API_BASE}/data/export/csv?${qs}`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Export failed');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tempsense_report_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  } catch (err) {
    alert('CSV export failed: ' + err.message);
  }
}

export async function exportPDF(params) {
  const qs = new URLSearchParams(params).toString();
  try {
    const res = await fetch(`${API_BASE}/data/export/pdf?${qs}`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Export failed');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tempsense_report_${new Date().toISOString().split('T')[0]}.pdf`;
    a.click();
    window.URL.revokeObjectURL(url);
  } catch (err) {
    alert('PDF export failed: ' + err.message);
  }
}

// ===== Settings & SMTP =====
export async function fetchSMTP() {
  const res = await fetch(`${API_BASE}/settings/smtp`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to fetch SMTP settings');
  return res.json();
}

export async function updateSMTP(data) {
  const res = await fetch(`${API_BASE}/settings/smtp`, {
    method: 'POST', headers: authHeaders(), body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update SMTP settings');
  return res.json();
}

export async function testSMTP() {
  const res = await fetch(`${API_BASE}/settings/smtp/test`, { headers: authHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'SMTP test failed');
  return data;
}

// ===== WhatsApp Settings =====
export async function fetchWhatsAppSettings() {
  const res = await fetch(`${API_BASE}/settings/whatsapp`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to fetch WhatsApp settings');
  return res.json();
}

export async function updateWhatsAppSettings(data) {
  const res = await fetch(`${API_BASE}/settings/whatsapp`, {
    method: 'POST', headers: authHeaders(), body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Failed to update WhatsApp settings');
  return json;
}

export async function testWhatsAppMessage(data) {
  const res = await fetch(`${API_BASE}/settings/whatsapp/test`, {
    method: 'POST', headers: authHeaders(), body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'WhatsApp test failed');
  return json;
}

// ===== Scheduled Reports =====
export async function fetchSchedules() {
  const res = await fetch(`${API_BASE}/settings/reports`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to fetch schedules');
  return res.json();
}

export async function createSchedule(data) {
  const res = await fetch(`${API_BASE}/settings/reports`, {
    method: 'POST', headers: authHeaders(), body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to create schedule');
  return res.json();
}

export async function updateSchedule(id, data) {
  const res = await fetch(`${API_BASE}/settings/reports/${id}`, {
    method: 'PUT', headers: authHeaders(), body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update schedule');
  return res.json();
}

export async function deleteSchedule(id) {
  const res = await fetch(`${API_BASE}/settings/reports/${id}`, {
    method: 'DELETE', headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to delete schedule');
  return res.json();
}

export async function testSchedule(id) {
  const res = await fetch(`${API_BASE}/settings/reports/${id}/test`, {
    method: 'POST', headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to send test report');
  return data;
}

// ===== User Management =====
export async function fetchUsers() {
  const res = await fetch(`${API_BASE}/auth/users`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to fetch users');
  return res.json();
}

export async function registerUser(data) {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST', headers: authHeaders(), body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Failed to register user');
  return json;
}

export async function validateInvite(token) {
  const res = await fetch(`${API_BASE}/auth/invite/validate?token=${token}`);
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Invalid or expired invitation link');
  return json;
}

export async function acceptInvite(token, password) {
  const res = await fetch(`${API_BASE}/auth/invite/accept`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, password }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Failed to accept invitation');
  return json;
}

export async function updateUserRole(id, role) {
  const res = await fetch(`${API_BASE}/auth/users/${id}/role`, {
    method: 'PUT', headers: authHeaders(), body: JSON.stringify({ role }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Failed to update role');
  return json;
}

export async function deleteUser(id) {
  const res = await fetch(`${API_BASE}/auth/users/${id}`, {
    method: 'DELETE', headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to delete user');
  return res.json();
}

export async function setupProfile(data) {
  const res = await fetch(`${API_BASE}/auth/setup-profile`, {
    method: 'POST', headers: authHeaders(), body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Profile setup failed');
  return json;
}

export async function updateUser(id, data) {
  const res = await fetch(`${API_BASE}/auth/users/${id}`, {
    method: 'PUT', headers: authHeaders(), body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Failed to update user');
  return json;
}

export async function fetchCompanyName() {
  const res = await fetch(`${API_BASE}/auth/company`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to fetch company name');
  return res.json();
}

export async function updateCompanyName(companyName) {
  const res = await fetch(`${API_BASE}/auth/company`, {
    method: 'PUT', headers: authHeaders(), body: JSON.stringify({ companyName }),
  });
  if (!res.ok) throw new Error('Failed to update company name');
  return res.json();
}

// ===== Server Lock Status =====
export async function fetchServerStatus() {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`${API_BASE}/auth/status`, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (!res.ok) throw new Error('Failed to fetch server status');
    return res.json();
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

export async function unlockServer(decryptionKey) {
  const res = await fetch(`${API_BASE}/auth/unlock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ decryptionKey }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Failed to unlock server');
  return json;
}

// ===== WebSocket =====
let socket = null;

export function connectSocket(onSensorData) {
  if (socket) socket.disconnect();
  // In production (Docker), SOCKET_URL will be the origin (port 80).
  // In development (Vite), SOCKET_URL will default to origin (port 5173),
  // so we need Vite to proxy it or specify the backend URL.
  socket = io(SOCKET_URL, {
    path: '/socket.io',
  });
  socket.on('sensorData', onSensorData);
  socket.on('connect', () => console.log('[WS] Connected'));
  socket.on('disconnect', () => console.log('[WS] Disconnected'));
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

// ===== Updates & Diagnostics =====
export async function fetchCachedUpdateStatus() {
  const res = await fetch(`${API_BASE}/settings/update/status`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to fetch update status');
  return res.json();
}

export async function fetchUpdateStatus() {
  const res = await fetch(`${API_BASE}/settings/update`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to fetch update status');
  return res.json();
}

export async function checkUpdates() {
  const res = await fetch(`${API_BASE}/settings/update/check`, { method: 'POST', headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to run update check');
  return res.json();
}

export async function installUpdate() {
  const res = await fetch(`${API_BASE}/settings/update/install`, { method: 'POST', headers: authHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to trigger update installation');
  return data;
}

export async function saveUpdateConfig(enabled, interval, dataRetentionDays) {
  const res = await fetch(`${API_BASE}/settings/update/config`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ auto_update_enabled: enabled, auto_update_interval: interval, data_retention_days: dataRetentionDays }),
  });
  if (!res.ok) throw new Error('Failed to save update configuration');
  return res.json();
}

export async function runSystemDiagnostics() {
  const res = await fetch(`${API_BASE}/settings/diagnose`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Diagnostics suite failed to run');
  return res.json();
}

export async function fetchPublicCompanyName() {
  const res = await fetch(`${API_BASE}/auth/company/public`);
  if (!res.ok) throw new Error('Failed to fetch public company name');
  return res.json();
}

export async function restoreDatabase(backupData) {
  const res = await fetch(`${API_BASE}/settings/restore`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(backupData),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Failed to restore database');
  return json;
}

export async function fetchGDriveSettings() {
  const res = await fetch(`${API_BASE}/settings/gdrive`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to fetch Google Drive settings');
  return res.json();
}

export async function saveGDriveSettings(data) {
  const res = await fetch(`${API_BASE}/settings/gdrive`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to save Google Drive settings');
  return res.json();
}

export async function getGDriveAuthUrl(redirectUri) {
  const res = await fetch(`${API_BASE}/settings/gdrive/auth-url`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ redirectUri }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Failed to get auth URL');
  return json;
}

export async function exchangeGDriveCode(code, redirectUri) {
  const res = await fetch(`${API_BASE}/settings/gdrive/exchange`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ code, redirectUri }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Failed to connect Google account');
  return json;
}

export async function syncGDriveNow() {
  const res = await fetch(`${API_BASE}/settings/gdrive/sync`, { method: 'POST', headers: authHeaders() });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Backup synchronization failed');
  return json;
}

export async function disconnectGDrive() {
  const res = await fetch(`${API_BASE}/settings/gdrive/disconnect`, { method: 'POST', headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to disconnect Google account');
  return res.json();
}


