export interface PersonInfo {
  name: string;
  role: string;
  birth: string;
  death: string;
  place: string;
  note: string;
  photo: string;
}

export interface Partner extends PersonInfo {
  id: string;
}

export interface PersonNode extends PersonInfo {
  id: string;
  partner?: Partner;
  children: string[];
  collapsed?: boolean;
}

export interface FamilyState {
  version: number;
  rootIds: string[];
  nodes: Record<string, PersonNode>;
}

export type EditorMode =
  | 'add-child'
  | 'add-partner'
  | 'add-parent'
  | 'add-sibling'
  | 'add-root'
  | 'edit-person'
  | 'edit-partner';

export interface EditorState {
  mode: EditorMode;
  nodeId?: string;
  nonce: number;
}

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
  action?: ToastAction;
}

export interface ConfirmState {
  title: string;
  message: string;
  confirmLabel: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
}

export interface FocusRequest {
  id: string;
  nonce: number;
}
