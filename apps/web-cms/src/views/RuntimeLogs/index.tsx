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
import { type RuntimeLog, getRuntimeLogs } from "@/http/services/logs";
import DateRangePickerWrapper from "@/components/SearchTableForm/components/DateRangePickerWrapper";
import styles from "./index.module.less";
const fields: SearchField<SearchParams>[] = [
  { name: "id", label: "请求 ID", control: <Input allowClear /> },
  {
    name: "level",
    label: "级别",
    control: (
      <Select
        allowClear
        options={["INFO", "WARN", "ERROR"].map((value) => ({
          value,
          label: value,
        }))}
      />
    ),
  },
  { name: "path", label: "请求路径", control: <Input allowClear /> },
  {
    name: "time",
    label: "时间范围",
    control: <DateRangePickerWrapper />,
    wide: true,
  },
];
type SearchParams = {
  id?: string;
  level?: string;
  path?: string;
  time?: [string, string];
};
export default function RuntimeLogs() {
  const toolbarRef = useRef<HTMLDivElement>(null);
  const { distance } = useElementBottomDistance(toolbarRef);
  const [detail, setDetail] = useState<RuntimeLog>();
  const table = useBasePageTable<RuntimeLog, SearchParams>({
    defaultPageSize: 10,
    cachePageSizeKey: "runtime-log-page-size",
    getTableData: async ({ pageNum, pageSize, searchParams }) => {
      return getRuntimeLogs({ page: pageNum, pageSize, ...searchParams });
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
            fieldSettingCacheKey="runtime-log-search-fields"
          />
        </Card>
      </div>
      <Card size="small" styles={{ body: { padding: 12 } }}>
        <div ref={toolbarRef} className={styles.optionsHeader}>
          <span>运行日志</span>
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
            <Table<RuntimeLog>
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
                {
                  title: "级别",
                  dataIndex: "level",
                  width: 90,
                  render: (_, row) => (
                    <Tag
                      color={
                        row.level === "ERROR"
                          ? "error"
                          : row.level === "WARN"
                            ? "warning"
                            : "success"
                      }
                    >
                      {row.level}
                    </Tag>
                  ),
                },
                { title: "请求 ID", dataIndex: "requestId", width: 130 },
                { title: "方法", dataIndex: "method", width: 90 },
                { title: "路径", dataIndex: "path", width: 190 },
                { title: "状态码", dataIndex: "status", width: 90 },
                {
                  title: "耗时",
                  dataIndex: "duration",
                  width: 100,
                  render: (_, row) => `${row.duration} ms`,
                },
                { title: "消息", dataIndex: "message", width: 230 },
                {
                  key: "actions",
                  title: "操作",
                  width: 80,
                  fixed: "right",
                  render: (_, row) => (
                    <Button
                      type="link"
                      size="small"
                      onClick={() => setDetail(row)}
                    >
                      详情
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
        title="运行日志详情"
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
                { key: "id", label: "请求 ID", children: detail.requestId },
                { key: "time", label: "时间", children: detail.time },
                { key: "level", label: "级别", children: detail.level },
                {
                  key: "path",
                  label: "请求",
                  children: `${detail.method} ${detail.path}`,
                },
                { key: "status", label: "状态码", children: detail.status },
                {
                  key: "duration",
                  label: "耗时",
                  children: `${detail.duration} ms`,
                },
                { key: "message", label: "消息", children: detail.message },
                { key: "env", label: "环境", children: detail.environment },
              ]}
            />
            <pre className={styles.json}>{JSON.stringify(detail, null, 2)}</pre>
          </>
        )}
      </Drawer>
    </div>
  );
}
