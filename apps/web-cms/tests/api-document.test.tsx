import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import ApiDocument from "@/views/ApiDebug/components/ApiDocument";
import type { ApiDocument as OpenApiDocument, Schema } from "@/http/services/debug";
import type { Endpoint } from "@/views/ApiDebug/model";

it("接口文档保留嵌套对象、数组及引用字段的完整路径、必填标记和说明", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const mount = document.createElement("div");
  document.body.appendChild(mount);
  const root = createRoot(mount);
  const schema: Schema = {
    type: "object",
    required: ["profile"],
    properties: {
      profile: { $ref: "#/components/schemas/Profile" },
      items: {
        type: "array", description: "成绩列表",
        items: {
          type: "object", required: ["score"],
          properties: {
            score: { type: "integer", description: "考试成绩" },
            remark: { type: "string", description: "成绩备注" },
          },
        },
      },
    },
  };
  const apiDocument: OpenApiDocument = {
    paths: {},
    components: { schemas: { Profile: {
      type: "object", description: "学生资料", required: ["name"],
      properties: {
        name: { type: "string", description: "学生姓名" },
        nickname: { type: "string", description: "选填昵称" },
      },
    } } },
  };
  const endpoint: Endpoint = {
    id: "POST /api/students", method: "POST", path: "/api/students",
    parameters: [{ name: "classId", in: "query", required: true, description: "班级标识", schema: { type: "string" } }],
    requestBody: { content: { "application/json": { schema } } },
    responses: { "200": { description: "保存成功", content: { "application/json": { schema } } } },
  };
  const matchingRows = (field: string) => Array.from(mount.querySelectorAll("tbody tr")).filter(row =>
    Array.from(row.querySelectorAll("td")).some(cell => cell.textContent === field));
  const cells = (field: string) => Array.from(matchingRows(field)[0].querySelectorAll("td")).map(cell => cell.textContent);
  try {
    await act(() => root.render(<ApiDocument endpoint={endpoint} document={apiDocument} />));
    expect(cells("classId")).toEqual(["query", "classId", "string", "是", "班级标识"]);
    expect(cells("profile")).toEqual(["profile", "object", "是", "学生资料"]);
    expect(cells("profile.name")).toEqual(["profile.name", "string", "是", "学生姓名"]);
    expect(cells("profile.nickname")).toEqual(["profile.nickname", "string", "否", "选填昵称"]);
    expect(cells("items[].score")).toEqual(["items[].score", "integer", "是", "考试成绩"]);
    expect(cells("items[].remark")).toEqual(["items[].remark", "string", "否", "成绩备注"]);
    const response = Array.from(mount.querySelectorAll<HTMLButtonElement>("button")).find(button => button.textContent?.includes("200 · 保存成功"));
    expect(response).toBeTruthy();
    await act(() => response!.click());
    expect(matchingRows("profile.name")).toHaveLength(2);
    expect(matchingRows("items[].score")).toHaveLength(2);
  } finally {
    await act(() => root.unmount());
    mount.remove();
    vi.unstubAllGlobals();
  }
});
