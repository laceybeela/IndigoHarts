-- Monthly task templates (per-property recurring tasks)
CREATE TABLE public.monthly_task_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  task_name text NOT NULL,
  description text,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_monthly_task_templates_property_id ON public.monthly_task_templates(property_id);

CREATE TRIGGER set_monthly_task_templates_updated_at
  BEFORE UPDATE ON public.monthly_task_templates
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Monthly task completions (tracks which tasks were done each month)
CREATE TABLE public.monthly_task_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES public.monthly_task_templates(id) ON DELETE CASCADE,
  year_month text NOT NULL, -- format: 'YYYY-MM'
  completed_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  completed_at timestamptz NOT NULL DEFAULT now(),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (template_id, year_month)
);

CREATE INDEX idx_monthly_task_completions_template_id ON public.monthly_task_completions(template_id);
CREATE INDEX idx_monthly_task_completions_year_month ON public.monthly_task_completions(year_month);

CREATE TRIGGER set_monthly_task_completions_updated_at
  BEFORE UPDATE ON public.monthly_task_completions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- RLS
ALTER TABLE public.monthly_task_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monthly_task_completions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.monthly_task_templates TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.monthly_task_completions TO authenticated;

-- Admin full access
CREATE POLICY "admin_full_access_monthly_task_templates" ON public.monthly_task_templates
  FOR ALL USING (public.get_user_role() = 'admin');

CREATE POLICY "admin_full_access_monthly_task_completions" ON public.monthly_task_completions
  FOR ALL USING (public.get_user_role() = 'admin');

-- Employees can read all templates and manage completions
CREATE POLICY "employee_read_monthly_task_templates" ON public.monthly_task_templates
  FOR SELECT USING (public.get_user_role() = 'employee');

CREATE POLICY "employee_read_monthly_task_completions" ON public.monthly_task_completions
  FOR SELECT USING (public.get_user_role() = 'employee');

CREATE POLICY "employee_insert_monthly_task_completions" ON public.monthly_task_completions
  FOR INSERT WITH CHECK (
    public.get_user_role() = 'employee' AND
    completed_by = public.get_user_id()
  );

CREATE POLICY "employee_delete_own_monthly_task_completions" ON public.monthly_task_completions
  FOR DELETE USING (
    public.get_user_role() = 'employee' AND
    completed_by = public.get_user_id()
  );
