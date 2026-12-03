import { Dropdown } from "paper-ink";
import { IconChevronDown, IconUser } from "paper-ink/icons";
import { useNavigate } from "react-router-dom";
import { logout } from "@/http/services/auth";
import { authStore } from "@/http/authSession";
import styles from "./index.module.less";

export default function PersonMenu() {
  const navigate = useNavigate();
  const { admin, config } = authStore;
  return <Dropdown placement="bottomRight" trigger={["click"]} autoFocus menu={{
    items: [{ key: "logout", label: "退出登录" }],
    onClick: async () => { await logout(); navigate("/login", { replace: true }); },
  }}>
    <button type="button" className={styles.personMenu} aria-label="管理员账户">
      <IconUser size={16} /><span>{admin?.displayName ?? "未登录"} · {config?.environment}</span><IconChevronDown size={14} />
    </button>
  </Dropdown>;
}
