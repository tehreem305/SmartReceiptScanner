import { requireSupabase } from '@/lib/supabase';
import { Category } from '@/types/receipt';

export async function fetchCategories(): Promise<Category[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('is_default', { ascending: false })
    .order('name', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as Category[];
}

export async function createCategory(params: {
  userId: string;
  name: string;
  icon: string;
  color: string;
}): Promise<Category> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('categories')
    .insert({
      user_id: params.userId,
      name: params.name.trim(),
      icon: params.icon,
      color: params.color,
      is_default: false,
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Category;
}
