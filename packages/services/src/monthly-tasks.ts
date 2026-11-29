import { SupabaseClient } from '@supabase/supabase-js';

// ==================== Templates ====================

export async function getMonthlyTaskTemplates(
  client: SupabaseClient,
  propertyId: string,
  includeInactive = false
) {
  let query = client
    .from('monthly_task_templates')
    .select('*')
    .eq('property_id', propertyId)
    .order('display_order');

  if (!includeInactive) {
    query = query.eq('is_active', true);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function createMonthlyTaskTemplate(
  client: SupabaseClient,
  template: { property_id: string; task_name: string; description?: string; display_order?: number }
) {
  const { data, error } = await client
    .from('monthly_task_templates')
    .insert(template)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateMonthlyTaskTemplate(
  client: SupabaseClient,
  id: string,
  updates: { task_name?: string; description?: string; display_order?: number; is_active?: boolean }
) {
  const { data, error } = await client
    .from('monthly_task_templates')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteMonthlyTaskTemplate(client: SupabaseClient, id: string) {
  const { error } = await client
    .from('monthly_task_templates')
    .update({ is_active: false })
    .eq('id', id);
  if (error) throw error;
}

// ==================== Completions ====================

export async function getMonthlyTaskCompletions(
  client: SupabaseClient,
  yearMonth: string,
  propertyId?: string
) {
  let query = client
    .from('monthly_task_completions')
    .select('*, template:monthly_task_templates(*, property:properties(id, name)), completed_by_user:users!completed_by(id, name)')
    .eq('year_month', yearMonth);

  if (propertyId) {
    query = query.eq('template.property_id', propertyId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function toggleMonthlyTaskCompletion(
  client: SupabaseClient,
  templateId: string,
  yearMonth: string,
  userId: string
) {
  // Check if already completed
  const { data: existing } = await client
    .from('monthly_task_completions')
    .select('id')
    .eq('template_id', templateId)
    .eq('year_month', yearMonth)
    .maybeSingle();

  if (existing) {
    // Uncomplete
    const { error } = await client
      .from('monthly_task_completions')
      .delete()
      .eq('id', existing.id);
    if (error) throw error;
    return null;
  } else {
    // Complete
    const { data, error } = await client
      .from('monthly_task_completions')
      .insert({
        template_id: templateId,
        year_month: yearMonth,
        completed_by: userId,
      })
      .select()
      .single();
    if (error) throw error;
    return data;
  }
}

// Get all templates for all properties with their completions for a given month
export async function getAllMonthlyTasksWithCompletions(
  client: SupabaseClient,
  yearMonth: string
) {
  const { data: templates, error: tErr } = await client
    .from('monthly_task_templates')
    .select('*, property:properties(id, name)')
    .eq('is_active', true)
    .order('display_order');

  if (tErr) throw tErr;

  const { data: completions, error: cErr } = await client
    .from('monthly_task_completions')
    .select('*, completed_by_user:users!completed_by(id, name)')
    .eq('year_month', yearMonth);

  if (cErr) throw cErr;

  const completionMap = new Map(
    (completions || []).map((c: Record<string, unknown>) => [c.template_id as string, c])
  );

  return (templates || []).map((t: Record<string, unknown>) => ({
    ...t,
    completion: completionMap.get(t.id as string) || null,
  }));
}
