import { Department } from "@/redux/types/department";

/**
 * Builds a hierarchical tree from flat department nodes for one structure.
 */
export function buildDepartmentTree(nodes: Department[]): Department[] {
  if (!nodes?.length) return [];

  const nodeMap = new Map<string, Department>();

  nodes.forEach((node) => {
    nodeMap.set(node.department_id, { ...node, children: [] });
  });

  const roots: Department[] = [];

  nodes.forEach((node) => {
    const current = nodeMap.get(node.department_id);
    if (!current) return;

    if (node.parent_id) {
      const parent = nodeMap.get(node.parent_id);
      if (parent) {
        parent.children = parent.children || [];
        parent.children.push(current);
      } else {
        roots.push(current);
      }
    } else {
      roots.push(current);
    }
  });

  return roots;
}
