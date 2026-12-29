/**
 * axios 实例与请求 / 响应拦截器（全站 HTTP 唯一出口）。
 * 模块职责：统一 baseURL 与超时、驱动顶部进度条、注入会话标记与时区请求头、
 * 解包统一响应体，并集中处理 401 无感刷新、403 跳转与错误提示；
 * 对业务层只暴露 get / post / put / del。
 *
 * 进度条说明：NProgress 挂在本文件（由请求驱动），**不再**挂在路由守卫上。
 * 计数方式为「进行中请求数」，归零才 `done()`，以正确处理并发请求。
 */
import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import NProgress from 'nprogress';
import type { Router } from 'vue-router';
import { ElMessage } from '@/utils/element';
import type { ApiResponse, RefreshResult } from '@/types/api';
import { getSessionKey, clearSession, SESSION_HEADER } from '@/utils/auth';
import { storage } from '@/utils/storage';

/** 业务成功码 */
const SUCCESS_CODE = 200;
/** 业务未认证码 */
const UNAUTHORIZED_CODE = 401;
/** 业务无权限码 */
const FORBIDDEN_CODE = 403;
// 顶部进度条参数：关闭右上角转圈；trickle 略调快，让长请求看起来更「在动」
NProgress.configure({ showSpinner: false, trickleSpeed: 120 });

/** 带重试标记的请求配置 */
interface RetryableConfig extends InternalAxiosRequestConfig {
  /** 是否已重试过（避免无限循环） */
  _retry?: boolean;
  /** 资料和菜单遇到短暂繁忙或断网时，允许一次独立于凭据刷新的只读重试。 */
  _retriedRead?: boolean;
  /**
   * 是否已计入顶部进度条的请求数。
   * 响应阶段据此判断要不要回减——静默请求不计数，若照样回减会把计数减成负数
   * 并提前 `done()`。
   */
  _progressCounted?: boolean;
  /**
   * 静默请求：拦截器**不弹**通用错误提示、**不驱动**顶部进度条，
   * 交互反馈完全交由调用方自行呈现。
   * 适用于「调用方自带加载 / 失败状态」或「失败后会自动重试」的请求，
   * 否则瞬时故障会连续弹出多条提示、进度条也会反复闪动。
   */
  silent?: boolean;
}

/** 对外暴露的请求配置（在 axios 配置上追加项目自定义开关）。 */
export interface RequestConfig extends AxiosRequestConfig {
  /** 静默请求（语义同 {@link RetryableConfig.silent}） */
  silent?: boolean;
}

/**
 * 按请求配置决定是否弹出错误提示。
 * @param config 请求配置
 * @param message 提示文案
 */
function notifyError(config: RequestConfig | undefined, message: string): void {
  if (!config?.silent) {
    ElMessage.error(message);
  }
}

/**
 * 取出错误响应里的业务载荷。
 *
 * 普通 JSON 请求直接返回 `response.data`；但导出 CSV / 下载附件这类请求的 `responseType` 是
 * `blob`，此时后端返回的错误体也是一个 Blob，`data.code` 恒为 undefined ——
 * 若不还原，像「导出条数超上限」这种带具体指引的 400 会被显示成笼统的"请求失败（400）"。
 *
 * 只在必要时（Blob 且 content-type 为 JSON）异步读文本并解析，其他情况零开销。
 */
async function resolveErrorPayload(response: AxiosResponse<ApiResponse> | undefined): Promise<ApiResponse | undefined> {
  const data: unknown = response?.data;
  if (!data) {
    return undefined;
  }
  if (!(data instanceof Blob)) {
    return data as ApiResponse;
  }
  if (!data.type.includes('json')) {
    return undefined;
  }
  try {
    return JSON.parse(await data.text()) as ApiResponse;
  } catch {
    return undefined;
  }
}

/* --------------------------- 顶部进度条（由请求驱动） --------------------------- */

/**
 * 进行中的请求数。
 *
 * 进度条由**请求**驱动（不再挂在路由守卫上）。并发请求必须计数：否则首个请求完成
 * 就会调用 `done()`，导致仍有请求在途时进度条提前消失。
 */
let pendingRequestCount = 0;

/** 发起请求：计数由 0 → 1 时启动进度条 */
function startProgress(): void {
  pendingRequestCount += 1;
  if (pendingRequestCount === 1) {
    NProgress.start();
  }
}

/** 请求结束（无论成功或失败）：计数归零时结束进度条 */
function finishProgress(): void {
  pendingRequestCount = Math.max(0, pendingRequestCount - 1);
  if (pendingRequestCount === 0) {
    NProgress.done();
  }
}

/**
 * 若该请求计入过进度条，则回减计数；未计入的（静默请求）直接忽略。
 * 回减后立即清标记，避免同一请求被重复回减。
 * @param config 请求配置
 */
function finishCountedProgress(config: RetryableConfig | undefined): void {
  if (config?._progressCounted) {
    config._progressCounted = false;
    finishProgress();
  }
}

/* --------------------------- 路由导航注入（避免循环依赖） --------------------------- */

/**
 * vue-router 实例引用。
 *
 * 说明：`request.ts` 处于依赖链底层（router → guard → store → api/auth → api/request），
 * 若在此处直接 `import router from '@/router'` 会形成循环依赖。因此改为「注入式」：
 * 由 `main.ts` 在创建路由实例后调用 {@link setRequestRouter} 注入，`request.ts` 仅在
 * 拦截器触发时（运行时）读取该引用，此时实例必已就绪。
 *
 * 这里使用 `import type`（编译期擦除），不会在运行时引入 `vue-router`，不构成循环依赖。
 */
let routerInstance: Router | null = null;

/**
 * 注入应用的 vue-router 实例（由 main.ts 调用）。
 * @param router 路由实例
 */
export function setRequestRouter(router: Router): void {
  routerInstance = router;
}

/**
 * 执行路由内跳转；未注入 router 时回退为整页跳转（仅在应用初始化极早期可能发生）。
 * @param fullPath 目标完整路径（含查询串）
 */
function redirectTo(fullPath: string): void {
  if (routerInstance) {
    void routerInstance.push(fullPath);
    return;
  }
  // 兜底：router 尚未注入（正常运行时不会走到这里），退化为整页跳转以保证不丢失导航
  window.location.assign(fullPath);
}

/** 当前是否已处于无权限页（用于避免重复跳转）。 */
function isOnForbiddenPage(): boolean {
  if (routerInstance) {
    return routerInstance.currentRoute.value.path === '/403';
  }
  return window.location.pathname.startsWith('/403');
}

/** 当前完整路径（含查询串），优先取路由状态，回退到浏览器地址。 */
function currentFullPath(): string {
  if (routerInstance) {
    return routerInstance.currentRoute.value.fullPath;
  }
  const { pathname, search } = window.location;
  return `${pathname}${search}`;
}

/** 请求实例 */
const service: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15000,
  withCredentials: true,
});

/* --------------------------- 无感刷新状态机 --------------------------- */

const LOGIN_ENDPOINTS = new Set(['/auth/login', '/auth/mfa/verify', '/sso/redeem']);
let pendingRefresh: { key: string; promise: Promise<boolean> } | undefined;

/**
 * 刷新失败后的统一处理：清空会话标记与本地状态，跳转登录页。
 * 采用「路由内跳转」（router 由 main.ts 注入），避免整页刷新；
 * 通过注入而非直接 import，同样规避 request → router 的循环依赖。
 */
function handleAuthFailure(): void {
  clearSession();
  // 按前缀清理：列显隐 + 标签页等 ly_admin_ 前缀的本地状态。
  // 主题（ly_admin_theme）在 storage 的默认保留清单里：用户级偏好跟着账号走，登出不该重置。
  storage.clearByPrefix();
  const fullPath = currentFullPath();
  if (!fullPath.startsWith('/login')) {
    ElMessage.error('登录状态已失效，请重新登录');
    redirectTo(`/login?redirect=${encodeURIComponent(fullPath)}`);
  }
}

// 同一会话的并发 401 共享一次刷新。只有原会话仍有效时才能重试业务请求。
function refreshSession(key: string): Promise<boolean> {
  if (pendingRefresh?.key === key) return pendingRefresh.promise;
  const promise = axios
    .post<ApiResponse<RefreshResult>>(
      String(service.defaults.baseURL) + '/auth/refresh',
      {},
      {
        headers: { [SESSION_HEADER]: key },
        withCredentials: true,
        timeout: 15000,
      },
    )
    .then(({ data }) => {
      if (data.code !== SUCCESS_CODE || data.data?.sessionKey !== key || getSessionKey() !== key) return false;
      window.dispatchEvent(new Event('sse-token-changed'));
      return true;
    })
    .catch((error: AxiosError) => {
      if (error.response?.status === 401 || error.response?.status === 403) return false;
      // 临时断网或登录服务不可用时保留现有会话，避免将故障误报为凭据失效。
      notifyError(undefined, '登录服务暂时不可用，请稍后重试');
      throw error;
    })
    .finally(() => {
      if (pendingRefresh?.promise === promise) pendingRefresh = undefined;
    });
  pendingRefresh = { key, promise };
  return promise;
}

// 请求拦截：附加会话标记、处理 Content-Type、启动进度条
service.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const key = getSessionKey();
    if (LOGIN_ENDPOINTS.has(config.url ?? '')) config.headers.set(SESSION_HEADER, 'start');
    else if (key) config.headers.set(SESSION_HEADER, key);
    // 告知后端当前用户时区偏移（CSV 导出等由后端按用户时区格式化时间）
    config.headers.set('X-Timezone-Offset', String(new Date().getTimezoneOffset()));
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      // 交由浏览器自动携带 multipart boundary
      config.headers.delete('Content-Type');
    } else if (config.data !== undefined && !config.headers.has('Content-Type')) {
      config.headers.set('Content-Type', 'application/json');
    }
    // 进度计数放在最后：若上方任一步骤抛错，请求会在响应拦截器之前短路，
    // 届时无人回减计数，进度条将永久卡住。放在 return 前可把该窗口缩到最小。
    // 静默请求不计入（如登录页验证码：自带加载状态且会自动重试，计入会随重试反复闪动）
    const retryable = config as RetryableConfig;
    if (!retryable.silent) {
      retryable._progressCounted = true;
      startProgress();
    }
    return config;
  },
  (error: AxiosError) => Promise.reject(error),
);

/** 只重试首次初始化依赖的两种 GET，拒绝重放写操作或跨登录态重试。 */
function retryDelay(error: AxiosError, config?: RetryableConfig): number | null {
  if (
    !config ||
    config._retriedRead ||
    config.method !== 'get' ||
    !['/auth/profile', '/auth/menus'].includes(config.url ?? '')
  )
    return null;
  if (config.signal?.aborted || !getSessionKey() || config.headers.get(SESSION_HEADER) !== getSessionKey()) return null;
  const jitter = Math.floor(Math.random() * 200);
  if (!error.response && ['ERR_NETWORK', 'ECONNABORTED', 'ETIMEDOUT'].includes(error.code ?? '')) return 500 + jitter;
  if (error.response?.status !== 503) return null;
  const seconds = Number(error.response.headers['retry-after']);
  return seconds >= 0 && seconds <= 2 ? Math.max(300, seconds * 1000) + jitter : null;
}

/** 路由初始化遇到暂时性故障时保留会话标记，凭据失效仍由 401 流程处理。 */
export function temporaryLoadFailure(error: unknown): boolean {
  return (
    axios.isAxiosError(error) && (!error.response || error.response.status === 429 || error.response.status >= 500)
  );
}

// 响应拦截：统一解包 + 401 无感刷新 + 403 跳转
service.interceptors.response.use(
  (response: AxiosResponse<ApiResponse>) => {
    // 请求已返回，先归还它占用的进度（与业务码无关）
    finishCountedProgress(response.config as RetryableConfig | undefined);
    // Range 需要状态码和 Content-Range 来校验分段，普通附件仍只返回 Blob。
    if (response.config.responseType === 'blob' && response.config.headers.has('Range')) return response;
    const res = response.data;
    // 非标准响应（如文件流）直接返回
    if (res === null || res === undefined || typeof res.code === 'undefined') {
      return response.data as unknown as AxiosResponse;
    }
    if (res.code === SUCCESS_CODE) {
      return res.data as unknown as AxiosResponse;
    }
    if (res.code === UNAUTHORIZED_CODE) {
      handleAuthFailure();
      return Promise.reject(new Error(res.message || '登录状态已失效'));
    }
    if (res.code === FORBIDDEN_CODE) {
      notifyError(response.config as RequestConfig, res.message || '无访问权限');
      if (!isOnForbiddenPage()) {
        redirectTo('/403');
      }
      return Promise.reject(new Error(res.message || '无访问权限'));
    }
    notifyError(response.config as RequestConfig, res.message || '请求失败');
    return Promise.reject(new Error(res.message || '请求失败'));
  },
  async (error: AxiosError<ApiResponse>) => {
    const { response, config } = error;
    const originalConfig = config as RetryableConfig | undefined;

    // 请求已失败返回，先归还它占用的进度（401 重放会在请求拦截器里重新计入）
    finishCountedProgress(originalConfig);

    if (axios.isCancel(error)) return Promise.reject(error);
    const delay = retryDelay(error, originalConfig);
    if (originalConfig && delay !== null) {
      originalConfig._retriedRead = true;
      await new Promise<void>((resolve) => setTimeout(resolve, delay));
      if (originalConfig.signal?.aborted || originalConfig.headers.get(SESSION_HEADER) !== getSessionKey())
        return Promise.reject(error);
      return service(originalConfig);
    }

    // 无响应（网络异常 / 超时）：浏览器到不了服务端，没有响应头可读，只能报网络错误
    if (!response) {
      notifyError(originalConfig, error.message || '网络异常，请稍后重试');
      return Promise.reject(error);
    }

    const status = response.status;
    // 文件流请求（导出 CSV / 下载）的错误响应体是 Blob：直接读 data.code 拿到的是 undefined，
    // 会把「导出条数超上限」这类业务错误显示成笼统的失败提示。这里按需把 JSON Blob 解析回对象。
    const errorPayload = await resolveErrorPayload(response);
    const businessCode = errorPayload?.code;

    // 403：跳转无权限页
    if (status === FORBIDDEN_CODE || businessCode === FORBIDDEN_CODE) {
      notifyError(originalConfig, errorPayload?.message || '无访问权限');
      if (!isOnForbiddenPage()) {
        redirectTo('/403');
      }
      return Promise.reject(error);
    }

    // 401：无感刷新
    if (status === UNAUTHORIZED_CODE || businessCode === UNAUTHORIZED_CODE) {
      // 登录、二次验证及 SSO 换票失败应交给登录页面，不重放登录请求。
      if (!originalConfig || LOGIN_ENDPOINTS.has(originalConfig.url ?? '')) {
        notifyError(originalConfig, errorPayload?.message || '登录失败');
        return Promise.reject(error);
      }
      const key = originalConfig.headers.get(SESSION_HEADER);
      if (typeof key !== 'string' || !key || key !== getSessionKey()) return Promise.reject(error);
      if (!originalConfig._retry && (await refreshSession(key)) && key === getSessionKey()) {
        originalConfig._retry = true;
        return service(originalConfig);
      }
      if (key === getSessionKey()) handleAuthFailure();
      return Promise.reject(error);
    }

    // 5xx / 其他服务端错误：提示附上排查号（后端 `X-Request-Id`，见 trace-id 中间件）。
    // 用户报障时贴出这串 id，运维即可在 HTTP / 操作 / 错误日志里对齐同一条请求。
    const serverMessage = errorPayload?.message || `请求失败（${status}）`;
    notifyError(originalConfig, withTraceId(serverMessage, response));
    return Promise.reject(error);
  },
);

/**
 * 给错误提示追加排查号（后端响应头 `X-Request-Id`）。
 * 没有头 / 头非法时原样返回，不破坏既有文案。
 */
function withTraceId(message: string, response: { headers?: Record<string, unknown> }): string {
  const traceId = response?.headers?.['x-request-id'];
  if (typeof traceId === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(traceId)) {
    return `${message}（排查号 ${traceId}）`;
  }
  return message;
}

/**
 * 通用请求方法（拦截器已解包，直接返回业务 data）。
 *
 * @param config axios 请求配置
 */
export function request<T = unknown>(config: RequestConfig): Promise<T> {
  return service.request(config) as unknown as Promise<T>;
}

/** GET 请求 */
export function get<T = unknown>(url: string, params?: object, config?: RequestConfig): Promise<T> {
  return request<T>({ url, method: 'GET', params, ...config });
}

/** POST 请求 */
export function post<T = unknown>(url: string, data?: unknown, config?: RequestConfig): Promise<T> {
  return request<T>({ url, method: 'POST', data, ...config });
}

/** PUT 请求 */
export function put<T = unknown>(url: string, data?: unknown, config?: RequestConfig): Promise<T> {
  return request<T>({ url, method: 'PUT', data, ...config });
}

/** DELETE 请求 */
export function del<T = unknown>(url: string, params?: object, config?: RequestConfig): Promise<T> {
  return request<T>({ url, method: 'DELETE', params, ...config });
}

export { service };
export default service;
