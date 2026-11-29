-- Allow employees to read properties that have monthly task templates
-- (so monthly tasks screen can show property names)
CREATE POLICY "employee_read_properties_with_monthly_tasks" ON public.properties
  FOR SELECT USING (
    public.get_user_role() = 'employee' AND
    id IN (
      SELECT property_id FROM public.monthly_task_templates
      WHERE is_active = true
    )
  );

-- Allow employees to decline jobs they are assigned to.
-- The existing policy blocks this because WITH CHECK requires
-- assigned_employee_id = get_user_id() on the NEW row, but
-- declining sets assigned_employee_id to null.
CREATE POLICY "employee_decline_own_job" ON public.cleaning_jobs
  FOR UPDATE USING (
    public.get_user_role() = 'employee' AND
    assigned_employee_id = public.get_user_id()
  )
  WITH CHECK (
    public.get_user_role() = 'employee' AND
    status = 'declined' AND
    declined_by = public.get_user_id()
  );
