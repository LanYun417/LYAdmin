/** 表单弹窗和抽屉共用。一次打开对应一个独立的校验、提交周期。 */
export function useFormSubmit(
  props: { modelValue: boolean; confirmDisabled?: boolean; autoClose: boolean; onConfirm?: () => Promise<void> | void },
  close: () => void,
) {
  const formRef = ref<{ validate: () => Promise<boolean>; clearValidate: () => void }>();
  const submitting = ref(false);
  let generation = 0;

  function invalidate() {
    generation++;
    submitting.value = false;
  }

  watch(
    () => props.modelValue,
    (open) => {
      invalidate();
      if (open) void nextTick(() => formRef.value?.clearValidate());
    },
    { flush: 'sync' },
  );
  onBeforeUnmount(invalidate);

  async function handleConfirm(): Promise<void> {
    if (!props.modelValue || props.confirmDisabled || !formRef.value || submitting.value || !props.onConfirm) return;
    // 校验也可能需要访问接口，必须在第一个 await 前上锁。
    const current = generation;
    submitting.value = true;
    try {
      const valid = await formRef.value.validate();
      if (!valid || props.confirmDisabled || current !== generation) return;
      await props.onConfirm();
      if (props.autoClose && current === generation) close();
    } catch {
      // 校验失败和请求失败都保留输入。表单或请求层负责提示。
    } finally {
      if (current === generation) submitting.value = false;
    }
  }

  return { formRef, submitting, handleConfirm };
}
