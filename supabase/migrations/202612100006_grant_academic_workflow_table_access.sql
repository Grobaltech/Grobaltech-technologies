-- RLS policies control rows; these grants expose only the operations each
-- authenticated school role is allowed to attempt. The policies remain authoritative.
grant select on table
  public.school_assessment_mark_history,
  public.school_assessment_workflow_events
to authenticated;

grant select,insert,update on table
  public.school_learner_promotion_decisions
to authenticated;

grant select,insert,update,delete on table
  public.school_class_stream_settings
to authenticated;

revoke insert,update,delete on table
  public.school_assessment_mark_history,
  public.school_assessment_workflow_events
from anon,authenticated;
