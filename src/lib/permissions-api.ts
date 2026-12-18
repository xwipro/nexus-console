/**
 * 角色权限接口
 * ------------------------------------------------------------------
 *   GET /org/policy
 *   PUT /org/policy
 */

import { apiRequest } from "./auth-api";

export type PolicyRole = "owner" | "admin" | "member" | "viewer";

export type PermissionGroupId = "members" | "workspace" | "security";

export interface PermissionDef {
  id: string;
  label: string;
  hint: string;
  group: PermissionGroupId;
  /** 开启该项之前必须先开启的前置权限 */
  requires?: string[];
}

export interface PolicyRoleDef {
  id: PolicyRole;
  label: string;
  description: string;
  /** 超级管理员的权限固定为全开 */
  locked?: boolean;
}

export type PolicyMatrix = Record<PolicyRole, Record<string, boolean>>;

export const POLICY_ROLES: PolicyRoleDef[] = [
  {
    id: "owner",
    label: "超级管理员",
    description: "工作空间创建者，拥有全部权限，不可修改",
    locked: true,
  },
  { id: "admin", label: "管理员", description: "负责成员维护与日常配置" },
  { id: "member", label: "成员", description: "参与日常协作，无管理能力" },
  { id: "viewer", label: "只读", description: "仅可查看，不能做任何修改" },
];

export const PERMISSION_GROUPS: { id: PermissionGroupId; label: string }[] = [
  { id: "members", label: "成员管理" },
  { id: "workspace", label: "工作空间" },
  { id: "security", label: "安全与集成" },
];

export const PERMISSIONS: PermissionDef[] = [
  {
    id: "member.view",
    label: "查看成员",
    hint: "浏览成员列表、资料与部门信息",
    group: "members",
  },
  {
    id: "member.invite",
    label: "邀请成员",
    hint: "发送邀请邮件，并撤销未接受的邀请",
    group: "members",
    requires: ["member.view"],
  },
  {
    id: "member.role",
    label: "变更角色",
    hint: "调整成员的权限角色与所属部门",
    group: "members",
    requires: ["member.view"],
  },
  {
    id: "member.remove",
    label: "移出成员",
    hint: "将成员移出组织并回收访问权限",
    group: "members",
    requires: ["member.view"],
  },
  {
    id: "workspace.view",
    label: "查看概览",
    hint: "访问控制台概览、指标与趋势图表",
    group: "workspace",
  },
  {
    id: "workspace.edit",
    label: "编辑工作空间",
    hint: "修改名称、标识、时区等基础信息",
    group: "workspace",
    requires: ["workspace.view"],
  },
  {
    id: "workspace.billing",
    label: "账单与发票",
    hint: "查看账单明细、下载发票与调整套餐",
    group: "workspace",
    requires: ["workspace.view"],
  },
  {
    id: "workspace.delete",
    label: "删除工作空间",
    hint: "解散工作空间，该操作不可撤销",
    group: "workspace",
    requires: ["workspace.edit"],
  },
  {
    id: "security.policy",
    label: "管理权限策略",
    hint: "调整角色权限，影响整个组织的访问控制",
    group: "security",
  },
  {
    id: "security.audit",
    label: "查看审计日志",
    hint: "检索成员操作记录与登录历史",
    group: "security",
  },
  {
    id: "security.apikey",
    label: "管理 API 密钥",
    hint: "创建、吊销密钥并配置回调地址",
    group: "security",
  },
];

/** 前端展示用的出厂策略；服务端是唯一权威来源 */
export const DEFAULT_POLICY: PolicyMatrix = {
  owner: Object.fromEntries(PERMISSIONS.map((item) => [item.id, true])),
  admin: {
    "member.view": true,
    "member.invite": true,
    "member.role": true,
    "member.remove": true,
    "workspace.view": true,
    "workspace.edit": true,
    "workspace.billing": false,
    "workspace.delete": false,
    "security.policy": true,
    "security.audit": true,
    "security.apikey": true,
  },
  member: {
    "member.view": true,
    "member.invite": false,
    "member.role": false,
    "member.remove": false,
    "workspace.view": true,
    "workspace.edit": false,
    "workspace.billing": false,
    "workspace.delete": false,
    "security.policy": false,
    "security.audit": false,
    "security.apikey": false,
  },
  viewer: {
    "member.view": true,
    "member.invite": false,
    "member.role": false,
    "member.remove": false,
    "workspace.view": true,
    "workspace.edit": false,
    "workspace.billing": false,
    "workspace.delete": false,
    "security.policy": false,
    "security.audit": false,
    "security.apikey": false,
  },
};

function clone(matrix: PolicyMatrix): PolicyMatrix {
  return JSON.parse(JSON.stringify(matrix)) as PolicyMatrix;
}

export function getPolicy(): Promise<PolicyMatrix> {
  return apiRequest<PolicyMatrix>("/org/policy");
}

export function savePolicy(matrix: PolicyMatrix): Promise<PolicyMatrix> {
  return apiRequest<PolicyMatrix>("/org/policy", { method: "PUT", body: JSON.stringify(matrix) });
}

/** 开启某项时顺带开启前置权限；关闭某项时连带关闭依赖它的权限 */
export function applyPermission(
  matrix: PolicyMatrix,
  role: PolicyRole,
  permissionId: string,
  next: boolean,
): PolicyMatrix {
  const draft = clone(matrix);
  const row = draft[role];

  if (next) {
    row[permissionId] = true;
    const stack = [permissionId];
    while (stack.length > 0) {
      const current = stack.pop() as string;
      const def = PERMISSIONS.find((item) => item.id === current);
      def?.requires?.forEach((parent) => {
        if (!row[parent]) {
          row[parent] = true;
          stack.push(parent);
        }
      });
    }
    return draft;
  }

  row[permissionId] = false;
  const stack = [permissionId];
  while (stack.length > 0) {
    const current = stack.pop() as string;
    PERMISSIONS.forEach((item) => {
      if (item.requires?.includes(current) && row[item.id]) {
        row[item.id] = false;
        stack.push(item.id);
      }
    });
  }
  return draft;
}

export function countGranted(matrix: PolicyMatrix, role: PolicyRole): number {
  return PERMISSIONS.filter((item) => matrix[role][item.id]).length;
}

export function isSamePolicy(a: PolicyMatrix, b: PolicyMatrix): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
