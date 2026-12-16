-- Prevent overlapping manual/cron runs from creating more than one AI post per Bangladesh calendar day.
create unique index if not exists site_page_items_blog_ai_daily_unique
  on public.site_page_items ((extra ->> 'generatedDate'))
  where page_key = 'blog'
    and item_type = 'blog_ai'
    and extra ? 'generatedDate';
