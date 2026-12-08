-- Gaffer's brand is now Kente green (#146B47). Schools that never chose a colour
-- still carry the old default blue (#0F4C81), which the dashboard applies over
-- the theme. Move the default and those untouched rows to the new green.
alter table public.schools alter column primary_color set default '#146B47';
update public.schools set primary_color = '#146B47' where upper(primary_color) = '#0F4C81';
