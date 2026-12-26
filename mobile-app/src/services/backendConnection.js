import Constants from 'expo-constants';
import { Platform } from 'react-native';

const defaultUrl = Platform.OS === 'android'
  ? 'http://10.0.2.2:5000/api'
  : 'http://localhost:5000/api';

function getExpoLanHost() {
  const hostUri = Constants.expoConfig?.hostUri || Constants.expoGoConfig?.debuggerHost;
  const host = hostUri?.match(/^(\d{1,3}(?:\.\d{1,3}){3})(?::\d+)?$/)?.[1];
  if (!host || Platform.OS !== 'android') return null;

  const [first, second, ...rest] = host.split('.').map(Number);
  if ([first, second, ...rest].some((octet) => octet > 255)) return null;
  const isPrivate = first === 10
    || (first === 172 && second >= 16 && second <= 31)
    || (first === 192 && second === 168);
  return isPrivate ? host : null;
}

const expoHost = getExpoLanHost();
const expoUrl = expoHost ? `http://${expoHost}:5000/api` : defaultUrl;
const configuredBackend = process.env.EXPO_PUBLIC_BACKEND_URL?.trim().replace(/\/+$/, '');
let override = configuredBackend
  ? `${configuredBackend.replace(/\/api\/?$/, '')}/api`
  : null;
let currentUrl = override || expoUrl;
let instanceId;
let pendingCheck;
let nextDiscoveryAt = 0;
let lastHealthyAt = 0;

export function setApiBaseUrl(url) {
  const normalized = typeof url === 'string' && url.trim().replace(/\/+$/, '');
  if (!normalized || normalized === override) return;
  override = normalized;
  currentUrl = normalized;
  lastHealthyAt = 0;
}

export const getApiBaseUrl = () => currentUrl;

export function invalidateBackendConnection(url) {
  if (currentUrl === url) lastHealthyAt = 0;
}

async function probe(url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const root = url.replace(/\/api\/?$/, '');
    const response = await fetch(`${root}/health`, { signal: controller.signal });
    if (!response.ok) return null;
    const data = await response.json();
    return data.status === 'UP' && data.system === 'Auto Care Intelligence API' ? data : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function findMovedBackend(excludeUrl, expectedId) {
  const prefix = expoHost.slice(0, expoHost.lastIndexOf('.'));
  const candidates = Array.from({ length: 254 }, (_, index) =>
    `http://${prefix}.${index + 1}:5000/api`).filter((url) => url !== excludeUrl);

  // Only send health checks, and only accept the backend previously seen at the Expo host.
  for (let offset = 0; offset < candidates.length; offset += 24) {
    if (override) return null;
    const batch = candidates.slice(offset, offset + 24);
    const results = await Promise.all(batch.map(async (url) => ({ url, data: await probe(url, 500) })));
    const match = results.find(({ data }) => data?.instanceId === expectedId);
    if (match) return match;
  }
  return null;
}

async function verifyBackend() {
  const url = currentUrl;
  const expectedId = override ? undefined : instanceId;
  const data = await probe(url, 1200);
  if (currentUrl !== url) return { connected: false };
  if (data && (!expectedId || expectedId === data.instanceId)) {
    if (!override && typeof data.instanceId === 'string' && data.instanceId) {
      instanceId = data.instanceId;
    }
    lastHealthyAt = Date.now();
    return { connected: true, data };
  }

  if (!override && expoHost && expectedId && Date.now() >= nextDiscoveryAt) {
    const match = await findMovedBackend(url, expectedId);
    nextDiscoveryAt = Date.now() + 5000;
    if (match && !override) {
      currentUrl = match.url;
      lastHealthyAt = Date.now();
      return { connected: true, data: match.data };
    }
  }
  lastHealthyAt = 0;
  return { connected: false };
}

export function checkBackendHealth() {
  if (!pendingCheck) {
    pendingCheck = verifyBackend().finally(() => { pendingCheck = undefined; });
  }
  return pendingCheck;
}

export async function resolveApiBaseUrl() {
  if (!expoHost || override) return currentUrl;
  if (Date.now() - lastHealthyAt < 5000) return currentUrl;
  const health = await checkBackendHealth();
  return health.connected ? currentUrl : null;
}
