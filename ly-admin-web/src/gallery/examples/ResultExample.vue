<script setup lang="ts">
import Result from '@/components/feedback/Result/index.vue';
const resultStatuses = ['success', 'warning', 'error', 'info', '403', '404', '500'];
const resultStatus = ref('success');
const resultTitles: Record<string, string> = {
  success: '操作成功',
  warning: '注意事项',
  error: '操作失败',
  info: '信息提示',
  '403': '无访问权限',
  '404': '页面不存在',
  '500': '服务器繁忙',
};
const details = ref(false);
</script>
<template>
  <div class="min-w-0">
    <div class="mb-3 flex flex-wrap gap-2">
      <el-button
        v-for="st in resultStatuses"
        :key="st"
        size="small"
        :type="resultStatus === st ? 'primary' : ''"
        @click="resultStatus = st"
      >
        {{ st }}
      </el-button>
    </div>
    <el-card shadow="never">
      <Result
        :status="resultStatus"
        :title="resultTitles[resultStatus]"
        :description="details ? '示例任务编号 JOB-1024，已在本地记录处理结果。' : '点击下方按钮查看示例任务详情。'"
      >
        <template #actions>
          <el-button type="primary" @click="details = !details">{{ details ? '收起详情' : '查看详情' }}</el-button>
        </template>
      </Result>
    </el-card>
  </div>
</template>
