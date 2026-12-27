<script setup lang="ts">
import { getUserListApi, searchUsersApi } from '@/api/user';
import type { UserOption } from '@/types/api';
import RemoteSelect from '@/components/RemoteSelect/index.vue';
import type { RemoteQuery } from '@/components/RemoteSelect/types';

defineOptions({ name: 'UserSelect' });
const props = defineProps<{
  /** 普通业务使用精简搜索。仅具备 system:user:list 的页面按需开启分页。 */
  paged?: boolean;
  initialUsers?: UserOption[];
  /** 已有完整可选项时，本地匹配，无需重复查询。 */
  options?: UserOption[];
}>();
const model = defineModel<number | number[]>();
function option(user: UserOption) {
  const label =
    user.nickname && user.nickname !== user.username ? `${user.username}（${user.nickname}）` : user.username;
  return { label, value: user.id };
}
const initial = computed(() => (props.options ?? props.initialUsers)?.map(option));
async function request({ keyword, page, pageSize }: RemoteQuery) {
  if (props.options) {
    const search = keyword.toLowerCase();
    return props.options
      .filter((user) => [user.username, user.nickname].some((value) => value?.toLowerCase().includes(search)))
      .map(option);
  }
  if (!props.paged) return (await searchUsersApi(keyword)).map(option);
  const res = await getUserListApi({ username: keyword || undefined, page, pageSize });
  return { list: res.list.map(option), total: res.total };
}
</script>

<template>
  <RemoteSelect
    :key="options ? 'local' : paged ? 'paged' : 'remote'"
    v-model="model"
    :initial-options="initial"
    :request="request"
    :min-chars="paged || options ? 0 : 1"
    :placeholder="paged ? '输入用户名搜索' : '输入用户名或昵称搜索'"
  />
</template>
