<script setup lang="ts">
/**
 * 文件管理页。
 * 模块职责：文件上传（哈希预检秒传）、条件查询、缩略图预览、下载与删除。
 */

import { ElMessage, ElLoading } from '@/utils/element';
import FileUpload from '@/components/FileUpload/index.vue';
import { deleteFileApi, getFileListApi, getFileQuotaApi, getFileTypesApi, getFileUploadersApi } from '@/api/file';
import { useTable } from '@/composables/useTable';
import { downloadFileResumable } from '@/utils/download';
import { getSessionKey } from '@/utils/auth';
import { formatFileSize, formatDateTime } from '@/utils/format';
import type { FileItem, FileQuota, FileUploaderOption } from '@/types/api';
import SearchForm from '@/components/SearchForm/index.vue';
import TablePage from '@/components/TablePage/index.vue';
import ChunkUploadDialog from './components/ChunkUploadDialog.vue';
import { withUploadToken } from '@/utils/uploadToken';
import { useWideActionColumn } from '@/composables/useWideActionColumn';

defineOptions({ name: 'Files' });

const fixedActions = useWideActionColumn();

/** KB → 字节换算（表单按 KB 录入，接口按字节过滤） */
const BYTES_PER_KB = 1024;

/** 文件类型选项：库内 mimeType 去重结果，新增类型自动同步，无硬编码 */
const typeOptions = ref<string[]>([]);
/** 上传人选项：库内 uploader_id 去重后关联用户表，动态生成 */
const uploaderOptions = ref<FileUploaderOption[]>([]);
/** 当前用户的上传配额（null = 尚未取到，不渲染，避免闪出 0/0） */
const quota = ref<FileQuota | null>(null);

/** 读取配额使用情况（上传/删除后调用） */
async function loadQuota(): Promise<void> {
  quota.value = await getFileQuotaApi();
}

const {
  loading,
  list: fileList,
  total,
  query,
  getList,
  search,
  reset,
  changePage,
  changePageSize,
} = useTable(
  (p) =>
    getFileListApi({
      page: p.page,
      pageSize: p.pageSize,
      originName: p.originName.trim() || undefined,
      mimeType: p.mimeType || undefined,
      uploaderId: p.uploaderId,
      startTime: p.dateRange[0] || undefined,
      endTime: p.dateRange[1] || undefined,
      minSize: p.minSizeKB === undefined ? undefined : Math.round(p.minSizeKB * BYTES_PER_KB),
      maxSize: p.maxSizeKB === undefined ? undefined : Math.round(p.maxSizeKB * BYTES_PER_KB),
      bizType: p.bizType.trim() || undefined,
      bizId: p.bizId,
    }),
  {
    originName: '',
    mimeType: '',
    uploaderId: undefined as number | undefined,
    minSizeKB: undefined as number | undefined,
    maxSizeKB: undefined as number | undefined,
    bizType: '',
    bizId: undefined as number | undefined,
    dateRange: [] as string[],
  },
);

/** 列表缩略图等比缩放比例（0.1 = 宽高各为原图 10%），仅用于小尺寸展示，节省带宽 */
const THUMB_SCALE = 0.1;

/**
 * 列表缩略图地址：在原图地址后追加等比缩放参数（scale=0.1）。
 * 原图地址（fileUrl）不含 query，直接拼接；若已带 query 则用 & 追加，避免重复拼接。
 */
function thumbUrl(url: string): string {
  if (!url) {
    return url;
  }
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}scale=${THUMB_SCALE}`;
}

/** 加载筛选下拉选项（文件类型 / 上传人，均来自库内去重查询） */
async function loadFilterOptions(): Promise<void> {
  try {
    typeOptions.value = await getFileTypesApi();
  } catch {
    typeOptions.value = [];
  }
  try {
    uploaderOptions.value = await getFileUploadersApi();
  } catch {
    uploaderOptions.value = [];
  }
}

function handleUploaded() {
  ElMessage.success('上传成功');
  void handleChunkUploaded();
}

let activeDownload: AbortController | undefined;
function stopDownload() {
  activeDownload?.abort();
}
watch(getSessionKey, stopDownload, { flush: 'sync' });
onScopeDispose(stopDownload);

/** 下载文件：分片（Range）拉取，断点续传 + 进度提示 */
async function handleDownload(row: FileItem): Promise<void> {
  if (activeDownload) return;
  const controller = new AbortController();
  activeDownload = controller;
  const loading = ElLoading.service({ text: `下载中 0%`, background: 'transparent' });
  try {
    await downloadFileResumable(row.id, row.originName, {
      signal: controller.signal,
      onProgress: (loaded, total) => {
        loading.setText(`下载中 ${Math.round((loaded / total) * 100)}%`);
      },
    });
  } catch (error) {
    if (!controller.signal.aborted) ElMessage.error(error instanceof Error ? error.message : '文件下载失败');
  } finally {
    activeDownload = undefined;
    loading.close();
  }
}

/** 删除文件（确认与防连点由 ConfirmButton 负责） */
async function handleDelete(row: FileItem): Promise<void> {
  await deleteFileApi(row.id);
  ElMessage.success('删除成功');
  await getList();
  // 删除会释放配额，同步刷新展示
  await loadQuota();
}

/** 大文件分片上传对话框 */
const chunkDialogVisible = ref(false);

/** 分片上传完成：刷新列表、配额与筛选项（与直传成功后的刷新保持一致） */
async function handleChunkUploaded(): Promise<void> {
  await Promise.allSettled([getList(), loadFilterOptions(), loadQuota()]);
}

onMounted(() => {
  void loadFilterOptions();
  void loadQuota();
});
</script>

<template>
  <div class="files-page">
    <el-card shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span>文件上传</span>
          <div class="flex items-center gap-3">
            <span v-if="quota" class="text-sm text-muted">
              已用 {{ formatFileSize(quota.usedBytes) }}
              <template v-if="quota.unlimited">（不限量）</template>
              <template v-else>/ {{ formatFileSize(quota.quotaBytes) }}</template>
            </span>
            <el-button v-permission="'file:upload'" size="small" @click="chunkDialogVisible = true">
              <template #icon><i class="bi bi-files" /></template>大文件上传
            </el-button>
          </div>
        </div>
      </template>
      <FileUpload v-permission="'file:upload'" check-duplicate :show-list="false" @uploaded="handleUploaded">
        <template #tip
          >支持图片、文档和压缩包，单个文件不超过 10 MB，单次最多 10
          个。更大的文件可使用右上角的「大文件上传」。</template
        >
      </FileUpload>
    </el-card>

    <SearchForm class="mt-4" @search="search" @reset="reset">
      <el-form-item label="文件名">
        <el-input v-model="query.originName" placeholder="请输入文件名" clearable style="width: 160px" />
      </el-form-item>
      <el-form-item label="文件类型">
        <el-select v-model="query.mimeType" placeholder="全部" clearable style="width: 190px">
          <el-option v-for="item in typeOptions" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="上传人">
        <el-select v-model="query.uploaderId" placeholder="全部" clearable style="width: 150px">
          <el-option
            v-for="item in uploaderOptions"
            :key="item.id"
            :label="item.nickname || item.username"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="业务类型">
        <el-input v-model="query.bizType" placeholder="如 avatar / notice" clearable style="width: 160px" />
      </el-form-item>
      <el-form-item label="业务ID">
        <el-input-number v-model="query.bizId" :min="1" :controls="false" placeholder="业务主键" style="width: 130px" />
      </el-form-item>
      <el-form-item label="上传时间">
        <DateRangePicker v-model="query.dateRange" />
      </el-form-item>
      <el-form-item label="大小(KB)">
        <div class="flex items-center gap-1">
          <el-input-number
            v-model="query.minSizeKB"
            :min="0"
            :controls="false"
            placeholder="最小"
            style="width: 80px"
          />
          <span class="text-muted">-</span>
          <el-input-number
            v-model="query.maxSizeKB"
            :min="0"
            :controls="false"
            placeholder="最大"
            style="width: 80px"
          />
        </div>
      </el-form-item>
    </SearchForm>

    <!-- 列表走 TablePage 骨架：统一卡片头/工具位/分页；上传卡片与筛选栏保持原样 -->
    <TablePage
      v-model:current-page="query.page"
      v-model:page-size="query.pageSize"
      class="mt-4"
      title="文件列表"
      :loading="loading"
      :data="fileList"
      :total="total"
      :page-sizes="[10, 20, 50]"
      pagination-layout="total, sizes, prev, pager, next"
      @size-change="changePageSize"
      @current-change="changePage"
    >
      <template #toolbar>
        <el-button size="small" @click="getList">
          <template #icon><i class="bi bi-arrow-clockwise" /></template>刷新
        </el-button>
      </template>

      <el-table-column label="预览" width="88" align="center">
        <template #default="{ row }">
          <el-image
            v-if="row.mimeType?.startsWith('image/')"
            class="block w-12 h-12 overflow-hidden border border-line-lighter rounded-md cursor-zoom-in"
            :src="withUploadToken(thumbUrl(row.fileUrl))"
            :preview-src-list="[withUploadToken(row.fileUrl)]"
            preview-teleported
            fit="cover"
            lazy
          >
            <template #error>
              <div class="w-full h-full flex-center text-[22px] text-muted bg-fill-light rounded-md">
                <el-icon aria-hidden="true"><i class="bi bi-file-earmark-image" /></el-icon>
              </div>
            </template>
          </el-image>
          <div
            v-else
            class="w-12 h-12 flex-center text-[22px] text-muted bg-fill-light border border-line-lighter rounded-md"
          >
            <el-icon aria-hidden="true"><i class="bi bi-file-earmark" /></el-icon>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="originName" label="文件名" min-width="200" show-overflow-tooltip />
      <el-table-column prop="mimeType" label="类型" width="160" show-overflow-tooltip />
      <el-table-column label="大小" width="110">
        <template #default="{ row }">{{ formatFileSize(row.size) }}</template>
      </el-table-column>
      <el-table-column label="业务归属" width="180" show-overflow-tooltip>
        <template #default="{ row }">
          <span v-if="row.bizType"
            >{{ row.bizType }}<span v-if="row.bizId"> / #{{ row.bizId }}</span></span
          >
          <span v-else class="text-faint">-</span>
        </template>
      </el-table-column>
      <el-table-column label="上传时间" width="180">
        <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="230" :fixed="fixedActions">
        <template #default="{ row }">
          <el-link type="primary" :href="withUploadToken(row.fileUrl)" target="_blank" rel="noopener" class="mr-3">
            查看
          </el-link>
          <el-button v-permission="'file:download'" type="success" link @click="handleDownload(row as FileItem)">
            下载
          </el-button>
          <ConfirmButton
            v-permission="'file:remove'"
            text="删除"
            type="danger"
            link
            :name="(row as FileItem).originName"
            :on-confirm="() => handleDelete(row as FileItem)"
          />
        </template>
      </el-table-column>
    </TablePage>

    <ChunkUploadDialog v-model="chunkDialogVisible" @uploaded="handleChunkUploaded" />
  </div>
</template>
