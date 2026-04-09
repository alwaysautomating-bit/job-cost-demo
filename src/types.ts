export interface Container {
  id: number;
  name: string;
  type: string;
}

export interface Note {
  id: number;
  content: string;
  tags: string;
  container_id: number;
  container_name?: string;
  status: 'active' | 'done';
  created_at: string;
  updated_at: string;
}
