<script setup lang="ts">
/** 500 服务异常页。模块职责：接口异常（HTTP 500）跳转时的统一落点。 */
import { useI18n } from 'vue-i18n';
import ErrorPage from '@/components/ErrorPage/index.vue';

defineOptions({ name: 'Error500' });
const { t } = useI18n();
const router = useRouter();
const target: unknown = window.history.state?.retryPath;
const retryPath = typeof target === 'string' && /^\/(?![\\/])/.test(target) ? target : '';
</script>

<template>
  <ErrorPage v-if="retryPath" :code="503" type="warning" :message="t('common.temporarilyUnavailable')">
    <template #action
      ><el-button type="primary" @click="router.replace(retryPath)">{{ t('common.retry') }}</el-button></template
    >
  </ErrorPage>
  <ErrorPage v-else :code="500" type="danger" message="抱歉，服务器开小差了，请稍后重试" />
</template>
