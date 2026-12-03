import { forwardRef, useImperativeHandle, useState } from "react";
import { Alert, Button, Form, Input, Modal, useForm } from "paper-ink";
import { resetAdminPassword } from "@/http/services/accounts";
import { authStore, clearSession } from "@/http/authSession";
/** 密码重置交互事件。 */
export type ResetPasswordModalEvent = { type: "success" } | { type: "closed" };
/** 每次打开时指定账号及回调。 */
export interface ResetPasswordModalConfig {
  id: string;
  account: string;
  onEvent?: (event: ResetPasswordModalEvent) => void | Promise<void>;
}
/** 密码重置入口。 */
export interface ResetPasswordModalRef {
  /** 打开并清空密码输入。 */ open(config: ResetPasswordModalConfig): void;
}
const ResetPasswordModal = forwardRef<ResetPasswordModalRef, {}>(
  function ResetPasswordModal(_, ref) {
    const form = useForm({ defaultValues: { password: "", confirm: "" } });
    const [config, setConfig] =
      useState<Omit<ResetPasswordModalConfig, "onEvent">>();
    const [saving, setSaving] = useState(false);
    const [onEventFn, setOnEventFn] = useState<
      NonNullable<ResetPasswordModalConfig["onEvent"]>
    >(() => () => {});
    useImperativeHandle(
      ref,
      () => ({
        open(next) {
          const { onEvent, ...data } = next;
          setConfig(data);
          setSaving(false);
          form.reset({ password: "", confirm: "" });
          setOnEventFn(() => onEvent ?? (() => {}));
        },
      }),
      [form],
    );
    const save = async (values: { password: string; confirm: string }) => {
      if (!config || saving) return;
      setSaving(true);
      try {
        await resetAdminPassword(config.id, values.password);
        await onEventFn({ type: "success" });
        setConfig(undefined);
        form.reset({ password: "", confirm: "" });
        if (config.id === authStore.$.admin?.id) {
          clearSession();
          window.location.hash = "/login";
        }
      } catch {
        /* HTTP 层显示错误，保留表单。 */
      } finally {
        setSaving(false);
      }
    };
    return (
      <Modal
        title={`重置密码 · ${config?.account ?? ""}`}
        open={!!config}
        destroyOnHidden
        maskClosable={false}
        closable={!saving}
        keyboard={!saving}
        footer={
          <Button
            type="primary"
            form="reset-admin-password"
            htmlType="submit"
            loading={saving}
          >
            保存
          </Button>
        }
        onCancel={async () => {
          if (saving) return;
          await onEventFn({ type: "closed" });
          setConfig(undefined);
          form.reset({ password: "", confirm: "" });
        }}
      >
        <Alert
          type="warning"
          showIcon
          title="保存后立即撤销该账号的全部登录会话。"
        />
        <Form
          form={form}
          id="reset-admin-password"
          onSubmit={save}
          disabled={saving}
          style={{ marginTop: 16 }}
        >
          <Form.Field
            form={form}
            name="password"
            label="新密码"
            required="请输入密码"
            validate={(value) =>
              value.length >= 12 && value.length <= 128
                ? undefined
                : "请输入 12–128 位密码"
            }
          >
            <Input type="password" autoComplete="new-password" />
          </Form.Field>
          <Form.Field
            form={form}
            name="confirm"
            label="确认密码"
            required="请确认密码"
            validate={(value, context) =>
              value === context.values.password ? undefined : "两次密码不一致"
            }
          >
            <Input type="password" autoComplete="new-password" />
          </Form.Field>
        </Form>
      </Modal>
    );
  },
);

export default ResetPasswordModal;
