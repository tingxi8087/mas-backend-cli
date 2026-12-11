import { useRef, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Descriptions,
  Drawer,
  Input,
  Select,
  Pagination,
  Table,
  Tag,
} from "paper-ink";
import { IconRefresh } from "paper-ink/icons";
import SearchTableForm, {
  type SearchField,
} from "@/components/SearchTableForm";
import { useBasePageTable } from "@/hooks/useTableHooks";
import { useElementBottomDistance } from "@/hooks/useElementBottomDistance";
import { type AuditLog, getAuditLogs } from "@/http/services/logs";
import DateRangePickerWrapper from "@/components/SearchTableForm/components/DateRangePickerWrapper";
import styles from "./index.module.less";
const fields: SearchField<SearchParams>[] = [
  { name: "actor", label: "操作人", control: <Input allowClear /> },
  { name: "action", label: "操作", control: <Input allowClear /> },
  {
    name: "result",
    label: "结果",
    control: (
      <Select
        allowClear
        options={["成功", "拒绝", "失败"].map((value) => ({
          value,
          label: value,
        }))}
      />
    ),
  },
  {
    name: "time",
    label: "时间范围",
    control: <DateRangePickerWrapper />,
    wide: true,
  },
];
type SearchParams = {
  actor?: string;
  action?: string;
  result?: string;
  time?: [string, string];
};
export default function AuditLogs() {
  const toolbarRef = useRef<HTMLDivElement>(null);
  const { distance } = useElementBottomDistance(toolbarRef);
  const [detail, setDetail] = useState<AuditLog>();
  const table = useBasePageTable<AuditLog, SearchParams>({
    defaultPageSize: 10,
    cachePageSizeKey: "audit-log-page-size",
    getTableData: async ({ pageNum, pageSize, searchParams }) => {
      return getAuditLogs({ page: pageNum, pageSize, ...searchParams });
    },
  });
  return (
    <div className={styles.page}>
      <div className={styles.searchCard}>
        <Card size="small" styles={{ body: { padding: 12 } }}>
          <SearchTableForm
            fields={fields}
            value={table.searchParams}
            onSearch={table.setSearchParams}
            emptyValues={{}}
            fieldSettingCacheKey="audit-log-search-fields"
          />
        </Card>
      </div>
      <Card size="small" styles={{ body: { padding: 12 } }}>
        <div ref={toolbarRef} className={styles.optionsHeader}>
          <span>操作审计</span>
          <Button
            icon={<IconRefresh size={16} aria-hidden />}
            onClick={table.reloadTable}
          >
            刷新
          </Button>
        </div>
        {table.error ? (
          <Alert
            type="error"
            title="列表加载失败"
            action={<Button onClick={table.reloadTable}>重试</Button>}
          />
        ) : (
          <>
            <Table<AuditLog>
              rowKey="id"
              size="small"
              data={table.tableData}
              loading={table.loading}
              scroll={{
                x: "max(100%, 1100px)",
                y: Math.max(80, Math.floor(distance - 94)),
              }}
              columns={[
                { title: "时间", dataIndex: "time", width: 175 },
                { title: "审计 ID", dataIndex: "id", width: 120 },
                { title: "操作人", dataIndex: "actor", width: 120 },
                { title: "操作", dataIndex: "action", width: 160 },
                { title: "对象", dataIndex: "target", width: 140 },
                {
                  title: "结果",
                  dataIndex: "result",
                  width: 90,
                  render: (_, row) => (
                    <Tag color={row.result === "成功" ? "success" : "warning"}>
                      {row.result}
                    </Tag>
                  ),
                },
                { title: "请求 ID", dataIndex: "requestId", width: 120 },
                {
                  key: "actions",
                  title: "操作",
                  width: 100,
                  fixed: "right",
                  render: (_, row) => (
                    <Button
                      type="link"
                      size="small"
                      onClick={() => setDetail(row)}
                    >
                      查看变更
                    </Button>
                  ),
                },
              ]}
            />
            <Pagination
              className={styles.pagination}
              current={table.pageNum}
              pageSize={table.pageSize}
              total={table.total}
              pageSizeOptions={[10, 20, 50, 100]}
              showSizeChanger
              align="end"
              showTotal={(total) => `共 ${total} 条`}
              onChange={(page, size) => {
                if (size !== table.pageSize) table.setPageSize(size);
                else table.setPageNum(page);
              }}
            />
          </>
        )}
      </Card>
      <Drawer
        title="操作审计详情"
        width="min(560px, 100vw)"
        open={!!detail}
        onClose={() => setDetail(undefined)}
      >
        {detail && (
          <>
            <Descriptions
              bordered
              column={1}
              size="small"
              items={[
                { key: "id", label: "审计 ID", children: detail.id },
                { key: "time", label: "时间", children: detail.time },
                { key: "actor", label: "操作人", children: detail.actor },
                { key: "action", label: "操作", children: detail.action },
                { key: "target", label: "对象", children: detail.target },
                { key: "result", label: "结果", children: detail.result },
                {
                  key: "requestId",
                  label: "请求 ID",
                  children: detail.requestId,
                },
                { key: "before", label: "变更前", children: detail.before },
                { key: "after", label: "变更后", children: detail.after },
                { key: "env", label: "环境", children: detail.environment },
              ]}
            />
          </>
        )}
      </Drawer>
    </div>
  );
}
