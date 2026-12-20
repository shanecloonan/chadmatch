-- Keep saved homepage hero overrides attached to the same wording after
-- Live videos only moves above Rated /10.

update public.cm_site_copy
set key = 'home.hero.point.swap.title'
where key = 'home.hero.point.1.title';

update public.cm_site_copy
set key = 'home.hero.point.swap.line'
where key = 'home.hero.point.1.line';

update public.cm_site_copy
set key = 'home.hero.point.1.title'
where key = 'home.hero.point.2.title';

update public.cm_site_copy
set key = 'home.hero.point.1.line'
where key = 'home.hero.point.2.line';

update public.cm_site_copy
set key = 'home.hero.point.2.title'
where key = 'home.hero.point.swap.title';

update public.cm_site_copy
set key = 'home.hero.point.2.line'
where key = 'home.hero.point.swap.line';
