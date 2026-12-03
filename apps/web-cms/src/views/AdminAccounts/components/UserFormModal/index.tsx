import { forwardRef, useImperativeHandle, useState, useEffect } from "react";
import {
  Alert,
  Button,
  Form,
  Input,
  Modal,
  Select,
  useForm,
  message,
} from "paper-ink";
import { AdminInput, getRoleOptions } from "@/http/services/accounts";
import styles from "./index.module.less";

/** 表单提交或关闭事件。 */
export type UserFormModalEvent =
  | {
      type: "success";
      mode: "add" | "edit";
      values: AdminInput & { id?: string };
    }
  | { type: "cancel" | "closed" };
/** 每次打开时传入账号数据及事件回调。 */
export interface UserFormModalConfig {
  mode: "add" | "edit";
  title?: string;
  okText?: string;
  initialValues?: AdminInput & { id?: string };
  onEvent?: (event: UserFormModalEvent) => void | Promise<void>;
}
/** 管理员账号编辑入口。 */
export interface UserFormModalRef {
  /** 重置表单并打开弹窗。 */
  open(config: UserFormModalConfig): void;
}
const UserFormModal = forwardRef<UserFormModalRef, {}>(
  function UserFormModal(_, ref) {
    const [roleOptions, setRoleOptions] = useState<
      { value: string; label: string }[]
    >([]);
    useEffect(() => {
      void getRoleOptions()
        .then((result) => setRoleOptions(result.items))
        .catch(() => {});
    }, []);
    const form = useForm<AdminInput>({
      defaultValues: { name: "", account: "", roles: [], password: "" },
    });
    const [config, setConfig] =
      useState<Omit<UserFormModalConfig, "onEvent">>();
    const [saving, setSaving] = useState(false);
    const [onEventFn, setOnEventFn] = useState<
      NonNullable<UserFormModalConfig["onEvent"]>
    >(() => () => {});
    useImperativeHandle(
      ref,
      () => ({
        open(next) {
          const { onEvent, ...values } = next;
          setConfig(values);
          setSaving(false);
          setOnEventFn(() => onEvent ?? (() => {}));
          form.reset(
            next.initialValues
              ? structuredClone(next.initialValues)
              : { name: "", account: "", roles: [] },
          );
        },
      }),
      [form],
    );
    const close = async (type: "cancel" | "closed") => {
      if (saving) return;
      await onEventFn({ type });
      setConfig(undefined);
    };
    const save = async (values: AdminInput) => {
      if (!config || saving) return;
      setSaving(true);
      try {
        await onEventFn({
          type: "success",
          mode: config.mode,
          values: { ...values, id: config.initialValues?.id },
        });
        setConfig(undefined);
      } catch (error) {
        message.error(error instanceof Error ? error.message : "保存失败");
      } finally {
        setSaving(false);
      }
    };
    return (
      <Modal
        title={config?.title || "管理员账号"}
        open={!!config}
        width={520}
        destroyOnHidden
        maskClosable={false}
        closable={!saving}
        keyboard={!saving}
        onCancel={() => void close("closed")}
        footer={
          <>
            <Button disabled={saving} onClick={() => void close("cancel")}>
              取消
            </Button>
            <Button
              type="primary"
              loading={saving}
              form="admin-account-editor"
              htmlType="submit"
            >
              {config?.okText || "保存"}
            </Button>
          </>
        }
      >
        <Form
          form={form}
          id="admin-account-editor"
          onSubmit={save}
          className={styles.modalForm}
          disabled={saving}
        >
          <Form.Field
            form={form}
            name="account"
            label="账号"
            required="请输入账号"
            validate={(value) =>
              /^[a-zA-Z][a-zA-Z0-9_]{2,19}$/.test(value)
                ? undefined
                : "3–20 位，以字母开头，可含数字和下划线"
            }
          >
            <Input maxLength={20} placeholder="例如 dev_zhang" />
          </Form.Field>
          <Form.Field
            form={form}
            name="name"
            label="显示名称"
            required="请输入显示名称"
            validate={(value) => (value.trim() ? undefined : "请输入显示名称")}
          >
            <Input maxLength={30} placeholder="例如 张明" />
          </Form.Field>
          <Form.Field
            form={form}
            name="roles"
            label="角色"
            help="未分配角色的普通账号没有管理权限"
          >
            <Select
              mode="multiple"
              options={roleOptions}
              placeholder="请选择角色"
            />
          </Form.Field>
          {config?.mode === "add" && (
            <Form.Field
              form={form}
              name="password"
              label="初始密码"
              required="请输入密码"
              validate={(value) =>
                value && value.length >= 12 && value.length <= 128
                  ? undefined
                  : "请输入 12–128 位密码"
              }
            >
              <Input type="password" autoComplete="new-password" />
            </Form.Field>
          )}

          <Alert
            type="info"
            showIcon
            title="账号用于登录开发控制台，角色控制其访问范围。"
          />
        </Form>
      </Modal>
    );
  },
);
export default UserFormModal;
