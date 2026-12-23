import type { FamilyState } from './types';

export const CARD_W = 304;
export const CARD_H = 152;
export const H_GAP = 40;
export const V_GAP = 104;
export const ROOT_GAP = 120;

export interface PositionedNode {
  id: string;
  x: number;
  y: number;
  depth: number;
}

export interface TreeEdge {
  parentId: string;
  childId: string;
}

export interface LayoutResult {
  nodes: Record<string, PositionedNode>;
  order: string[];
  edges: TreeEdge[];
  width: number;
  height: number;
}

interface Measure {
  width: number;
  depthMax: number;
}

export function layoutTree(family: FamilyState): LayoutResult {
  const { nodes, rootIds } = family;
  const positions: Record<string, PositionedNode> = {};
  const order: string[] = [];
  const edges: TreeEdge[] = [];
  const measured = new Map<string, Measure>();

  const visibleChildren = (id: string): string[] => {
    const node = nodes[id];
    if (!node || node.collapsed) return [];
    return node.children.filter((childId) => Boolean(nodes[childId]));
  };

  const measure = (id: string, depth: number, ancestors: Set<string>): Measure => {
    const cached = measured.get(id);
    if (cached) return cached;
    const kids = visibleChildren(id).filter((childId) => !ancestors.has(childId));
    if (kids.length === 0) {
      const result = { width: CARD_W, depthMax: depth };
      measured.set(id, result);
      return result;
    }
    const nextAncestors = new Set(ancestors);
    nextAncestors.add(id);
    let total = 0;
    let depthMax = depth;
    kids.forEach((childId, index) => {
      const child = measure(childId, depth + 1, nextAncestors);
      total += child.width + (index > 0 ? H_GAP : 0);
      depthMax = Math.max(depthMax, child.depthMax);
    });
    const result = { width: Math.max(CARD_W, total), depthMax };
    measured.set(id, result);
    return result;
  };

  const place = (id: string, left: number, top: number, depth: number, width: number, ancestors: Set<string>) => {
    if (positions[id]) return;
    positions[id] = { id, x: left + (width - CARD_W) / 2, y: top, depth };
    order.push(id);

    const kids = visibleChildren(id).filter((childId) => !ancestors.has(childId) && !positions[childId]);
    if (kids.length === 0) return;

    const nextAncestors = new Set(ancestors);
    nextAncestors.add(id);
    const childMeasures = kids.map((childId) => measure(childId, depth + 1, nextAncestors));
    const totalChildrenWidth =
      childMeasures.reduce((sum, child) => sum + child.width, 0) + H_GAP * (kids.length - 1);
    let cursor = left + (width - totalChildrenWidth) / 2;

    kids.forEach((childId, index) => {
      edges.push({ parentId: id, childId });
      place(childId, cursor, top + CARD_H + V_GAP, depth + 1, childMeasures[index].width, nextAncestors);
      cursor += childMeasures[index].width + H_GAP;
    });
  };

  const validRoots = rootIds.filter((id) => Boolean(nodes[id]));
  const rootMeasures = validRoots.map((id) => measure(id, 0, new Set()));

  // Every node reachable from a root is part of a real branch, even when a
  // collapsed ancestor hides it. Only truly orphaned nodes get a fallback row.
  const accountedFor = new Set<string>();
  const pending = [...validRoots];
  while (pending.length > 0) {
    const current = pending.pop() as string;
    if (accountedFor.has(current) || !nodes[current]) continue;
    accountedFor.add(current);
    for (const childId of nodes[current].children) pending.push(childId);
  }

  let cursor = 0;
  let maxDepth = 0;
  validRoots.forEach((rootId, index) => {
    const m = rootMeasures[index];
    place(rootId, cursor, 0, 0, m.width, new Set());
    maxDepth = Math.max(maxDepth, m.depthMax);
    cursor += m.width + ROOT_GAP;
  });

  // An orphaned node from unusual imported data is still drawn.
  for (const id of Object.keys(nodes)) {
    if (positions[id] || accountedFor.has(id)) continue;
    const m = measure(id, 0, new Set());
    place(id, cursor, 0, 0, m.width, new Set());
    maxDepth = Math.max(maxDepth, m.depthMax);
    cursor += m.width + ROOT_GAP;
  }

  const width = Math.max(0, cursor - (validRoots.length > 0 || order.length > 0 ? ROOT_GAP : 0));
  const height = order.length > 0 ? (maxDepth + 1) * CARD_H + maxDepth * V_GAP : 0;

  return { nodes: positions, order, edges, width, height };
}
